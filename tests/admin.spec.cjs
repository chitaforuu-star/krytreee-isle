/* eslint-disable @typescript-eslint/no-require-imports -- Playwright test fixtures use CommonJS. */
const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const path=require('node:path');

test('admin login is isolated, bilingual, persistent and responsive',async({page},testInfo)=>{
  const response=await page.goto('/admin/login');
  expect(response.status()).toBe(200);
  await expect(page).toHaveTitle(/Krytreee Admin/);
  await expect(page.getByRole('heading',{name:'Sign in to your workspace'})).toBeVisible();
  await expect(page.locator('.site-header')).toHaveCount(0);
  await expect(page.getByRole('link',{name:/Krytreee/})).toHaveAttribute('href','/admin');
  await expect(page.getByRole('textbox',{name:'Email address'})).toBeVisible();
  await expect(page.getByLabel('Password')).toBeVisible();
  await expect(page.getByRole('link',{name:/sign up|register/i})).toHaveCount(0);
  await page.getByRole('button',{name:'中',exact:true}).click();
  await expect(page.getByRole('heading',{name:'登录管理后台'})).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang','zh-CN');
  await page.reload();
  await expect(page.getByRole('heading',{name:'登录管理后台'})).toBeVisible();
  const reportDir=path.join(process.cwd(),'docs','reports');
  fs.mkdirSync(reportDir,{recursive:true});
  await page.addStyleTag({content:'nextjs-portal{display:none!important}'});
  await page.screenshot({path:path.join(reportDir,`admin-login-${testInfo.project.name}.png`),fullPage:true});
  await page.getByLabel('邮箱地址').fill('not-an-email');
  await page.getByLabel('密码').fill('invalid-test-password');
  await expect(page.getByLabel('邮箱地址')).toHaveAttribute('type','email');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
});

test('unauthenticated admin page redirects to login and session API denies access',async({page})=>{
  const response=await page.goto('/admin');
  await expect(page).toHaveURL(/\/admin\/login$/);
  expect(response.status()).toBe(200);
  const api=await page.request.get('/api/admin/session');
  expect([401,403,503]).toContain(api.status());
  expect(api.status()).not.toBe(200);
});

test('order list and detail pages and APIs deny unauthenticated direct access',async({page})=>{
  await page.goto('/admin/orders');
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.goto('/admin/orders/test-order-id');
  await expect(page).toHaveURL(/\/admin\/login$/);
  for(const path of ['/api/admin/orders','/api/admin/orders?page=2','/api/admin/orders/test-order-id']){
    const response=await page.request.get(path);
    expect([401,403,503]).toContain(response.status());
    expect(response.status()).not.toBe(200);
  }
});

test('admin entry and section routes retain the intended auth boundary',async({page})=>{
  await page.goto('/admin/orders');
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.goto('/admin/not-a-module');
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test('store route group retains consumer header, title and URL',async({page})=>{
  const response=await page.goto('/products/castle-charm');
  expect(response.status()).toBe(200);
  await expect(page.locator('.site-header')).toBeVisible();
  await expect(page.locator('h1')).toContainText('Gothic Castle Chapel');
  await expect(page).toHaveTitle('Gothic Castle Chapel');
});
