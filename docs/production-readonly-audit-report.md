# 生产数据库只读核验 — 2026-12-10

## 实际执行范围

使用现有配置的 Supabase REST 服务凭据，仅 HEAD / GET：元数据、计数及 payment_status 单字段。未请求客户姓名/邮箱/地址、订单标识、交易金额、raw_payload_json；报告只含结构和汇总。不调用 RPC、PayPal 或任何写入请求。

## 连接与计数

- REST/OpenAPI HTTP 200；orders HEAD 200；Webhook HEAD 200。
- 订单总数 8；Webhook 记录 4。

| 支付状态 | 数量 |
|---|---:|
| CREATED | 3 |
| COMPLETED | 4 |
| SHIPPING_ADDRESS_MISSING | 1 |

计数来自多个只读 HTTP 请求，不保证同一事务快照；本轮扫描到的状态记录数与总计均为8。需要 SQL Editor 的 repeatable-read 核验作为迁移前一致性快照。

## 已读取的字段元数据

### orders

API 中可见以下结构：

- id: uuid；API required。
- internal_order_id: text；API required。
- paypal_order_id: text；API required。
- capture_id: text；API optional。
- payment_status: text；API required。
- product_name: text；API required。
- quantity: integer；API required。
- item_subtotal: numeric；API required。
- shipping_amount: numeric；API required。
- total_amount: numeric；API required。
- currency: text；API required。
- buyer_name: text；API optional。
- buyer_email: text；API optional。
- shipping_address_json: jsonb；API optional。
- paypal_capture_amount: numeric；API optional。
- paypal_capture_currency: text；API optional。
- created_at: timestamp with time zone；API required。
- updated_at: timestamp with time zone；API required。
### paypal_webhook_events

API 中可见以下结构：

- id: uuid；API required。
- paypal_event_id: text；API required。
- event_type: text；API required。
- resource_id: text；API required。
- processed_at: timestamp with time zone；API required。
- raw_payload_json: jsonb；API required。
### payment_facts

API 中未暴露；不能仅据此证明数据库中不存在。


## 与最终迁移文件的比较

审核合并副本与两份版本化源 SQL 内容一致：是。

- orders 可见18个旧字段，Webhook 表可见6个旧字段；字段类型族与仓库 baseline 一致。API required 信息不等同于数据库精确 NOT NULL/default，numeric 精度、scale、默认值仍需 SQL 核实。
- orders 未暴露 snapshot_version、variant_id、sku 等新增字段；Webhook 未暴露 processing_status、事件租约等新增字段。payment_facts 未暴露。
- 不能据此排除隐藏对象、重名索引/约束/函数或 schema cache 问题；尚不能批准执行迁移。
- 迁移将新增商品/金额快照、请求ID和租约、履约字段、账本及RPC；paypal_order_id 和 processed_at 放宽非空。属于增量结构，但 ALTER TABLE 和普通 CREATE INDEX 仍会加锁。
- 两份迁移为一次性脚本，ADD COLUMN / CREATE FUNCTION 不支持盲目重跑。需核查对象冲突、旧 RLS/ACL 及潜在触发器；第二份没有自己的 lock_timeout 设置，正式执行需统一受控超时和维护窗口，不在本轮修改迁移或执行。

## 历史兼容与风险

- 旧行 snapshot_version=NULL，不补猜商品规格或 SKU，不按当前目录重新定价；旧 upsert 兼容已在合成库验证，未对生产执行写入验证。
- 4条 COMPLETED 不代表4条已验证的 Live 交易；早期曾做 Sandbox，旧表没有环境字段，须确认历史记录环境归属，不能批量标记为 Live。
- 1条 SHIPPING_ADDRESS_MISSING 是需要重点复核的历史状态：当前没有查 Capture 引用或客户地址，不能断言未扣款、不能让客户重新付款、不能自动进入 READY。
- 3条 CREATED 的真实 PayPal 状态和是否过期仍未知；本轮未调用 PayPal。
- 旧订单的履约可能没有单独记录；V2 默认 NOT_READY 不应触发旧已完成订单重复制作发货。商家须核对历史履约。
- 迁移保留旧表原 RLS/权限；如果原配置不安全，新增 payment_facts 的 RLS 不会自动修复旧表。服务角色能读取也不能证明匿名角色被拒绝。
- V2 API 需要两份迁移，当前 schema 不应开放 V2 正式结账。生产 Create 暂停桥接、旧 URL 停流和回调切换仍需平台信息核验。

## 尚未验证

真实约束、唯一索引、RLS/策略、触发器、SQL RPC 安全属性及执行权限尚未读取。现有 service-role REST key 不等于 PostgreSQL 密码，也没有任意 SQL 查询能力；不会调用未知 RPC 试探 SQL 执行。

## 用户操作

在确认的正式项目 SQL Editor 优先执行 docs/production-readonly-preflight-json.sql（单一 JSON 结果）；分组查看版为 docs/production-readonly-preflight.sql（不是 final-payment-migration.sql）。脚本仅 SELECT、只读 repeatable-read 事务、受控超时并 ROLLBACK。它返回类型/精度/default、索引/约束、RLS/策略/触发器/RPC权限、历史数量和重复/金额异常计数、新增字段冲突；不输出客户资料或完整订单。若表结构差异导致查询失败，事务回滚，保留错误类型供核对，不执行自动修复。

JSON 版本在同一个只读快照内汇总全部检查，避免 SQL Editor 只显示最后一组 SELECT。只需返回该 JSON 结果，不要导出订单明细。

## 工具与备份

本机 PATH 未发现 Docker、Supabase CLI、psql、pg_dump、pg_restore；常见 Docker Desktop 路径也不存在。未安装、启动或更改这些工具。已有 PGlite 仅是合成 SQL 测试工具，不是完整本地 Supabase。备选可日后安装工具建立隔离服务，但按既定方向优先独立托管测试项目。

备份及恢复计划见 production-backup-recovery-plan.md：本轮仅准备，没有导出生产个人资料或执行恢复。

没有生产迁移、数据库写入、删除、支付、commit、push 或部署。
