/* eslint-disable @typescript-eslint/no-require-imports -- Generate review documents from the current static catalog. */
require('./register-ts.cjs');
const fs=require('node:fs');
const {getActiveProducts,isVariantPurchasable}=require('../src/data/products.ts');
const products=getActiveProducts();
const rows=['# 最终商品目录 — Krytreee V2.0','', '更新：2026-12-10。已实施；目录不等于已开放真实支付。八款商品、十五个稳定 SKU。','', '## 统一销售配置','', '- USD / PayPal；数量 1–4。','- 首件 $8.99，增加一件 $3.99。','- Made to Order；Production Time: 15–30 Calendar Days。','- Approximate size: 4–8 cm, depending on the design and variant.','- 玩偶不包含；挂件每件赠送一个挂环。','- Baby Size 适配约 4–5 cm 玩偶；Triplet Baby Size 适配约 3–3.5 cm 玩偶，仅海螺提供。','- 大部分国家及地区配送，仍须确认承运商范围及当地限制；实际目的地须在服务端允许名单中。','', '| 商品 | Product ID | SKU | Variant ID | 规格轴 / 名称 | USD | 素材资格 | BEST | 挂环 |','|---|---|---|---|---|---:|---|---|---|'];
for(const p of products)for(const v of p.variants)rows.push(`| ${p.name} | ${p.id} | ${v.sku} | ${v.id} | ${p.variantOption??'Default'} / ${v.label} | ${v.price.toFixed(2)} | ${isVariantPurchasable(p,v)?'可验收':'关闭：待确认独立图片'} | ${p.isBestPick?'是':'否'} | ${p.keyringIncluded?'赠送一个':'不适用'} |`);
rows.push('','## 历史记录','', '隐藏的历史默认商品 ID gothic-church-figure-display-carry-case 保留名称与原 $68 / $12.99 运费配置；不作为第九个商品卡片。历史订单使用保存的金额，不按当前商品目录重新计价。','', '## 发布状态','', '15 个 SKU 具备当前目录/素材资格；海螺 Triplet Baby Size 图片已于 2026-12-10 确认。全部真实支付仍关闭：专用 Sandbox、托管隔离数据库、配送范围、政策审核与生产授权尚未完成。');
fs.writeFileSync('docs/final-product-catalog.md',rows.join('\n')+'\n');
fs.copyFileSync('docs/variant-payment-plan.md','docs/payment-implementation-report.md');
const {policies}=require('../src/data/policies.ts');
const policyReview=[fs.readFileSync('docs/policy-review.md','utf8'),'','## 当前页面完整审核正文','', '以下正文直接取自当前页面配置；draft 仍未获准正式发布，Copyright 沿用现有 published 状态，不代表本轮完成法律审核。',''];
for(const p of Object.values(policies)){policyReview.push(`### ${p.title} — ${p.status}`,'',`页面：/${p.slug}`,'');for(const section of p.sections)policyReview.push(`**${section.heading}**`,'',section.content??'','');}
fs.writeFileSync('docs/store-policy-review.md',policyReview.join('\n')+'\n');
fs.copyFileSync('docs/payment-launch-runbook.md','docs/production-deployment-runbook.md');
