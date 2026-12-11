# PostgreSQL 17.6 并行支付复测报告

日期：2026-12-10  
范围：用户批准的独立本地 PostgreSQL 17.6 + PostgREST 测试；生产环境只使用用户提供的版本号 PostgreSQL 17.6。

## 环境

- 独立目录：`D:\krytreee-test-a-pg17`；PG 15.20 继续保留在 `D:\krytreee-test-a`。
- PostgreSQL：17.6 x64 Windows，`postgres`、`initdb` 和运行中的服务端均已核验为17.6。
- PostgREST：16.7；本次仅复用之前通过官方 GitHub asset digest 校验的二进制。
- 监听地址：数据库 `127.0.0.1:55449`、PostgREST `127.0.0.1:55450`、测试 API `127.0.0.1:55451`。六个 PG15/PG17 进程均只监听 loopback。
- 全目录当前约 591 MB。配置、随机密码及测试 JWT 保存在新环境的 private 子目录，未写入报告。
- 没有安装系统服务、修改系统 PATH、安装 WSL/Docker/CLI 或启动公网隧道。

官方 PostgreSQL Windows 下载入口说明高级用户可下载 ZIP 二进制；该历史 ZIP 没有独立发布 checksum。本次使用官方 HTTPS 地址，核对下载长度 329,891,687 字节、完整读取 ZIP 并成功解压所需文件，核对两个二进制版本，并记录本地 SHA-256：

`D378882ABD001A186735ACD6F6BA716BCA6CCD192E800412D4FD15ED25376B3E`

本地摘要用于确认文件后续未变化，不声称与厂商发布摘要比对。参考：[PostgreSQL Windows 下载说明](https://www.postgresql.org/download/windows/)、[EDB 官方二进制归档页](https://www.enterprisedb.com/download-postgresql-binaries?lang=en)。

## 迁移

全新测试库由 `kry_owner`（NOSUPERUSER、NOBYPASSRLS）按原顺序执行，未修改 SQL：

1. `supabase/schema.sql`
2. `supabase/migrations/20260829_secure_payment_tables.sql`
3. `supabase/migrations/20261209_01_payment_expand.sql`
4. `supabase/migrations/20261209_02_payment_rpcs.sql`

四份 SQL 的 SHA-256 和执行版本见 [PG17 迁移证据](reports/native-pg17-migration.json)。PostgreSQL 返回 `PostgreSQL 17.6 on x86_64-windows`。

## 验收结果

| 验收项 | 结果 |
|---|---|
| PG17 真实 PostgreSQL/PostgREST HTTP 集成 | 75/75 通过，0失败、0跳过 |
| PG15 同套件对照复跑 | 75/75 通过，0失败、0跳过 |
| 离线支付回归 | 119/119 通过 |
| 五个 RPC / SECURITY DEFINER / 固定 search_path / grants | 通过；仅 service_role 可执行，anon/authenticated 拒绝 |
| 三张支付表 RLS | 全部启用；匿名及 authenticated 的真实 HTTP 访问拒绝，RLS 默认拒绝探针通过 |
| PG17 role membership / SET ROLE | authenticator 的三种成员关系为 INHERIT=false、SET=true、ADMIN=false；PostgREST 与直连 SET ROLE 均成功 |
| 15 SKU × 数量1–4 | 全部60组合经真实 PG17 HTTP 存储流程通过 |
| 并发、幂等、租约、Capture/Webhook、异常扣款、快照 | 通过；包括真实行锁等待及60秒租约交接 |
| 合成旧订单升级和旧 upsert | 通过；历史80.99金额、订单字段及旧 Webhook 状态保留 |
| TypeScript、ESLint、Next build、git diff --check | 通过 |

详细证据：[PG17 75项日志](reports/native-pg17-integration-tests.txt)、[PG15 对照日志](reports/native-pg15-integration-tests.txt)、[离线119项日志](reports/native-payment-regression.txt)、[数据库角色/RLS/RPC证据](reports/native-pg17-environment.json)、[合成旧订单升级证据](reports/native-pg17-legacy-upgrade.json)。

## PG15 与 PG17 差异

核心迁移及实测的 PL/pgSQL、JSONB、numeric 金额、唯一索引、ON CONFLICT、事务锁与并发幂等行为一致，未发现版本阻塞。主要额外检查针对 PostgreSQL 16 引入的角色成员关系 `inherit_option` 与 `set_option`：PG17 实际目录值确认不会因 NOINHERIT 而阻止 authenticator 使用 SET ROLE；INHERIT 明确关闭，避免隐式权限继承。PG15 不提供这两个目录字段，兼容测试按服务器版本读取。

两版都复用了 PostgREST 16.7 与 Supabase JS 真实 HTTP client。该方案验证了支付代码使用的 PostgREST/RPC/数据库行为，不等同于 Supabase 托管网关、Auth、Storage、Realtime、扩展白名单、平台备份/恢复或网络安全策略的验证。PayPal provider 全程合成，未发起 PayPal Sandbox/Live 请求。

## 上线阻塞

- 真实 PayPal Sandbox 闭环仍待用户另行批准：新建隔离 Sandbox App、填入测试凭据、确认 HTTPS 测试域名并批准测试 Webhook/交易；目前没有创建或修改任何 Webhook。
- 生产数据库尚未做结构级只读核验，也未执行迁移、备份或恢复演练。
- 生产切换仍需完成旧 Create 暂停、旧实例排空及回调兼容性验证。
- 商店政策、经营者信息及配送国家名单待确认。
- 正式结账仍关闭；此项测试不授权生产迁移、正式结账、真实付款或部署。

## 构建环境说明

`npm run build` 通过。Next CLI 自动加载并在构建输出中标示了工作区既有 `.env.local` 文件；没有输出任何值，也没有执行 PayPal 或 Supabase 请求。后续如需重新构建，优先使用不含该本地环境文件的隔离工作副本。
