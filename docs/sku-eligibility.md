# Fifteen SKU eligibility — display-only release

All fifteen SKUs are visible with their stable product/variant/SKU mapping and current price. Runtime automatic checkout is globally disabled for this release; the two launch candidates remain catalog-qualified for a future separately approved payment release, but are not payable now. All product pages offer manual inquiry only.

| SKU | Variant ID | Price USD | Catalog qualification | Automatic checkout in this release |
|---|---|---:|---|---|
| KRY-GCC | castle-charm-default | 33.90 | Yes | No |
| KRY-MAC | fish-tank-charm-default | 34.90 | Yes | No |
| KRY-DH-CAT | demogorgon-hood-cat | 24.90 | No | No |
| KRY-DH-DOG | demogorgon-hood-dog | 24.90 | No | No |
| KRY-DH-LAMB | demogorgon-hood-lamb | 24.90 | No | No |
| KRY-ELS-PINK | little-elephant-slide-pink | 33.90 | No | No |
| KRY-ELS-BLUE | little-elephant-slide-blue | 33.90 | No | No |
| KRY-ELS-YELLOW | little-elephant-slide-yellow | 33.90 | No | No |
| KRY-PMH-PINK | polka-dot-macaron-house-pink | 34.90 | No | No |
| KRY-PMH-MINT | polka-dot-macaron-house-mint | 34.90 | No | No |
| KRY-PMH-BLUE | polka-dot-macaron-house-blue | 34.90 | No | No |
| KRY-PFS-BABY | pearlescent-pelicans-foot-shell-charm-baby | 34.90 | No | No |
| KRY-PFS-TRIPLET | pearlescent-pelicans-foot-shell-charm-triplet | 24.90 | No | No |
| KRY-RCT | red-cookie-treehouse-default | 34.90 | No | No |
| KRY-CCT | chocolate-cookie-treehouse-default | 34.00 | No | No |

`DISPLAY_ONLY_RELEASE=true` blocks the Create API before request parsing. `PAYMENT_CREATE_ENABLED` must also remain false in deployment configuration. The other PayPal routes are retained for historical payment recovery and are not exposed as purchase entry points.
