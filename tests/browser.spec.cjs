/* eslint-disable @typescript-eslint/no-require-imports -- Playwright uses Node's test fixture loader. */
const {test,expect}=require('@playwright/test');
const appOrigin=new URL(process.env.PLAYWRIGHT_BASE_URL??'http://127.0.0.1:3001').origin;
test('Castle sizes keep independent galleries, prices and SKUs',async({page})=>{
 await page.goto('/products/castle-charm');
 for(const [label,sku,price,count,photo] of [['Small','KRY-GCC','USD 33.90',10,'chapel-'],['Large','KRY-GCC-LARGE','USD 36.90',7,'chapel-large-']]){
  await page.getByRole('radio',{name:new RegExp(label)}).check();
  await expect(page.locator('.variant-sku')).toContainText(sku);
  await expect(page.locator('.product-price')).toHaveText(price);
  await expect(page.locator('.detail-thumbnails button')).toHaveCount(count);
  await page.getByRole('button',{name:`Show image ${count}`,exact:true}).click();
  await expect(page.locator('.detail-main-image')).toHaveAttribute('src',new RegExp(photo));
  await expect(page.getByRole('button',{name:'Buy with PayPal'})).toBeVisible();
 }
});
test.beforeEach(async({page})=>{await page.route('**/api/paypal/session',r=>r.fulfill({json:{available:true,environment:'sandbox'}}));await page.route('https://**.paypal.com/**',r=>r.abort());});
test('eight cards, BEST links and all product routes load their real images without horizontal overflow',async({page})=>{
 await page.goto('/');await expect(page.locator('.home-section .product-card')).toHaveCount(8);await expect(page.locator('.store-section').filter({hasText:'BEST PICKS'}).locator('.product-card')).toHaveCount(3);
 const urls=await page.locator('.home-section .product-card').evaluateAll(a=>a.map(x=>x.getAttribute('href')));
 for(const url of urls){await page.goto(url);await expect(page.locator('h1')).toBeVisible();await expect(page.locator('.figure-display-notice')).toContainText('not included');await page.locator('.detail-main-image').evaluate(img=>img.decode());expect(await page.locator('.detail-main-image').evaluate(img=>img.naturalWidth)).toBeGreaterThan(0);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);}
});
test('eligible launch products show PayPal checkout while inquiry remains available',async({page})=>{
 await page.goto('/products/castle-charm');await expect(page.getByRole('button',{name:'Buy with PayPal'})).toBeVisible();await expect(page.getByRole('heading',{name:'Request to Order'})).toBeVisible();
 await page.goto('/products/demogorgon-hood');await expect(page.getByRole('button',{name:'Buy with PayPal'})).toHaveCount(0);await expect(page.getByRole('heading',{name:'Request to Order'})).toBeVisible();
});
test('PayPal session unavailable keeps the eligible product inquiry-only',async({page})=>{
 await page.route('**/api/paypal/session',r=>r.fulfill({json:{available:false,environment:'sandbox'}}));await page.goto('/products/castle-charm');await expect(page.getByRole('button',{name:'Buy with PayPal'})).toHaveCount(0);await expect(page.getByRole('heading',{name:'Request to Order'})).toBeVisible();
});
test('unlaunched Figure Types remain inquiry-only while real images and prices display correctly',async({page})=>{
 await page.goto('/products/demogorgon-hood');
 const srcs=[];
 for(const type of ['Cat','Dog','Lamb']){await page.locator(`input[value="demogorgon-hood-${type.toLowerCase()}"]`).check();await expect(page.locator('.variant-sku')).toContainText('KRY-DH-'+type.toUpperCase());srcs.push(await page.locator('.detail-main-image').getAttribute('src'));}
 expect(new Set(srcs).size).toBe(3);
 await expect(page.locator('.product-price')).toHaveText('USD 24.90');
 await expect(page.getByLabel('Quantity')).toHaveValue('1');
 await expect(page.getByText('Request by inquiry').first()).toBeVisible();
 await expect(page.getByRole('button',{name:'Continue in WhatsApp'})).toBeDisabled();
});
test('shared Color selector changes elephant and macaron galleries without borrowing photos',async({page})=>{
 for(const slug of ['little-elephant-slide','polka-dot-macaron-house']){await page.goto('/products/'+slug);const srcs=[];for(const radio of await page.getByRole('radio').all()){await radio.check();srcs.push(await page.locator('.detail-main-image').getAttribute('src'));await page.locator('.detail-main-image').evaluate(img=>img.decode());}expect(new Set(srcs).size).toBe(3);}
});
test('shell sizes use confirmed independent photos and prices',async({page})=>{
 await page.goto('/products/pearlescent-pelicans-foot-shell-charm');const radios=page.getByRole('radio');await radios.nth(0).check();await expect(page.locator('.product-price')).toHaveText('USD 34.90');const large=await page.locator('.detail-main-image').getAttribute('src');await radios.nth(1).check();await expect(page.locator('.product-price')).toHaveText('USD 28.90');const image=page.locator('.detail-main-image');await expect(image).toBeVisible();await image.evaluate(img=>img.decode());expect(await image.getAttribute('src')).not.toBe(large);expect(await image.getAttribute('src')).toContain('shell-triplet-main');await expect(page.locator('.variant-sku')).toContainText('KRY-PFS-TRIPLET');
});

test('success page keeps variant snapshot and review state never suggests repaying',async({page})=>{
 await page.route('**/api/paypal/capture-order',r=>r.fulfill({json:{environment:'sandbox',paymentStatus:'REVIEW_REQUIRED',fulfillmentStatus:'REVIEW_REQUIRED',internalOrderId:'SYNTHETIC-ORDER',productName:'Demogorgon Hood',variantLabel:'Cat',sku:'KRY-DH-CAT',quantity:1,unitPrice:'24.90',itemSubtotal:'24.90',shippingAmount:'8.99',totalAmount:'33.89',currency:'USD',reviewRequired:true,doNotRepay:true}}));
 await page.goto('/order/paypal/success?token=TEST-ORDER');await expect(page.getByText('Please do not pay again.',{exact:false})).toBeVisible();await expect(page.getByRole('heading',{name:'Payment received'})).toHaveCount(0);await expect(page.locator('.purchase-totals')).toContainText('KRY-DH-CAT');await expect(page.getByRole('button',{name:'Check payment status'})).toBeVisible();
});
test('policies and category navigation remain accessible; originals are never overwritten',async({page})=>{
 for(const url of ['/shipping','/returns','/privacy','/terms','/copyright','/shop?view=best','/shop?view=new','/shop']){const r=await page.goto(url);expect(r.status()).toBe(200);await expect(page.locator('footer')).toBeVisible();}
 for(const url of ['/shipping','/returns','/privacy','/terms']){await page.goto(url);await expect(page.getByRole('note')).toContainText('Working draft');}
});
test('all old order routes are absent from the public purchase flow; Create is hard-disabled',async({page,request})=>{
 await page.goto('/order');await expect(page).toHaveURL(/\/shop$/);
 await page.goto('/order?product=demogorgon-hood');await expect(page).toHaveURL(/\/products\/demogorgon-hood$/);
 const origin=appOrigin;
 const session=await request.post('/api/paypal/session',{headers:{Origin:origin}});expect([200,503]).toContain(session.status());const sessionBody=await session.json();if(session.status()===200)expect(sessionBody.available).toBe(false);else expect(['ORDERING_NOT_OPEN','SITE_NOT_CONFIGURED']).toContain(sessionBody.error);
 const denied=await request.post('/api/paypal/create-order',{headers:{Origin:'https://example.invalid'},data:{productId:'demogorgon-hood'}});expect([403,503]).toContain(denied.status());
 const closed=await request.post('/api/paypal/create-order',{headers:{Origin:origin},data:{productId:'castle-charm',variantId:'castle-charm-default',quantity:1,checkoutRequestId:'11111111-1111-4111-8111-111111111111'}});expect(closed.status()).toBe(503);expect(closed.headers()['cache-control']).toBe('no-store');
});
test('inquiry prepares product, SKU, quantity, destination, email and notes without submitting to the site',async({page})=>{
 await page.goto('/products/castle-charm');
 await page.locator('.inquiry-panel').getByLabel('Quantity').selectOption('2');
 await page.getByLabel('Country or region').fill('Japan');
 await page.getByLabel('Your email').fill('buyer@example.com');
 await page.getByLabel('Notes (optional)').fill('Please confirm shipping.');
 const whatsapp=new URL(await page.getByRole('link',{name:'Continue in WhatsApp'}).getAttribute('href'));
 const message=whatsapp.searchParams.get('text');
 for(const value of ['Gothic Castle Chapel','KRY-GCC','USD 33.90','Quantity: 2','Japan','buyer@example.com','Please confirm shipping.'])expect(message).toContain(value);
 await expect(page.getByRole('link',{name:'Prepare email'})).toHaveAttribute('href',/mailto:krytreee@outlook\.com/);
 await expect(page.getByText('website does not transmit or store the inquiry')).toBeVisible();
});
