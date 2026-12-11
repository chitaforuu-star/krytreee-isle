# Krytreee V2 — Payment implementation record

## 实施状态

本轮开发及隔离测试已经获批准并已实施。原方案中的旧价格和旧运费已被最新商业目录覆盖。生产数据库迁移、真实扣款和正式部署仍未执行。

- 前台八款商品、十五个稳定 Variant ID / SKU，价格已写入。
- 首件 USD 8.99，每增加一件 USD 3.99；数量为整数 1–4；整数美分计算。
- 外部参考尺寸 4–8 cm，适配玩偶尺寸另行展示。Made to Order，15–30 Calendar Days，玩偶不包含，挂件赠送挂环。
- BEST：城堡教堂、鱼缸、海螺。
- 本地素材已确认 15 个 SKU；海螺小号图片已由用户确认并接入。目录资格与运行时开放结账分开控制。

## 当前代码入口

- payment-domain.ts：订单/规格快照、PayPal 明细核验、独立支付事实、对外安全响应。
- payment-money.ts：整数美分金额计算，前后端共用。
- payment-engine.ts：Create、Capture、Reconcile、Webhook 共用的状态处理。
- payment-store.ts：持久化接口。
- payment-supabase-store.ts：Supabase 行适配及受限 RPC。
- payment-local-store.ts：本地 JSON 原子替换、跨进程文件锁、旧字段适配。
- paypal-gateway.ts：固定环境的 PayPal HTTP 接入、固定请求 ID、超时、Webhook 验签。
- payment-http.ts / payment-runtime.ts：匿名会话、同源限制、输入限制、独立 Sandbox 配置与发布门槛。

原 paypal-order-store.ts / paypal-fulfillment.ts 保留作为旧实现参考，不再被当前 PayPal API 路由调用。旧订单实际由新引擎的 legacy 分支处理。

## 数据库文件

1. supabase/migrations/20261209_01_payment_expand.sql
2. supabase/migrations/20261209_02_payment_rpcs.sql

新增字段覆盖商品 ID、Variant ID、SKU、规格名称、单价、两项运费费率、目录/快照版本、环境、匿名会话哈希、请求指纹、Create/Capture 幂等 ID、操作租约、核验与履约状态。原 subtotal / shipping / total / currency 列继续使用。

新增 payment_facts 是追加式事实账本，保存真实 Capture ID、实收金额、币种、状态、环境、观察时间和异常原因。不匹配的扣款不会覆盖原订单快照，也不会被丢弃。同一 Capture 可以有多个状态/原因观察，观察行数不代表扣款次数；按 environment + capture_id 核对实际付款。

原 complete_verified_paypal_order 草案未采用。最终实现使用 payment_apply，结合事实账本与 token 检查提交状态，允许真实扣款异常进入 REVIEW_REQUIRED，并禁止 READY。

## 不可变快照

在请求 PayPal 前保存商品与金额。V2 行由触发器阻止修改身份、SKU、规格、数量、价格、运费费率和金额。后续核验读取下单快照；当前目录调价不会重算已创建订单。

Create/Capture 的 UUID 和首次发送时间持久化。同一请求 ID 的恢复不会生成新的支付操作身份。默认自动恢复窗口采用 6 小时上限，并预留 60 秒网络安全余量；超过该上限仍可 GET 对账，但无法确定结果时停止 POST 自动重试，转人工核查。

依据：PayPal 官方 Orders v2 OpenAPI 的 Create 与 Capture 参数均说明默认保存幂等键 6 小时，延长至 72 小时需与账户经理约定。本项目不假设已取得延长。
https://raw.githubusercontent.com/paypal/paypal-rest-api-specifications/main/openapi/checkout_orders_v2.json
https://developer.paypal.com/api/rest/reference/idempotency/

## 并发与恢复

- payment_claim 原子领取 60 秒租约。
- payment_apply 的每一次状态写入都检查 operation_token 和未过期租约。
- 旧请求失去租约后不能覆盖新请求的结果。发送关键 POST 前还检查剩余租约，避免数据库响应延迟后再开始过期操作。
- 接管 Capture/Reconcile 时先 GET PayPal 状态。
- 没有 PayPal Order ID 的 Create 不可凭空 GET；在窗口内以同一 Create Request ID 重放获取原结果，超时则核查。
- 独立支付事实属于追加观察，可以在旧请求失去状态写入资格后保存；不会授权其修改订单状态。
- Create/Capture 超时、进程退出或写库失败不表示未扣款；客户端不提示立即重新支付。

## 支付完成与 READY

支付成功事实先追加到账本，再核对订单归属、收款商户、SKU、规格名称、数量、单价、小计、运费、总额、币种和收货地址。全部通过后，同一数据库操作保存收货地址及规格核验结果，标记 COMPLETED / READY。

初版只允许明确配置的配送国家；自动履约还要求收件人、街道、城市、邮编及国家。无邮编或特殊地址地区需要先确认物流规则后扩展，不能绕过检查。

实际扣款不匹配：保留真实支付事实，订单进入 REVIEW_REQUIRED，履约也为 REVIEW_REQUIRED。若支付完成后的写库步骤失败，Webhook 或 Reconcile 重新获取 PayPal 状态后可以恢复，不能再次发起新扣款。

## Webhook

先验签，再保存最小化事件收据，不保存包含买家信息的完整原始载荷到新收据。

事件唯一 ID 不等于处理完成：received / retryable 可重新领取事件租约。订单与事件绑定检查包含 PayPal Order ID、Capture ID 和环境。正常完成事件与订单更新同事务提交。

临时故障返回 503，保留 retryable，允许 PayPal 重投。另提供 Sandbox 人工恢复命令：

npm run payments:recover -- <独立Sandbox配置文件> event <事件ID>
npm run payments:recover -- <独立Sandbox配置文件> order <内部订单ID>

恢复命令只允许专用 Sandbox 配置；不会使用现有 Live 凭据回退测试。无本地订单的已验证事件保留并重试，必要时保存独立支付事实，不生成默认商品订单。

## 新旧兼容

snapshot_version=NULL 为旧订单，2 为新快照。V2 校验失败不能降级。旧订单使用已存金额及 PayPal 原始明细，不使用当前目录价，也不给旧订单猜测 SKU。

最终触发器只对 V2 行执行快照保护，不冻结旧行的金额列，因此不会阻止过渡阶段旧生产代码按原结构 upsert。切换前必须冻结旧生产目录并关闭新 Create；扩展迁移后部署双版本引擎，再更新商业目录与开放新 Create。旧代码不能处理 V2 新订单。

生产实施与回滚的唯一顺序见 payment-launch-runbook.md；真实生产结构本轮未查询，提供 production-readonly-preflight.sql 供授权的只读会话核验。

## 验证及限制

本机 PGlite 隔离 PostgreSQL 已执行正式迁移并运行约束、角色权限、RPC、租约、旧 upsert、事务回滚与备份恢复测试；只有合成数据。它不等同于托管 Supabase 的网络与多连接验证。

已运行的结果见 prelaunch-test-report.md，剩余阻塞项见 remaining-blockers.md。独立 PayPal Sandbox 配置暂缺，真实 Sandbox 交易尚未执行，生产发布门槛保持关闭。

同源保护使用实际 Host 与配置的 SITE_URL 校验，适配 Next 内部 URL 归一化；不信任客户端转发域名。生产必须配置 HTTPS 的固定站点，跨站请求拒绝。浏览器真实接口检查确认本地同源 session 可访问，而跨站 Create 返回 403、未开放 Create 返回 503。
