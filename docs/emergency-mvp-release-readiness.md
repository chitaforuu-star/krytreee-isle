# Emergency MVP Release Readiness — 2026-12-10

## Scope reviewed

- Eight product cards and fifteen stable SKU/variant identities remain in the catalog.
- First launch candidates: Gothic Castle Chapel (`castle-charm`, `castle-charm-default`, `KRY-GCC`) at USD 33.90; Mini Aquarium Charm (`fish-tank-charm`, `fish-tank-charm-default`, `KRY-MAC`) at USD 34.90.
- The legacy Gothic Church Figure Display & Carry Case remains a separate hidden product at USD 68.00 with its historic USD 12.99 shipping configuration. It is not mapped to Castle Chapel.
- Catalog checkout eligibility is true only for the two launch SKU variants. The other thirteen variants stay visible and price-correct but cannot create a checkout order.
- Prices are calculated in integer cents. Shipping logic is USD 8.99 first item + USD 3.99 per additional item (quantities 1–4). This is a base rule and not a universal destination quote.
- Made to Order; production takes 15–30 calendar days, excluding transit. Figures are display-only. Current catalog configuration says the Castle and Aquarium are charms and each includes one keyring loop.

## Current verified local state

- Runtime checkout remains closed unless `PAYMENT_CREATE_ENABLED=true` and the environment passes payment configuration validation.
- No production country allowlist is confirmed. Runtime configuration rejects an empty shipping allowlist. Do not switch Live checkout on until the merchant confirms eligible destinations and the actual shipping policy.
- A product page now labels shipping as a base estimate and requires destination/serviceability and final charge confirmation before payment.
- Payment/database code and local PostgreSQL 17.6 migrations were validated earlier using isolated synthetic data. These results do not constitute a real PayPal Sandbox transaction or production database validation.
- Historical order money snapshots are not re-priced by the current catalog. No historical order or production database was modified in this work.

## P0 blockers for Live automatic checkout

1. Real Sandbox Create → buyer approval → Capture → signed Webhook → order settlement remains unverified.
2. Production schema/RPC/RLS/trigger compatibility and migration preflight remain incomplete; backup and restore have not been performed in this release step.
3. Destination allowlist and destination-dependent shipping confirmation are missing.
4. Shipping, Returns, Privacy and Terms policies remain drafts; unresolved merchant/cancellation/privacy facts need review.
5. No authorized production migration, deployment, or Live checkout release has occurred.

## Safe path available today

The site may be deployed as a catalog with automatic checkout closed, subject to separate deployment approval. For an inquiry, the seller can manually confirm destination, availability and shipping, then issue a PayPal Invoice using the agreed product, SKU, quantity, shipping and total; keep the order in a manual record until payment is verified. This manual invoice workflow has not been integrated or tested by the site and must not be represented as automated checkout.

## Minimum release sequence after approvals

1. Confirm business policies, contact method, eligible destinations and shipping quote rules.
2. Complete isolated Sandbox transaction and webhook recovery test.
3. Run production read-only schema preflight and create/verify a restorable backup.
4. Approve and perform additive production migration; keep Create disabled.
5. Deploy the reviewed compatible build with Live credentials configured only in Vercel Production and a confirmed country allowlist.
6. Verify routes, policy pages, payment callbacks and historical-order handling; only then separately authorize enabling Live Create for `KRY-GCC` and `KRY-MAC`.

No production changes, live payment, commit, push, or deployment were performed.
