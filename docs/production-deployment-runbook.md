# Krytreee V2 launch and rollback runbook

## 展示及人工询价版发布（不涉及支付迁移）

本次展示版不需要生产数据库迁移，也不要求 PayPal 环境变量。正式发布前由获授权人员在 Vercel 检查 `PAYMENT_CREATE_ENABLED=false`，并在 Preview 使用隔离域名验收。候选代码的 `DISPLAY_ONLY_RELEASE=true` 会使公开 Create API 在读取请求体前返回 503；产品详情仅提供 WhatsApp/email 询价草稿。保留 Capture/Webhook/Reconcile 用于历史支付恢复。

获批后的操作顺序：

1. 在 Vercel 选择当前展示版候选 commit/build artifact，先创建 Preview deployment；本工作区未 commit/push，本步骤尚不能启动。
2. Preview 环境确认 `PAYMENT_CREATE_ENABLED=false`，不得配置新的 Live PayPal 凭据或生产数据库变量。构建不应依赖 `.env.local`。
3. 在 Preview 验收首页八款商品及顺序、15 SKU 价格、真实图片、每款详情页 Request to Order、必填国家/邮箱、数量和选项进入 WhatsApp/email 草稿；分别检查直接 POST Create 得到 503。
4. 商家人工确认 WhatsApp 号码可用、邮箱有人监控；打开询价草稿检查收件人及完整内容后取消，不向外发送测试客户资料。
5. 检查 Shipping/Returns/Privacy/Terms 页面仍显示 draft banner、未列为已生效政策；核实商品页不暗示全球配送或固定运输时间。
6. 只有用户单独批准正式展示部署后，才将通过验收的同一工件发布到 Production。不开 Live Create、不做数据库迁移。

展示版回滚：在 Vercel 将正式域名回滚至上一部署；不要回滚或覆盖数据库、历史订单或支付事件。回滚和再次部署均保持 `PAYMENT_CREATE_ENABLED=false`。

## 当前界限

开发与隔离测试已批准。生产数据库迁移、Live 扣款、正式部署、commit 和 push 未批准，本轮均未执行。当前本地服务运行于 http://localhost:3001 。

## 生产结构核验

没有独立只读生产连接时，不使用现有 service-role 凭据主动连接生产。请在已授权的只读会话执行 production-readonly-preflight.sql，只返回结构、权限与状态计数，不返回客户资料。将结果与 baseline schema 和迁移前提核对；有差异先停止迁移。

## 唯一生产切换顺序（待最终批准）

1. 备份数据库与部署工件并验证恢复。冻结旧代码的商品名称、价格、运费，在入口层对旧 Create 请求暂时返回 503，保留旧 Capture/Webhook 路由；进行中的旧付款仍由旧代码处理。
2. 按顺序执行 20261209_01_payment_expand.sql、20261209_02_payment_rpcs.sql。两个文件各自使用事务。V2 专用触发器不会阻挡旧记录的原结构 upsert；此时不得产生 V2 新订单。
3. 部署当前双版本读写引擎，使用已确认的 Live 集成和配送配置，保持 PAYMENT_CREATE_ENABLED 关闭。仅在获得最终生产批准后设置 Live 发布门槛。Capture/Webhook/Reconcile 不依赖 Create 开关，继续处理旧待付款订单。
4. 确保旧支付实例已摘流并完成排空，所有支付回调都进入双版本引擎。只读检查旧订单金额、回调、权限和新引擎状态；验证 Webhook 收据的 received / retryable 恢复，不复制客户资料到测试库。
5. 完成独立 Sandbox 验证、政策审核及上线检查，确认商品/SKU资格，再开启新 Create。首批发布只允许 KRY-GCC 与 KRY-MAC；其他 SKU 仍关闭。只有商家确认国家白名单、政策和运费后才可开放。
6. 记录迁移版本、代码工件版本和开启时间，检查真实业务状态；未经另行授权不以真实扣款做发布测试。

禁止相反顺序：不能先开放 V2 再让旧代码接收它的回调，也不能先改旧生产目录价再让旧 Capture 按新价重算。

## 回滚

- SQL 事务执行失败：该文件自动回滚。若第一文件已成功、第二文件失败，保留新增列，旧行仍可由旧代码处理，新 Create 保持关闭。
- 尚无 V2 订单：可以保留增量结构回退到旧应用，仍冻结旧目录；不必删除列。
- 已有 V2 订单：先关闭 PAYMENT_CREATE_ENABLED，保留当前双版本支付引擎和数据库结构，回退前台发布工件或修复兼容代码。不得退回只认识旧订单的支付代码。
- 保留支付事实、事件收据及未知状态；继续通过受控 Reconcile / Webhook 查询实际结果。无法确定的付款禁止自动重收或自动发货。
- 不使用旧数据库备份覆盖已经产生的新付款订单，不删除快照、Capture ID 或事实账本，不通过改金额“修复”校验失败。

本机隔离测试验证了事务回滚、备份加载恢复、旧结构 upsert 与新快照并存。托管 Supabase 实例的恢复演练和真实多连接并发还需独立测试环境。

## Sandbox 准备

独立配置文件由本地操作者保存，不发到聊天。需要专用 Sandbox Client ID / Secret、Merchant ID、Webhook ID、商户/买家测试账户、可到达的测试 Webhook URL，以及独立 Supabase URL / service-role 凭据或非生产本地 JSON 模式。

PAYMENT_MODE 的默认值使支付关闭；Sandbox 专用配置不回退到 .env.local 中已有的 Live 凭据。独立数据库还需显式声明其为测试库，且不能与现有生产 URL 相同。

不要将真实客户数据带入测试。测试通过后再审核生产发布；当前缺少专用配置，所以没有实际 Sandbox 交易结果。

## 独立环境的实际验收步骤（尚未执行）

1. 在本地单独保存专用配置文件，勿将值写入报告、聊天或版本库。确认 PayPal 商户及买家均为 Sandbox 账户；测试 Supabase 是单独项目，URL 与生产不同，数据库只含合成数据。
2. 设置 Sandbox 专用变量及 `PAYMENTS_TEST_DATABASE_CONFIRMED`，使用测试库适配器；托管 Preview 不使用本机 JSON。为该环境设置精确的 `SITE_URL`（只有 origin，无路径）。代码不会信任任意 `x-forwarded-host`。
3. 在空测试库先安装本仓库 baseline schema，再依次执行两份版本化增量文件。检查 RPC 授权、RLS、约束及 schema cache；与现有结构不同时先分析差异，不能删库重建来掩盖兼容问题。
4. 在隔离测试域名注册 Sandbox Webhook 并配置专用 ID；仅测试环境开启 Create。首批只验证 KRY-GCC（USD 33.90）与 KRY-MAC（USD 34.90），数量 1–4；其余 13 个 SKU 保持关闭。没有经商家确认的配送白名单前，不开放 Live Create。
5. 核对 PayPal 实际明细、orders 快照、payment_facts、事件收据及 READY 的地址/规格记录。覆盖两个海螺价格时，小号使用已确认素材；所有正式支付仍受全局发布门槛限制。
6. 模拟重投、重复 Capture、两个独立连接竞争、网络超时、数据库故障、租约过期、已扣款金额/币种异常。恢复后确认一个实际扣款、快照未变、异常不进入 READY、页面不提示重付。
7. 在独立库演练备份恢复、事务中断及旧结构 upsert；通过同项目 PostgREST 调用真实服务角色 RPC，并以 anon/authenticated 确认不能读取订单/事实或执行写 RPC。
8. 按事件 ID/内部订单 ID 使用受控 Sandbox 恢复命令；不可用“事件已存在”替代处理状态核验。保存去敏的测试结果，关闭测试 Create，再提交最终验收。

目前的 119 项离线测试与 PGlite 不能代替以上网络、账户及托管数据库验收。

## Vercel 发布操作检查点（需要最终生产授权）

以下仅为操作指南，本轮没有执行 Vercel 环境修改、Preview 部署或 Production 部署。

1. 人工审核最终差异、七份交付文档、Sandbox 结果和生产只读核验结果。记录批准人、代码工件标识、迁移版本与备份恢复点；当前工作区未 commit/push，只有收到最终明确指令后才能执行相关 Git 操作。
2. 在 Vercel 的 Preview 环境配置独立 Sandbox 与隔离测试数据库；变量只存于平台，服务端密钥不得添加 `NEXT_PUBLIC_` 前缀。使用 Preview 域名作为 `SITE_URL`，重新构建后核对当前部署实际变量和 Webhook 地址。Preview 不连接生产数据库或 Live。
3. Preview 验收通过后，依照上面的唯一生产切换顺序冻结旧 Create、备份、核验并迁移。生产原有集成值须由获授权操作者检查，不得将 Sandbox 值复制为 Live 凭据。
4. 配置 Production 的确切 HTTPS `SITE_URL`、既有 Live 集成、生产 Supabase、商户/Webhook ID、确认后的国家名单；所有发布/政策门槛由人工批准后设置。`PAYMENT_CREATE_ENABLED` 仍关闭。Vercel 环境变量变更通常要生成新部署才能生效，不能假定控制台保存后旧实例立刻采用新值。
5. 部署并确认所有支付路由进入同一双版本兼容工件。检查真实域名 session、跨站拦截、关闭 Create 的 503、静态图片/政策/移动端页面；不得用真实扣款替代这些无扣款检查。关闭 Create 时保持 Capture/Webhook 的配置和接收能力。
6. 核验历史订单在数据库中的金额与原记录相同；仅获授权人员查看生产订单，报告中只记录计数与通过/失败，不导出客户地址或邮箱。
7. 通过正式域名 Webhook 验签/事件状态检查、旧实例排空、业务政策确认后，才以新部署开启 Create。每次发布确认实际环境与 SKU 清单，不将目录资格等同于全局开放。
8. 首批自然业务订单由获授权商家观察支付状态、Capture ID 和 READY；出现异常即关闭新 Create，保留回调、账本和受控对账能力。未经单独授权，不主动进行 Live 测试扣款或退款。

## 生产恢复操作边界

- 暂停购买只关闭 `PAYMENT_CREATE_ENABLED`；不能通过整体 `PAYMENT_MODE=off`、撤销服务凭据或关闭回调来暂停，否则会阻断旧订单恢复。
- Webhook 临时故障由 PayPal 重投触发；本地恢复脚本有意只允许 Sandbox。生产手工恢复必须在另行授权的受控服务端会话，调用同一引擎并读取已有事件/订单，禁止直接改金额或手写 READY。
- 过期幂等请求只允许 GET 查询；PayPal 结果仍不明时，商家核对官方交易记录后再决定人工处理，不能生成新 Request ID 自动再收款。
- 回滚前台时仍保留当前双版本支付 API 和增量表；数据库恢复必须先隔离写入、盘点备份后的真实付款，由具备授权的操作者合并恢复，不能直接覆盖新事实。
- 两份迁移是版本化的一次性执行文件，没有自动 DROP 降级脚本。保留新增结构是安全回滚路径；任何破坏性清理均不在此次授权内。

## 旧 Create 暂停及实例排空：具体实施检查

已只读检查仓库 HEAD 的旧 Create：**没有读取 PAYMENT_CREATE_ENABLED**。单独在 Vercel 保存该变量不会暂停那个旧工件。当前 V2 Create 在解析请求后、任何 provider/storage 调用之前检查开关；旧工件不能直接获得这个能力。

唯一允许进入迁移的前置步骤是先暂停真实生产入口的新建单：推荐在核对生产实际 commit 后，单独制作仅包含旧 Create 开关的桥接工件，旧目录/价格/Capture/Webhook 均保留。`docs/legacy-create-pause.patch` 是针对当前仓库 HEAD 的审核补丁，不已应用的生产改动；实际生产版本不同则必须重核。补丁在 POST 开头直接返回 no-store 503，参数解析、PayPal 和数据库调用均不会开始。桥接工件只在最终生产授权后部署，并设置 PAYMENT_CREATE_ENABLED=false；不能把它误认为本轮已经部署。

具体停流顺序：

1. 核对生产真实 commit、函数 maxDuration、所有公开域名、部署 URL 和真实 PayPal return/webhook 地址。当前缺少这些平台信息，此项仍为 P0。
2. 先发布已审核的桥接工件到稳定正式域名。确认合法的新 Create 返回 503，Capture/Webhook 路径仍可达，不发起实际扣款测试。
3. Vercel 旧 deployment URL 可能仍可直接访问。必须在平台限制旧 URL 的新 Create 入口或停用旧公开工件；不能仅改正式域名别名就认为全部旧实例已经消失。若历史回调指向旧 deployment URL，须先确认其保留/路由策略；不能为停 Create 删除仍被历史付款使用的回调。无法安全区分时停止切换，先解决平台路由。
4. 从最后一个可接收旧 Create 的入口停止时刻起，至少等待已核实的最大执行时长及在途请求完成；核对平台执行日志，确认没有旧 Create/Capture 写入仍在执行。不要把“旧待付款订单数为零”当成排空条件，旧待付款允许由双版本引擎继续完成。
5. 保持旧目录冻结、Create 关闭，执行获批增量迁移，然后发布双版本 V2 工件。保留当前服务端配置及相同正式回调地址；确认稳定域名回调全部进入 V2，旧公开工件已停流，再允许更新发布门槛。
6. 对照仅含计数与状态的只读结果和平台日志确认切换。旧订单 snapshot_version=NULL，使用保存金额；V2 为2，不允许降级；无法归属的旧事件保留并核查，不能生成默认订单冒充恢复。

`PAYMENT_CREATE_ENABLED=false` 只控制当前工件的新 Create，不关闭 V2 Capture/Webhook/Reconcile。回滚时同样保留双版本支付 API；不得回退到旧回调代码来接收 V2 新订单。真实平台排空和旧回调兼容仍需 Preview 及生产只读资料验证，离线测试不能证明生产已完成切流。
