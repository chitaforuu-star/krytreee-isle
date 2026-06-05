# Krytreee^isle

A standalone handmade store for Sylvanian accessories and miniature charms.

## Local development

```bash
npm install
npm run dev
```

Open [http://localhost:3001](http://localhost:3001).

## Replace product images

Put product images in `public/products/` and keep the filenames used in `src/data/products.ts`.

Current image files:

- `castle-01.jpg`
- `castle-02.jpg`
- `fish-tank-01.jpg`
- `fish-tank-02.jpg`
- `hood-01.jpg` to `hood-07.jpg`

If you rename or add images, update the `images` array for that product in `src/data/products.ts`.

## Update products and prices

Edit `src/data/products.ts`.

You can change:

- `name`
- `priceFrom`
- `currency`
- `status`
- `size`
- `description`
- `images`

Price is shown on the site as `From USD XX`.

## Configure Formspree

Create a `.env.local` file from `.env.example` and add your Formspree endpoint:

```bash
NEXT_PUBLIC_FORMSPREE_ENDPOINT=https://formspree.io/f/your-form-id
```

If this variable is empty, the order page stays available and shows `Order form is not configured yet.`

## Deploy to Vercel

Suggested Vercel project name:

`krytreee-isle`

Deployment steps:

1. Push this project to GitHub.
2. Import the repository into Vercel.
3. Set the Framework Preset to `Next.js`.
4. In Vercel Dashboard, open `Project Settings -> Environment Variables`.
5. Add `NEXT_PUBLIC_FORMSPREE_ENDPOINT` and paste your Formspree endpoint value.
6. Redeploy or deploy the project.

## Project structure

```txt
src/
  app/
    contact/
      page.tsx
    faq/
      page.tsx
    order/
      page.tsx
    products/
      [slug]/
        page.tsx
    globals.css
    layout.tsx
    page.tsx
  components/
    contact-links.tsx
    faq-list.tsx
    order-form.tsx
    product-card.tsx
    site-footer.tsx
    site-header.tsx
  data/
    contact.ts
    products.ts
    site.ts
```
