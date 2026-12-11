# 方案 A 本地数据库与 HTTP 集成验收

日期：2026-12-10。范围为用户批准的原生 PostgreSQL + PostgREST。本轮没有连接生产数据库、读取生产订单/客户资料、使用 Live 凭据测试、发起 PayPal API 请求、创建/修改 Webhook、启动公网隧道、commit、push 或部署。

## 1. 环境与版本

| 项目 | 已安装 / 当前状态 |
|---|---|
| 目录 | `D:\krytreee-test-a`，与正式工作区和云项目独立 |
| PostgreSQL | 15.20 Windows x64，EDB 官方 ZIP，解压 bin/lib/share；没有安装 Windows 服务 |
| PostgREST | 16.7 Windows x64，官方 GitHub Release，SHA-256 与官方 asset digest 一致 |
| PostgreSQL 监听 | `127.0.0.1:55439` |
| PostgREST 监听 | `127.0.0.1:55440` |
| 测试 API 适配入口 | `http://127.0.0.1:55441`，仅本机；转发固定上游的 `/rest/v1` 路径，检查测试 API key |
| 系统组件 | 没有安装 WSL、Docker、Supabase CLI，没有重启或管理员权限操作 |
| 空间 | 证据采集时约0.63 GiB，包含下载包、工具和合成数据库；之后会随测试增长 |

PostgreSQL 从 https://get.enterprisedb.com/postgresql/postgresql-15.20-3-windows-x64-binaries.zip 获取；PostgREST 从 https://github.com/PostgREST/postgrest/releases/download/v16.7/postgrest-v16.7-windows-x86-64.zip 获取。下载发生网络重置，使用原官方 HTTPS 地址重试，未关闭 TLS 校验。PostgreSQL ZIP 计算了本地 SHA-256，未取得独立厂商摘要，不能把它说成厂商 checksum 验证通过。

**原始方案 A 报告记录的是 PostgreSQL 15.20。**用户随后已通过只读 SQL Editor 确认生产为 PostgreSQL 17.6，并另行批准同版本并行复测。PG 17.6 结果和 15/17 对比见下方“PG 17.6 并行复测”。

环境证据：`reports/native-environment.json`。配置/密码/JWT 在 `D:\krytreee-test-a\private`，目录 ACL 限制当前用户与 SYSTEM；报告不包含值。引导管理员只用于 initdb、创建角色/数据库，不参与业务验收。

## 2. 初始化及原始迁移

以下文件均以原文执行，没有删除扩展语句、放松约束、关闭 RLS 或修改函数：

1. `supabase/schema.sql`（包含真实 pgcrypto 扩展创建）
2. `supabase/migrations/20260829_secure_payment_tables.sql`
3. `supabase/migrations/20261209_01_payment_expand.sql`
4. `supabase/migrations/20261209_02_payment_rpcs.sql`

PG 15 主测试库 `krytreee_test_a` 首先执行 baseline 和两份 V2 文件，后补执行与 baseline 相同的历史安全授权文件。为验证完整顺序，另建独立合成升级库：baseline → 历史安全文件 → 插入合成旧订单/事件 → 两份 V2 文件。文件哈希和实际执行记录见对应报告。PG 17 使用全新空目录和数据库，在初始化时按完整顺序执行全部四份文件；详情见下方报告。

迁移由 `kry_owner`（NOSUPERUSER、NOBYPASSRLS）执行。业务测试通过 `authenticator` 登录，再切换真实 `service_role`，或通过真实 JWT 让 PostgREST 切换角色；这两个业务入口均不是超级用户。

## 3. 实际数据库与 HTTP 验收

最终原生集成套件75项全部通过（0失败、0跳过），由 `npm run test:native` 复跑，当前真实结果以 `reports/native-integration-tests.txt` 为准。该套件不使用 PGlite、SQL mock、Supabase mock transport；HTTP 流量只允许目标为127.0.0.1，禁止外部 fetch。

- 五个 RPC 通过现有 `SupabasePaymentStore`、实际 `supabase-js`、本地 API 入口、PostgREST 和原生 PostgreSQL 执行。
- 三张支付表的 RLS 均开启。anon/authenticated 不能读取支付表或执行写 RPC；service_role 可以执行所需业务操作。
- service_role 的 BYPASSRLS 是生产 Supabase 服务角色的既有语义，不能据此断言匿名安全；因此另以受限角色及单独合成 RLS probe 实证默认拒绝。没有给订单表临时开放匿名访问。
- API key 错误、无效 JWT、篡改为 service_role 的 JWT、过期 JWT 均被拒绝。
- 验证金额 CHECK、请求唯一索引、身份/金额快照不可变、事实账本禁止更新、V2 删除拦截、RPC 错误返回。
- 一条 SQL 连接持有真实行锁，另一条 HTTP 事务等待；从 pg_locks 观察真实锁等待，然后释放并成功完成。八个独立 HTTP 请求争用租约只有一个获胜。
- 重复及并发 Create/Capture/Webhook 使用真实持久化与事务，不创建重复订单或覆盖他人租约；成功订单/事件原子完成。
- 实际等待60秒租约自然过期后接管，旧 token 不能更新；没有人为改数据库时钟或绕过触发器。
- 关闭未提交的真实数据库连接后，未提交租约回滚，其他 HTTP 请求可接管。
- 用 RPC 首次写入过期请求时间夹具，验证固定幂等请求超过窗口后进入复核、停止自动重放；不是等待了完整7小时。
- 通过短暂撤销测试库账本 INSERT 权限，制造真实数据库拒绝，验证扣款结果未知状态可恢复，再恢复原权限；未关闭 RLS 或约束。
- 异常金额/币种保留事实、不覆盖快照、不进入 READY、不提示重付。

**PayPal 提供方在这些测试中明确使用本地 SyntheticProvider。**因此这些是数据库、HTTP、应用状态机和“收到支付结果后”的持久化验收，不是实际 PayPal Create/Capture/Webhook 签名验证。真实 PayPal 测试仍等待另行批准，不能把两者混称。

## 4. 规格及历史回归

- 全部十五 SKU × 数量1–4，共60个组合，通过真实 HTTP 建立快照并提交合成支付事实；核对 Variant ID、SKU、数量、单价、运费及 READY。
- 历史合成订单保存68.00 / 12.99 / 80.99，不按新目录重计；旧结构 upsert 与旧事件默认 processed 保留。
- 合成旧库迁移前已存在的订单和事件，在执行全部原始迁移后仍保留；没有导入任何生产资料。
- 119项原有离线回归、14项桌面/移动浏览器回归已运行；TypeScript、lint、Production build 和差异检查见对应 `native-*` 日志。
- 浏览器回归沿用本地页面模拟 PayPal 响应；不是实际 Sandbox 购买。人工13项前台验收来自用户确认，不冒充本轮自动测试。

## 5. 配置适配与复跑

新增 `PAYMENTS_TEST_RUNTIME=native-loopback`，只允许非 Production、非 Vercel 环境访问固定 `http://127.0.0.1:55441` 和 `native-test-a` 标识。云环境原有 HTTPS/项目身份校验保留，不允许把本地测试开关带到 Preview/Production。

`.env.sandbox.local` 已填入当前新建本地测试库的配置和本地 JWT，Create 强制保持 false；PayPal 字段保留用户原值，没有从 Live 文件复制任何值。US 仅是合成测试目的地，不是正式物流名单。该文件仍被 Git 忽略，`.env.local` 未修改。

本地测试栈启动和复跑：

```powershell
node scripts/start-native-stack.cjs
npm run test:native
node scripts/test-native-legacy-upgrade.cjs
node scripts/collect-native-evidence.cjs
```

`setup-native-test.cjs` 仅用于首次初始化，不可盲目重复运行；已有执行报告时会停止。`test-native-legacy-upgrade.cjs` 每次创建新的合成库，保留现场，不删除历史测试库。

当前3001浏览预览保持正式结账关闭。未来测试网页使用独立工作副本和3002端口，由专用启动脚本显式加载测试文件；不能认为普通 npm run dev 自动加载 .env.sandbox.local。

## 6. 失败与修复

首次数据库权限测试试图让数据库所有者 SET ROLE anon，被 PostgreSQL 正确拒绝；改为独立受限角色连接及单独 RLS probe，不额外授予 owner 切换权限。首次锁观察使用受限角色读取 pg_stat_activity 时信息不可见，改用 pg_locks 实证等待；仍保留“真实阻塞且等待锁存在”的断言。两项均复测通过，没有降低权限标准或删除测试。

PostgREST 首次运行缺少 PostgreSQL 提供的 DLL 搜索路径，已限定在测试进程 PATH 中加入本地 pgsql/bin；没有修改系统 PATH、安装额外大型组件或关闭系统保护。

## 7. 未验证及剩余阻塞

1. 生产实际 PostgreSQL 版本与完整只读结构结果尚未提供；当前不能给出“生产版本匹配通过”。
2. 本机尚无完整 Sandbox App 专用凭据，未读取 PayPal 后台订阅列表。用户已确认旧 App 存在正式域名订阅，此风险保持阻塞。
3. 新 App、凭据和 HTTPS 地址尚未确认，真实 Sandbox API、签名、真实回调重投及浏览器闭环均未执行。
4. 本地 API key/JWT 边界与托管 Supabase 网关不完全相同；已验证本次应用所用 Data API 路径、角色和 RPC，未声称验证 Auth、Storage、Realtime、托管密钥管理或平台网络策略。
5. 正式政策、配送国家、备份及生产切换授权仍待完成。正式结账保持关闭，不因本地数据库测试通过而开放。

## 8. 最少用户操作与下一阶段授权

1. 在正式项目 SQL Editor 只运行 server_version 查询并返回版本信息（无订单明细）。
2. PayPal Developer → Apps & Credentials → Sandbox：优先新建独立 Sandbox App，关联测试 Business 商户；复用测试 Personal 买家可以。新 App 不消耗 Supabase 项目额度；不要改 Live 或旧 Sandbox Webhook。
3. 将新 App Client ID / Secret、Sandbox Merchant ID 留在 `.env.sandbox.local`，只告知配置已填，不在聊天发送值。Webhook ID 暂时留空，不创建订阅。
4. 确认将使用的测试 HTTPS 地址及其隔离范围，然后明确批准“启动测试隧道、创建新 App 的测试 Webhook、执行 Sandbox Create/Capture/回调验签”。批准前本地不会发出相关请求。

旧 Sandbox 的正式域名订阅不变。新测试必须使用新 App，并在获得只读访问条件后确认新 App 的所有订阅均不含正式域名。不能只增加测试订阅而忽略其他订阅，也不能假定旧重试队列已经清空。

下一阶段只有测试网页可通过获批 HTTPS 隧道访问，数据库55439、PostgREST55440和本地API55441都不得公网暴露。保留原始签名头和事件进行验签，只保存去敏证据；不把 Webhook Simulator 当作真实回传验签通过。

## 9. PostgreSQL 17.6 并行复测

用户在生产 SQL Editor 确认 PostgreSQL 17.6 后，按批准在 `D:\krytreee-test-a-pg17` 建立独立 PG 17.6 集群，原 PG 15.20 集群留在 `D:\krytreee-test-a` 并保持运行。PG 17 监听 `127.0.0.1:55449`，PostgREST 16.7 监听 `127.0.0.1:55450`，本地测试 API 监听 `127.0.0.1:55451`；所有私有配置和随机测试凭据独立存放，未读取或复制 Live 凭据。没有系统 PATH、Windows 服务或防火墙公网规则改动。

安装包来自 EDB 官方 PostgreSQL Windows binaries HTTPS 地址，长度为 329,891,687 字节，ZIP 可完整读取并成功解压所需的 bin/lib/share，实际 `postgres` 与 `initdb` 均报告 17.6。EDB 页面未提供该历史 ZIP 的独立发布 checksum；因此记录本地 SHA-256 作为后续文件一致性标识，不声称完成厂商摘要比对。当前本地完整测试目录约 0.55 GiB。原 PG 15.20 测试集群不受影响。

PG 17 空库由非超级用户 `kry_owner` 按顺序原样执行 baseline、历史安全迁移及两份 V2 迁移，四份文件的 SHA-256 和 `executedUnmodified` 标记见 `reports/native-pg17-migration.json`。独立合成旧库再次验证 baseline → 历史安全迁移 → 合成旧订单/事件 → V2 迁移，历史金额 `68.00 + 12.99 = 80.99`、旧事件状态和旧版本 upsert 均保留；结果见 `reports/native-pg17-legacy-upgrade.json`。未访问或复制生产订单。

在同一工作区代码和同一 75 项集成套件下，PG 15.20 与 PG 17.6 均为 **75/75 通过、0 失败、0 跳过**。测试实际经 Supabase JS → 本地受限 HTTP 代理 → PostgREST 16.7 → PostgreSQL 执行；PayPal provider 是合成实现，不发出外部请求。覆盖角色/RLS/RPC、拒绝权限、不可变快照、全部 15 SKU × 数量 1–4、重复 Create/Capture/Webhook、并发竞态、持久租约过期、真实行锁等待、数据库故障后的对账恢复及异常扣款记录。PG 17 测试日志为 `reports/native-pg17-integration-tests.txt`，PG 15 对照日志为 `reports/native-pg15-integration-tests.txt`。

PG 17 中 `authenticator` 的 `anon`、`authenticated`、`service_role` 成员关系均为 `SET TRUE`、`INHERIT FALSE`、`ADMIN FALSE`；连接通过真实 `SET ROLE service_role` 和 PostgREST 请求验证。五个支付 RPC 均为 SECURITY DEFINER，固定 `search_path=pg_catalog`，仅允许 `service_role` 执行。三个支付表 RLS 均开启，业务角色均非超级用户；`service_role` 的 BYPASSRLS 是本地 Supabase 角色模型预期设置。细节见 `reports/native-pg17-environment.json`。

对照结果未发现迁移或事务锁/并发幂等的 PG 17 回归。主要版本差异是 PG 16 起成员关系新增独立 `inherit_option` / `set_option`；PG 15 没有这些列，PG 17 的权限选择已明确核验。核心迁移所用 PL/pgSQL、JSONB、numeric、唯一约束、ON CONFLICT、行级锁及事务语义在两版本实际测试一致。两者都仍使用 PostgREST 16.7；本次不覆盖托管 Supabase 网关、Auth、Storage、Realtime、扩展策略或平台备份行为。

补充回归：`npm run test:payments` 为 **119/119** 通过；TypeScript 检查、ESLint、Next build、`git diff --check` 均通过。Next build 的 CLI 自动加载并标示了既有 `.env.local` 文件，但没有在日志显示值；未运行 PayPal/Supabase 请求。后续如需构建应在不载入该本地环境文件的隔离副本执行。

完成后，正式结账仍关闭；未执行 PayPal Sandbox 或 Live 请求、生产迁移、真实付款、commit、push、部署。两个 PostgreSQL 本地测试环境均保留并运行。
