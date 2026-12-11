# 本轮实际修改文件

以下为本次已批准的支付实施范围；工作区原有的首页、导航、Footer、FAQ、品牌样式等未提交改动不归入本轮新增工作。

## 应用与购买组件

- src/data/products.ts
- src/data/policies.ts
- src/app/products/[slug]/page.tsx
- src/app/order/page.tsx
- src/app/order/paypal/success/page.tsx
- src/components/order-form.tsx
- src/components/product-purchase.tsx
- src/components/product-variant-selector.tsx
- src/components/product-card.tsx
- src/components/paypal-success-panel.tsx
- src/app/api/paypal/create-order/route.ts
- src/app/api/paypal/capture-order/route.ts
- src/app/api/paypal/webhook/route.ts
- src/app/api/paypal/session/route.ts（新增）
- src/app/api/paypal/reconcile/route.ts（新增）

## 新增支付模块

- src/lib/payment-domain.ts
- src/lib/payment-money.ts
- src/lib/payment-engine.ts
- src/lib/payment-store.ts
- src/lib/payment-local-store.ts
- src/lib/payment-supabase-store.ts
- src/lib/payment-runtime.ts
- src/lib/payment-http.ts
- src/lib/paypal-gateway.ts

## 数据库与测试

- supabase/migrations/20261209_01_payment_expand.sql
- supabase/migrations/20261209_02_payment_rpcs.sql
- tests/helpers.cjs
- tests/payment.test.cjs
- tests/browser.spec.cjs
- playwright.config.cjs
- scripts/register-ts.cjs
- scripts/recover-payment.cjs
- scripts/export-catalog.cjs
- scripts/export-delivery-docs.cjs
- scripts/verify-local-assets.cjs：只读比对原始素材及构建客户端密钥扫描，报告不含实际值。

## 配置与依赖

- package.json / package-lock.json：测试命令与开发测试依赖；Next.js 16.5.1 安全更新及兼容依赖修复。
- .env.example：只有配置名称和安全默认值，没有写入实际密钥。
- .gitignore：忽略浏览器测试临时输出。
- AGENTS.md：Next.js 更新后由 next dev 自动刷新说明块。

## 素材与交付文档

- public/products/v2/shell-baby-main.jpg / shell-baby-detail.jpg
- public/products/v2/chocolate-treehouse-main.jpg / chocolate-treehouse-2.jpg / chocolate-treehouse-3.jpg / chocolate-treehouse-4.jpg
- public/products/v2/pmh-blue-main.png
- docs/materials/*：海螺联系表、编号索引和新增图片映射。
- docs/reports/*：测试结果、构建/Lint 结果及本地界面截图。
- docs/variant-payment-plan.md：实施记录与故障恢复说明。
- docs/product-variant-image-mapping.md / product-image-mapping.json：更新后的完整映射。
- docs/sku-eligibility.md：十五 SKU 的目录购买资格。
- docs/production-readonly-preflight.sql：生产只读核验脚本，未在生产执行。
- docs/payment-launch-runbook.md：唯一上线顺序及双版本回滚方案。
- docs/policy-review.md：待确认的经营者与销售政策内容。
- docs/prelaunch-test-report.md：真实测试结果与未验证范围。
- docs/remaining-blockers.md：P0 / P1 / P2 与用户操作。
- docs/final-product-catalog.md：八款商品十五 SKU。
- docs/payment-implementation-report.md、production-deployment-runbook.md、store-policy-review.md：最终交付版本。
- docs/final-payment-migration.sql：两个版本化迁移文件的完整审核合并副本；不要与版本化文件重复执行。

用户素材源目录没有修改；原有八张指定主图保留。既有 .env.local 没有修改。本轮没有 commit、push、生产迁移、Live 扣款或部署。

## Final Integration Preparation 增量

- public/products/v2/shell-triplet-main.png：用户确认小号原图副本。
- src/data/products.ts：小号规格图片及目录资格。
- src/lib/payment-runtime.ts：Preview 与已知生产凭据误用拦截。
- tests/payment.test.cjs、tests/browser.spec.cjs：十五 SKU、隔离配置、小号实图与价格复测。
- .env.sandbox.example、.gitignore：空值模板与忽略例外。
- scripts/sandbox-config.cjs、start-sandbox.cjs、prepare-test-database.cjs、verify-test-database.cjs。
- docs/test-database-migration.sql、test-database-verify.sql、production-readonly-preflight.sql。
- docs/preview-sandbox-setup.md、legacy-create-pause.patch、final-integration-preparation.md。
- 既有目录、映射、阻塞、测试、实施及上线文档同步更新。

## 方案 A 原生集成增量

- scripts/native-test-config.cjs、setup-native-test.cjs、native-api-proxy.cjs、start-native-stack.cjs、test-native-legacy-upgrade.cjs、collect-native-evidence.cjs。
- scripts/sandbox-config.cjs、src/lib/payment-runtime.ts：仅本机原生测试入口适配，Production/Vercel禁止使用。
- tests/native-integration.test.cjs：真实PostgreSQL与PostgREST验收75项，PayPal提供方为本地合成替身。
- package.json / package-lock.json：pg开发依赖及test:native命令。
- .env.sandbox.example：新增本地测试开关说明；.env.sandbox.local仅更新独立测试库配置，仍忽略，不提交。
- docs/native-integration-report.md、reports/native-*：安装、迁移、权限、HTTP、并发及全量回归证据。
- 工具、数据库和受限私有配置位于D:/krytreee-test-a，未写入生产。
