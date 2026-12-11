# 独立 Sandbox + Supabase + Vercel Preview

本轮只准备文件、脚本与本地测试，不部署、不连接真实测试账户、不安装 Docker、不购买服务。前台人工 13 项验收由用户确认完成；不将其冒充自动化结果。

## 最简后台操作

1. PayPal Developer → Apps & Credentials → **Sandbox**：复用原 App，确认绑定的 Business 测试商户。保存 Client ID、Secret、Merchant ID；Testing Tools → Sandbox Accounts 复用 Personal 测试买家。不要修改 Live 标签页。
2. Supabase：优先复用没有客户资料的独立测试项目；否则按账号现有免费额度新建。记录 Project Ref、Project URL、服务端 service_role key 及 anon key（后者用于真实匿名权限测试），不要将 publishable key 当服务角色使用。不增加付费计划。
3. 本地复制 `.env.sandbox.example` 为 `.env.sandbox.local`，填入专用测试值；`PAYMENTS_TEST_DATABASE_CONFIRMED=true` 仅在确认项目隔离后设置。国家名单填写测试目的地，不代表批准正式配送政策。先保持 `PAYMENT_CREATE_ENABLED=false`。
4. 在独立测试项目 SQL Editor 确认项目 Ref，再执行 `docs/test-database-migration.sql` 一次（仅空库）；已有测试库先核验已执行版本。随后执行 `docs/test-database-verify.sql`，应返回结构/权限通过。合并文件与三份源文件二选一，不重复执行。
5. 将文件路径告知代理即可，不在聊天发送密钥。运行配置检查，再运行实际 PostgREST 验证。真实数据库执行和 API 探测尚未发生。

## 脚本

在项目根目录运行：

```powershell
node scripts/sandbox-config.cjs .env.sandbox.local
node scripts/prepare-test-database.cjs
node scripts/verify-test-database.cjs .env.sandbox.local
```

第一个只检查；第二个离线生成 SQL；第三个只有配置隔离通过后才访问测试 Supabase，使用 limit=0 读取结构访问资格，claim 不存在的合成 ID，不创建订单或支付。报告只写布尔结果。迁移通过 SQL Editor 人工执行；没有把不受支持的 SQL 执行功能误当成 Supabase 数据 REST API。

本地 Sandbox 启动：在**独立工作副本**安装相同锁文件依赖，不复制 `.env.local`、`.env.production*`、`.env.development*`、`.next` 或 `.data`。复制专用 Sandbox 文件后运行：

```powershell
node scripts/start-sandbox.cjs .env.sandbox.local
```

脚本使用 3002 端口，拒绝含现用 `.env.local` 的工作目录，清除继承的支付/数据库环境变量后只注入测试文件。浏览器结账经与 SITE_URL 相同的测试 HTTPS 入口访问。当前 3001 人工验收预览不受此脚本修改。

## Vercel Preview（后续部署仍需明确授权）

- 优先在现有项目使用仅 Preview/测试分支的变量覆盖；如果无法证明与 Production 分离，改用不含生产集成的独立测试项目，先确认免费额度，不购买服务。
- Settings → Environment Variables：将模板中的配置限定为 Preview 或具体测试分支，不勾选 Production，不执行 `vercel env pull` 来复制生产值。删除测试作用域中继承的 PAYPAL_*、SUPABASE_* 和任何公开前缀密钥。已有 Production 的值保持原样。
- `PAYMENT_MODE=sandbox`、`PAYMENT_DATABASE_MODE=supabase`；配置确切测试 Project Ref；Live 发布与政策门槛不设置为 true。Preview 运行时会拒绝 Live 模式与不匹配的项目身份。
- `.env.sandbox.local` 不会自动成为 Vercel 环境配置：值应由操作者单独保存到 Preview 服务端变量；不得上传该文件作为公开资产。
- 首个测试工件先保持 Create 关闭。获得固定的 Preview/测试别名后，将 `SITE_URL` 设为其 HTTPS origin，再更新测试环境工件；环境变量不会追溯改变旧部署。测试期间固定 URL，不混用旧 deployment URL。
- PayPal Sandbox App → Webhooks → Add Webhook：URL 为该测试域名的 `/api/paypal/webhook`，订阅 PAYMENT.CAPTURE.COMPLETED，填写对应 Webhook ID 后更新测试工件。
- Preview Deployment Protection 可能拦截 PayPal 回调。只为测试域名安排可达性；不关闭生产保护。优先采用免费可用的测试域名例外；若账号只提供 secret bypass，必须单独保护该值并从日志/证据中去除，不将带 secret 的 URL 贴入报告。未解决可达性时不声称 Webhook 已验证。
- 使用实际 Sandbox 交易验证回调。当前 PayPal 回传验签方式不支持仅靠 Webhook Simulator 完成签名验收。
- 配置、访问控制、Supabase RPC 探测通过后，仅在测试环境将 Create 开启，执行十五 SKU、两个海螺价格、数量运费、Capture/Webhook 重复及恢复测试。保留去敏证据；结束后关闭测试 Create。

## 隔离检查

配置脚本会拒绝 Live 模式、生产变量名称、与现用生产配置相同的商户凭据/数据库密钥或数据库 hostname；域名与显式测试 Ref 必须一致。当前运行时也增加 Preview Live 拦截及已知生产凭据复用拦截。若生产值未注入或不在本机文件中，代码无法凭空判定陌生密钥属于哪个账户，因此后台人工确认不能省略。

`.env.sandbox.example` 可被 Git 跟踪，只有空凭据；`.env.sandbox.local` 和其他 `.env*` 继续忽略。没有密钥的布尔值和模式名不代表已有测试环境。

## 资料

- https://developer.paypal.com/api/rest/
- https://developer.paypal.com/api/rest/webhooks/rest/
- https://vercel.com/docs/environment-variables
- https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection
- https://supabase.com/docs/guides/getting-started/api-keys
