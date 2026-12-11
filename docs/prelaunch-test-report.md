# Krytreee V2.0 上线前测试报告

日期：2026-12-10。结论：本地实现与下列模拟验收通过，**尚未达到正式开放支付条件**。没有执行真实支付、生产数据库操作、Vercel 部署、commit 或 push。

## 已实施

- 八款商品、十五个稳定 SKU / Variant ID，最新价格、规格归属、BEST、尺寸提示、制作周期、运费和赠送挂环规则。
- 共享 Figure Type / Color / Size 组件，明确选择后购买，独立价格、SKU、主图及画廊；没有把不同规格拆成商品卡片。
- 用户确认的大号海螺、巧克力树屋及蓝色马卡龙素材已接入。15 个 SKU 具有目录/素材资格，小号海螺已接入用户确认照片；全局正式支付仍关闭。
- PayPal Create、Capture、Webhook、Reconcile，独立支付事实、不可变快照、幂等请求、操作租约、旧订单兼容及成功页。
- Supabase 存储适配、两份正式增量迁移、本地 JSON 兼容适配、隔离 PostgreSQL 测试及受控 Sandbox 恢复脚本。
- 五个政策页面与待审核清单；没有擅自补写取消、经营主体、关税及隐私保留期限。

实现细节见 [payment-implementation-report.md](payment-implementation-report.md)，完整 SKU 见 [final-product-catalog.md](final-product-catalog.md)，实际文件清单见 [changed-files.md](changed-files.md)。

## 已实际验证

| 检查 | 真实结果 | 证据 / 范围 |
|---|---|---|
| 支付、目录及数据库自动化 | **119 通过，0 失败、0 跳过** | `npm run test:payments`；[原始结果](reports/payment-tests.tap)（Node 文本报告） |
| 15 SKU × 数量 1–4 | **60 个独立组合通过** | 包含在 119 项中；四档运费为 8.99 / 12.98 / 16.97 / 20.96，未开放规格始终拒绝建单 |
| 桌面 / 移动浏览器 | **14 通过，0 失败** | `npm run test:browser`；Chrome 1440px / 390px；[结果](reports/browser-tests.txt) |
| TypeScript | 退出码 0，无诊断 | `npx tsc --noEmit`；构建内部类型检查也通过 |
| ESLint | 退出码 0 | `npm run lint`；[结果](reports/lint.txt) |
| Production build | 通过，32/32 静态页面生成 | `npm run build`，Next.js 16.5.1；[构建结果](reports/build.txt) |
| 原始素材与公开副本 | **53 / 53 SHA-256 相同** | `node scripts/verify-local-assets.cjs`；[结果](reports/asset-integrity.json) |
| 客户端密钥扫描 | 13 个 Production 客户端 JS 文件，配置中的服务端密钥无匹配 | [去敏结果](reports/client-secret-scan.json)；只输出变量名称和是否匹配，不记录值 |
| 依赖审计 | npm audit 返回 0 项已知漏洞 | [审计结果](reports/audit.json)；不代表完整渗透测试 |
| 差异空白检查 | 通过 | `git diff --check`；[结果](reports/diff-check.txt) |

测试全部使用合成订单、合成地址和模拟 PayPal；没有复制真实客户资料。浏览器规格购买测试拦截了 PayPal，会话响应部分使用模拟；另有真实本地 session / Create 请求验证支付关闭及同源保护。

## 数据库验证的实际边界

在本机 PGlite 隔离 PostgreSQL 执行 baseline schema 与两份正式增量迁移。PGlite 不含 pgcrypto 扩展包，测试初始化仅移除 baseline 的扩展安装语句，UUID 使用 PostgreSQL 内置函数；正式迁移 SQL 没有为测试削弱约束。

实际覆盖：历史旧结构 upsert、V2 快照不可变、金额公式约束、请求唯一索引、anon/authenticated 访问拦截、服务角色 RPC、事实只追加、操作及事件租约、过期 token、Webhook 原子写入、异常扣款记录、事务回滚及合成数据库备份恢复。实际 Supabase 适配器通过测试传输层调用这些 SQL RPC，并验证 numeric JSON 规范化。

并发测试覆盖引擎竞争和 SQL 原子领取；**没有验证托管 Supabase 的独立多连接、真实 PostgREST、网络策略或平台备份恢复**。本地 JSON 测试还覆盖跨进程锁、退出进程的锁恢复、旧 camelCase 读取及兼容字段写入。

## 支付故障与安全验证

- 客户端价格 / SKU 篡改、商品与规格不匹配、数量非法、未开放 SKU：拒绝或由服务端真实目录覆盖；不会接受客户端金额。
- 同价不同规格保留各自 SKU；两个海螺价位的全部数量金额有独立组合断言。小号已具备目录资格；正式支付仍受全局关闭门槛限制。
- 调价后的历史订单沿用已存金额；新快照不允许被当前目录价格覆盖。
- 重复 Create/Capture/Webhook、Capture 与 Webhook 竞争：相同请求身份，核验后一次结算，旧租约不能覆盖新结果。
- Create/Capture 超时、数据库写入故障、账本写入失败、进程退出及过期幂等窗口：模拟恢复通过；不自动换请求 ID 再扣款。
- 已扣款但金额、币种、地址或事件绑定异常：保存真实事实及异常原因，原快照不变，不进入 READY，不提示重新付款。
- 未支持国家在 Capture 前拒绝；已扣款异常走复核。Webhook 验签失败不保存为成功事件，received/retryable 能恢复，跨环境/订单/Capture 绑定受检。
- 同源 session、跨站 Create、关闭支付：真实本地接口分别返回 200 / 403 / 503。生产无固定 HTTPS 站点配置时拒绝开放。

这些结果证明模拟场景下的处理行为，尚不能证明真实 PayPal 网络/账户配置已通过验收。

## 2026-12-10 display-only release candidate

- In `D:\krytreee-display-isolated`, with no `.env*` files or payment/database credentials: `npm run lint`, `npx tsc --noEmit`, and `npm run build` all passed. Build generated 32 static pages.
- `npm run test:payments`: 119/119 passed, including 15-SKU pricing and all 60 quantity/shipping combinations. This uses isolated PGlite and simulated payment-provider behavior; it is not a real PayPal test.
- `npm run test:browser`: 16/16 passed on desktop (1440px) and mobile (390px). It covered eight cards and product pages, actual image loading, inquiry data in WhatsApp/email drafts, old order redirects, draft policy notices, session unavailable, cross-origin rejection, and Create hard-disabled (503).
- `git diff --check` passed. No real email/WhatsApp message, PayPal request, database operation, or production environment access occurred.
- Initial browser attempt without local `SITE_URL` correctly failed closed (`SITE_NOT_CONFIGURED`); with a temporary local origin set only in the isolated test process, the suite passed. No deployment environment variable was changed.
- Browser logs contain non-blocking Next.js LCP suggestions for some above-the-fold images. The images decoded successfully and desktop/mobile layouts had no horizontal overflow.
- Release status: display/inquiry candidate is technically ready for a Preview review. Before public deployment, the merchant must verify WhatsApp/email reachability and monitoring, and review the product/policy facts. Four policy routes remain drafts and must not be presented as active terms.

## 页面验收

覆盖首页八个卡片、三个 BEST、八个详情页、Figure Type 必选、三款头套/三色滑梯/三色小屋的主图切换、海螺价格与缺图拦截、数量 1–4、运费总额、提交体只含产品/规格/数量/请求 ID、旧 `/order` 路由跳转、成功页的规格快照与复核提示、五个政策页及 BEST / NEW / PRODUCTS 路由。

所有商品页的主图实际 decode 成功，无横向溢出。桌面与移动购买页截图已人工查看：[桌面](reports/purchase-desktop.png)、[移动](reports/purchase-mobile.png)。没有模拟实际手机硬件、Safari 或所有屏幕宽度。

## 失败、修复及复测

1. 旧实现的单规格目录、最新价格/运费与订单规格记录不完整：已统一目录及支付快照，价格矩阵和规格传递测试通过。
2. 过期租约、支付事实丢失、Webhook 重复收据误判成功及旧 upsert 风险：采用独立账本、token 防护、可恢复事件和 V2 专用触发器；相关故障测试通过。
3. 检查发现旧 Next 依赖存在安全公告风险：更新至同主版本 16.5.1 并修复兼容依赖；lint/build/浏览器和依赖审计通过，没有进行大规模 UI 重构。
4. 新增真实接口验收时，Next 将内部 Request URL 归一为 localhost，导致 127.0.0.1 同源请求错误返回 403，桌面/移动各失败一项。改用实际 Host 对照固定站点，保留跨站和生产 HTTPS 限制，新增恶意 Host / 转发头 / 来源测试；最终 119 项与 14 项全部通过。没有删除或放宽失败断言。

## 尚未验证 / 外部条件阻塞

- **PayPal 实际 Sandbox 交易：未执行。**用户已明确目前没有独立配置，继续本地实现与模拟测试。缺专用 Sandbox Client/Secret、Merchant/Webhook ID、测试账户及可达 Webhook 地址。
- **托管隔离 Supabase：未执行。**缺明确独立的测试项目配置、服务角色及测试库确认。未切换现有生产凭据进行测试。
- **生产结构只读检查：未执行。**未取得专用只读访问；已提供 [production-readonly-preflight.sql](production-readonly-preflight.sql)。
- **正式域名/Vercel Preview/Production/Live 回调：未执行。**需要对应环境及授权；Production 操作仍禁止。
- 真实商家制作/发货验收、物流目的地名单和政策主体事实需用户确认。小号海螺图片已由用户确认并接入。

## 当前状态与复跑

本地预览：[http://localhost:3001](http://localhost:3001)，目录在 `/shop`。所有实际支付关闭，15 个 SKU 的资格仅表示目录与素材已可验收；KRY-PFS-TRIPLET 素材资格已通过，全部正式支付继续关闭。

复跑命令：`npm run test:payments`、`npm run test:browser`（先启动 3001 本地服务）、`npx tsc --noEmit`、`npm run lint`、`npm run build`、`node scripts/verify-local-assets.cjs`、`git diff --check`。构建前停止开发服务，避免 `.next` 文件竞争；构建后重新启动本地预览。证据日志不包含任何实际密钥或客户资料。

生产步骤与回滚见 [production-deployment-runbook.md](production-deployment-runbook.md)，放行条件见 [remaining-blockers.md](remaining-blockers.md)。


## 2026-12-10 Emergency two-product price/gating revalidation

- Final +USD 5 catalog matrix applied to all 15 SKUs. The 60 SKU × quantity (1–4) calculations passed, including shipping cents and checkout rejection for the 13 disabled SKUs.
- `npm run test:payments`: 119 passed, 0 failed. Tests use synthetic payment-provider data and isolated PGlite; this is not a real PayPal Sandbox transaction.
- `KRYTREEE_NATIVE_PROFILE=pg17 npm run test:native`: 23 passed, 0 failed against local PostgreSQL 17.6 + loopback PostgREST. The provider is synthetic; no PayPal API, public webhook, or production endpoint was called. Both launch SKUs × quantities 1–4 were verified through the native HTTP/database adapter.
- `npm run lint`, `npx tsc --noEmit`, `git diff --check`: passed.
- A Next.js production build was not run because the workspace contains a production `.env.local`; the build could load those unrelated settings. No Live values were read or used.
- Checkout remains globally closed; only two variants are catalog-eligible. Country allowlist, production backup/schema check, published policies, real Sandbox closed-loop test, migration/deployment approvals remain blocking.
