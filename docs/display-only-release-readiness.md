# Display-only release readiness — 2026-12-10

## Release scope

- Display all eight product cards and fifteen SKU/variant choices with current real product images, stable IDs/slugs/SKUs, and final prices.
- Prioritize Gothic Castle Chapel (USD 33.90) and Mini Aquarium Charm (USD 34.90) in the current catalog order.
- Every product detail page uses Request to Order / inquiry; no PayPal purchase UI is rendered.
- Inquiry drafts include product name/ID, SKU/option, displayed unit price, quantity 1–4, destination country/region, customer email, optional notes, and ask the seller to confirm availability and final shipping before payment.
- The customer chooses WhatsApp or email, reviews the prepared message, and manually presses Send. The website does not receive or store the inquiry, and does not automatically create a PayPal Invoice.
- Display base shipping only: USD 8.99 first item / USD 3.99 additional item. Destination availability and final shipping require manual confirmation. No worldwide delivery or transit promise is made.
- Made to Order production time is 15–30 calendar days; international transit is additional and variable. Figures are excluded. Keyring inclusion follows each product's confirmed catalog configuration.

## Payment safety

- `src/data/store-mode.ts` sets `DISPLAY_ONLY_RELEASE = true` for this release.
- The public payment session reports unavailable. The PayPal Create Order route returns 503 before parsing order input, independent of any stale environment toggle.
- Keep `PAYMENT_CREATE_ENABLED=false` in all deployed environments. No new environment variable is required. This code-level release lock remains active even if the environment is misconfigured.
- Existing Capture/Webhook/Reconcile handlers are retained for legacy order recovery; they are not linked from product or inquiry pages. No PayPal Live Create/Capture or production database operation was run.

## Policies

Shipping, Returns, Privacy, and Terms routes are visibly marked as working drafts and are not linked as active store promises. They contain the confirmed display/inquiry facts and identify outstanding policy questions. Copyright remains the existing published page. Do not remove draft notices or mark policies published without merchant review.

## Contact limitation

The project already has a WhatsApp destination and `krytreee@outlook.com` mailto contact. The inquiry links are syntactically generated for those channels. No message was sent, so actual WhatsApp account reachability and mailbox delivery are not verified. The UI tells customers that sending occurs in their own messaging app after they press Send.

## Before display deployment

- Merchant must confirm that the existing WhatsApp destination and email inbox are monitored and reachable.
- Merchant must review/approve the public product facts and keep all policy routes in draft state until the legal/business details below are completed.
- No production migration is required for this display-only release.
- Deployment itself is not authorized by this preparation task.

## Final isolated verification

- An isolated working copy at `D:\krytreee-display-isolated` contains no `.env*` files. It used only a temporary local `SITE_URL` for browser checks; no PayPal or database credentials were configured.
- `npm run lint`: passed.
- `npx tsc --noEmit`: passed.
- `npm run build`: passed; Next.js 16.5.1 generated all 32 static pages.
- `npm run test:payments`: 119/119 passed, including the current 15-SKU price catalog and 60 SKU × quantity combinations. These are isolated PGlite/simulated-provider checks, not real PayPal transactions.
- `npm run test:browser`: **16/16 passed** across desktop (1440px) and mobile (390px). Checks included eight real product cards, all product detail routes and image decoding, SKU/price/image selection, inquiry fields and generated WhatsApp/email drafts, draft policy banners, old order redirects, and same-origin/session/Create API behavior (closed Create returns 503; cross-origin request returns 403).
- `git diff --check`: passed. The browser run logged non-blocking Next.js LCP suggestions for above-the-fold images; no image failed to load and no horizontal overflow was found.
- A first browser attempt without `SITE_URL` returned the expected fail-closed `SITE_NOT_CONFIGURED`; after setting a local-only origin in the isolated process, the full suite passed. No code or production configuration was changed for this test.
- WhatsApp/email drafts were verified in the browser, but no external message was sent. The merchant still needs to confirm the recipients are reachable and monitored.

## Manual rollback

If the display build has an issue, revert the Vercel deployment to the previous deployment in Vercel. Do not change production database or payment records. Keep `PAYMENT_CREATE_ENABLED=false`; the source-level display-only Create lock remains in the candidate build.

No commit, push, production deployment, production database migration, or payment transaction was performed.
