/* eslint-disable @typescript-eslint/no-require-imports -- Playwright test fixtures use CommonJS. */
const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const path=require('node:path');

test('admin pages use isolated layout, switch and persist language, and fit the viewport',async({page},testInfo)=>{
  await page.goto('/admin');
  await expect(page).toHaveTitle('Krytreee Admin');
  await expect(page.getByRole('heading',{name:'Overview'})).toBeVisible();
  await expect(page.locator('.site-header')).toHaveCount(0);
  await expect(page.getByText('Data not connected').first()).toBeVisible();
  await expect(page.locator('.admin-metric-value')).toHaveCount(5);
  await expect(page.locator('.admin-metric-value').first()).toHaveText('—');
  await expect(page.locator('body')).not.toContainText(/\$\d|USD \d/);
  await expect(page.getByRole('link',{name:/Orders/})).toHaveAttribute('href','/admin/orders');
  await page.getByRole('button',{name:'中',exact:true}).click();
  await expect(page.getByRole('heading',{name:'运营概览'})).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang','zh-CN');
  await page.reload();
  await expect(page.getByRole('heading',{name:'运营概览'})).toBeVisible();
  const reportDir=path.join(process.cwd(),'docs','reports');
  fs.mkdirSync(reportDir,{recursive:true});
  await page.addStyleTag({content:'nextjs-portal{display:none!important}'});
  await page.screenshot({path:path.join(reportDir,`admin-${testInfo.project.name}.png`),fullPage:true});
  if(testInfo.project.use.isMobile) await page.locator('.admin-menu-toggle').click();
  await page.getByRole('link',{name:/订单/}).click();
  await expect(page).toHaveURL(/\/admin\/orders$/);
  await expect(page.locator('h1')).toHaveText('订单');
  await expect(page.getByText('开发中')).toBeVisible();
  const dimensions=await page.evaluate(()=>({width:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth}));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.width+1);
});

test('admin routes do not resolve for invalid modules',async({page})=>{
  const response=await page.goto('/admin/not-a-module');
  expect(response.status()).toBe(404);
});

test('store route group retains consumer header, title and URL',async({page})=>{
  const response=await page.goto('/products/castle-charm');
  expect(response.status()).toBe(200);
  await expect(page.locator('.site-header')).toBeVisible();
  await expect(page.locator('h1')).toContainText('Gothic Castle Chapel');
  await expect(page).toHaveTitle('Gothic Castle Chapel');
});

test('mobile admin navigation opens and closes without horizontal overflow',async({page},testInfo)=>{
  test.skip(!testInfo.project.use.isMobile,'mobile navigation is specific to the mobile viewport');
  await page.goto('/admin');
  const menu=page.getByRole('button',{name:'Open menu'});
  await expect(menu).toBeVisible();
  await menu.click();
  await expect(page.locator('.admin-sidebar.is-open .admin-nav')).toBeVisible();
  await page.getByRole('link',{name:/Orders/}).click();
  await expect(page).toHaveURL(/\/admin\/orders$/);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
});
