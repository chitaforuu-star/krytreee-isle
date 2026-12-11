# 生产备份与恢复方案（仅准备，未执行）

2026-12-10。本轮授权仅生产只读核验。本文件不是执行备份导出、恢复、暂停生产或迁移的指令授权。没有导出订单、客户地址、邮箱或原始 Webhook 载荷，没有创建实际灾备副本。

## 当前条件

用户确认暂停项目已 Restore / Healthy；本轮 REST 连接也成功。**暂停后的 Restore 不等于已有可用的迁移前恢复点**。尚未读取控制台备份列表、套餐或备份日期，也没有 Management API 访问令牌或 PostgreSQL 连接资料。

Supabase 官方说明付费项目有相应每日备份，Free 项目建议自行逻辑导出并异地保存。先在 Database → Backups 检查已有免费可用资源，不购买套餐或 PITR。参考：https://supabase.com/docs/guides/platform/backups

## 迁移前备份门槛

1. 完成 SQL Editor 核验，记录真实 schema、扩展版本、表计数、状态分布、索引、约束、RLS、触发器与 ACL；当前的 REST 结果不能代替这些。
2. 用户确认正式备份方式、保存位置和获授权访问者。备份会包含客户个人资料，只能保存在工作区之外的受限加密存储，不上传 Git、聊天或普通测试项目。创建/导出实际备份另行执行，不在本轮发生。
3. 在已授权维护窗口先按上线方案停止新 Create、完成旧实例排空，同时保证支付回调接收。备份期间可能仍有 Capture/Webhook 写入：使用 pg_dump 的一致性快照，记录备份时点及备份后增量事件；不要认为停 Create 就停止了全部写入。
4. 若使用 PostgreSQL 客户端，版本应与服务端相容，通过安全的 pg_service/密码文件配置读取数据库；service_role REST key 不是 PostgreSQL 密码。不要把连接密码放进终端命令参数或报告。
5. 逻辑备份至少覆盖完整 public schema、所有业务表的数据、索引、约束、函数、触发器、策略与 ACL；同时核对 public 外部的依赖。如果项目实际使用 Auth/Storage，另行制定对应恢复范围，不能把 public-only 文件称作整项目完整备份。

供获授权操作者后续使用的命令示意（当前未执行；示例 service 名没有密码）：

```powershell
pg_dump --dbname="service=krytreee_prod_readonly" --schema=public --format=custom --no-owner --file="<工作区外受限目录>/krytreee-before-v2.dump"
pg_restore --list "<工作区外受限目录>/krytreee-before-v2.dump"
Get-FileHash -Algorithm SHA256 -LiteralPath "<工作区外受限目录>/krytreee-before-v2.dump"
```

命令只用于逻辑导出示意，不能依靠 Table Editor CSV 替代结构及权限备份。不使用 --no-acl 丢弃权限定义。角色口令、Vercel 配置、PayPal 配置和 Storage 实体文件不应假定包含于该备份。Supabase 数据库备份不包含 Storage 实体对象。

## 恢复验证

- 日常 Sandbox / 测试库只能使用合成数据，不向它们复制此生产备份。
- 平时用合成结构及合成订单演练恢复、校验 RLS/ACL/触发器和业务金额。若确需真实生产备份恢复演练，须另获明确批准，在专门受限的灾备环境处理并控制个人资料访问。
- 核对恢复归档清单、校验和、原计数和状态分布；验证保存金额、订单唯一性与回调能力。当前只有本机合成库恢复测试，不是生产归档恢复验证。

## 出现故障时

1. 优先关闭新 Create，保留双版本 Capture/Webhook 和对账；DDL 单文件事务失败时先判断是否已回滚，不立即恢复整库。
2. 对无 V2 新订单的应用故障，可保留新增结构回退兼容应用。产生 V2 订单后不能回到仅支持旧订单的支付 API。
3. 如果确需数据库恢复，先获得生产恢复授权，安排维护窗口并盘点恢复点之后的订单、Capture ID、支付事实和事件。不能直接用旧备份覆盖已经产生的真实付款记录。
4. 优先在受限恢复目标核实数据再制定切换/增量合并方案。保持回调与支付事实可追溯，未知状态不重新扣款，也不自动发货。
5. 恢复完成后核验 schema/权限、订单计数、金额、事件状态及服务可达性；由商家确认履约状态，避免重复制作或补发。

## 当前阻塞

无直接 PostgreSQL 只读连接、无 pg_dump/pg_restore、未取得实际备份列表与恢复点，实际生产归档与恢复演练均未执行。Docker/Supabase CLI 当前也未发现可用命令；仍优先使用独立托管测试项目，不为此安装 Docker或购买服务。
