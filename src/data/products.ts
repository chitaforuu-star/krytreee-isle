export type ProductStatus = "available" | "sold-out" | "hidden";

export type ProductCategory = {
  name: string;
  slug:
    | "miniature-accessories"
    | "doll-clothing"
    | "handmade-collectibles"
    | "isle-editions";
};

export type ProductVariant = {
  id: string; productId: string; sku: string; label: string;
  price: number | null; shipping: number | null;
  status: ProductStatus; checkoutEnabled: boolean;
  images: string[]; imageStatus: "matched" | "pending";
  compatibility: "baby-size" | "triplet-baby-size";
};

export type Product = {
  variantOption?: "Figure Type" | "Color" | "Size";
  variants?: ProductVariant[];
  checkoutEnabled?: boolean;
  id: string;
  slug: string;
  name: string;
  shortName?: string;
  category: string;
  categorySlug: ProductCategory["slug"];
  price: number | null;
  currency: "USD";
  shipping: number | null;
  images: string[];
  /** Optional explicit gallery override for a future catalog editor. */
  galleryImages?: string[];
  detailImages?: string[];
  coverImage: string | null;
  description: string;
  shortDescription: string;
  materials?: string;
  size?: string;
  productionTime?: string;
  /** Customer-facing inclusions and fit guidance. */
  figureIncluded: false;
  keyringIncluded?: boolean;
  includedAccessories?: string[];
  compatibility?: "baby-size" | "baby-and-triplet-baby-size";
  careInstructions?: string;
  status: ProductStatus;
  isNew: boolean;
  isLimited: boolean;
  /** Optional manually curated homepage/navigation recommendation. */
  isBestPick?: boolean;
  madeToOrder: boolean;
  active: boolean;
  /** Business-confirmed maximum packaged weight used for server-side eligibility. */
  packagedWeightGrams?: number;
};

export const productCategories: ProductCategory[] = [
  { name: "Miniature Accessories", slug: "miniature-accessories" },
  { name: "Doll Clothing", slug: "doll-clothing" },
  { name: "Handmade Collectibles", slug: "handmade-collectibles" },
  { name: "Isle Editions", slug: "isle-editions" },
];

export const DEFAULT_PRODUCT_ID = "gothic-church-figure-display-carry-case";

export type ProductWithShipping = Product & { shipping: number; price: number };

export const products: Product[] = ([
  {
    "id": "gothic-church-figure-display-carry-case",
    "slug": "gothic-church-figure-display-carry-case",
    "name": "Gothic Church Figure Display & Carry Case",
    "shortName": "Gothic Church Carry Case",
    "category": "Isle Editions",
    "categorySlug": "isle-editions",
    "price": 68,
    "currency": "USD",
    "shipping": 12.99,
    "images": [],
    "coverImage": null,
    "shortDescription": "A sculptural display and carry case made for small figure worlds.",
    "description": "A compact Gothic Church inspired display and carry case for keeping a favorite small figure close, protected, and ready for its next tiny journey.",
    "status": "hidden",
    "isNew": true,
    "isLimited": false,
    "madeToOrder": true,
    "packagedWeightGrams": 100,
    "figureIncluded": false,
    "keyringIncluded": false,
    "compatibility": "baby-size",
    "productionTime": "7 Business Days",
    "active": false
  },
  {
    "id": "castle-charm",
    "slug": "castle-charm",
    "name": "Gothic Castle Chapel",
    "category": "Handmade Collectibles",
    "categorySlug": "handmade-collectibles",
    "price": 33.90,
    "currency": "USD",
    "shipping": 12.99,
    "images": [
      "/products/v2/chapel-1.jpg",
      "/products/v2/chapel-2.png",
      "/products/v2/chapel-3.jpg",
      "/products/v2/chapel-4.jpg",
      "/products/v2/chapel-5.png",
      "/products/v2/chapel-6.jpg",
      "/products/v2/chapel-7.jpg",
      "/products/v2/chapel-8.jpg",
      "/products/v2/chapel-9.jpg",
      "/products/v2/chapel-10.jpg"
    ],
    "galleryImages": [
      "/products/v2/chapel-1.jpg",
      "/products/v2/chapel-2.png",
      "/products/v2/chapel-3.jpg",
      "/products/v2/chapel-4.jpg",
      "/products/v2/chapel-5.png",
      "/products/v2/chapel-6.jpg",
      "/products/v2/chapel-7.jpg",
      "/products/v2/chapel-8.jpg",
      "/products/v2/chapel-9.jpg",
      "/products/v2/chapel-10.jpg"
    ],
    "coverImage": "/products/v2/chapel-1.jpg",
    "shortDescription": "A hand-finished miniature charm created as a tiny world to carry.",
    "description": "A miniature castle-inspired charm designed for small figure worlds.",
    "status": "available",
    "isNew": false,
    "isLimited": false,
    "madeToOrder": true,
    "packagedWeightGrams": 100,
    "figureIncluded": false,
    "keyringIncluded": true,
    "includedAccessories": [
      "One complimentary keyring loop"
    ],
    "compatibility": "baby-size",
    "productionTime": "7 Business Days",
    "active": true,
    "checkoutEnabled": true,
    "variantOption": "Size",
    "variants": [
      {
        "id": "castle-charm-default",
        "productId": "castle-charm",
        "sku": "KRY-GCC",
        "label": "Small",
        "price": 33.90,
        "shipping": 12.99,
        "status": "available",
        "checkoutEnabled": true,
        "images": [
          "/products/v2/chapel-1.jpg",
          "/products/v2/chapel-2.png",
          "/products/v2/chapel-3.jpg",
          "/products/v2/chapel-4.jpg",
          "/products/v2/chapel-5.png",
          "/products/v2/chapel-6.jpg",
          "/products/v2/chapel-7.jpg",
          "/products/v2/chapel-8.jpg",
          "/products/v2/chapel-9.jpg",
          "/products/v2/chapel-10.jpg"
        ],
        "imageStatus": "matched",
        "compatibility": "baby-size"
      },
      {
        "id": "castle-charm-large",
        "productId": "castle-charm",
        "sku": "KRY-GCC-LARGE",
        "label": "Large",
        "price": 36.90,
        "shipping": 12.99,
        "status": "available",
        "checkoutEnabled": true,
        "images": [
          "/products/v2/chapel-large-1.jpg",
          "/products/v2/chapel-large-2.jpg",
          "/products/v2/chapel-large-3.jpg",
          "/products/v2/chapel-large-4.jpg",
          "/products/v2/chapel-large-5.jpg",
          "/products/v2/chapel-large-6.jpg",
          "/products/v2/chapel-large-7.png"
        ],
        "imageStatus": "matched",
        "compatibility": "baby-size"
      }
    ],
    "size": "Approximate size: 4–8 cm, depending on the design and variant.",
    "isBestPick": true
  },
  {
    "id": "fish-tank-charm",
    "slug": "fish-tank-charm",
    "name": "Mini Aquarium Charm",
    "category": "Miniature Accessories",
    "categorySlug": "miniature-accessories",
    "price": 36.90,
    "currency": "USD",
    "shipping": 12.99,
    "images": [
      "/products/v2/aquarium-1.png",
      "/products/v2/aquarium-2.jpg",
      "/products/v2/aquarium-3.png"
    ],
    "galleryImages": [
      "/products/v2/aquarium-1.png",
      "/products/v2/aquarium-2.jpg",
      "/products/v2/aquarium-3.png"
    ],
    "coverImage": "/products/v2/aquarium-1.png",
    "shortDescription": "A small underwater scene made for Sylvanian friends.",
    "description": "A miniature fish tank charm designed for small figure worlds.",
    "status": "available",
    "isNew": false,
    "isLimited": false,
    "madeToOrder": true,
    "packagedWeightGrams": 100,
    "figureIncluded": false,
    "keyringIncluded": true,
    "includedAccessories": [
      "One complimentary keyring loop"
    ],
    "compatibility": "baby-size",
    "productionTime": "7 Business Days",
    "active": true,
    "checkoutEnabled": true,
    "variants": [
      {
        "id": "fish-tank-charm-default",
        "productId": "fish-tank-charm",
        "sku": "KRY-MAC",
        "label": "Mini Aquarium Charm",
        "price": 36.90,
        "shipping": 12.99,
        "status": "available",
        "checkoutEnabled": true,
        "images": [
          "/products/v2/aquarium-1.png",
          "/products/v2/aquarium-2.jpg",
          "/products/v2/aquarium-3.png"
        ],
        "imageStatus": "matched",
        "compatibility": "baby-size"
      }
    ],
    "size": "Approximate size: 4–8 cm, depending on the design and variant.",
    "isBestPick": true
  },
  {
    "currency": "USD",
    "shipping": 12.99,
    "status": "available",
    "isNew": false,
    "isLimited": false,
    "madeToOrder": true,
    "packagedWeightGrams": 100,
    "figureIncluded": false,
    "productionTime": "7 Business Days",
    "active": true,
    "compatibility": "baby-size",
    "checkoutEnabled": false,
    "id": "demogorgon-hood",
    "slug": "demogorgon-hood",
    "name": "Demogorgon Hood",
    "category": "Doll Clothing",
    "categorySlug": "doll-clothing",
    "price": 24.90,
    "images": [
      "/products/v2/dh-overview-1.jpg"
    ],
    "coverImage": "/products/v2/dh-overview-1.jpg",
    "description": "Demogorgon Hood, made to order for small figure worlds.",
    "shortDescription": "A miniature accessory for Baby Size figures.",
    "keyringIncluded": false,
    "includedAccessories": [],
    "variantOption": "Figure Type",
    "variants": [
      {
        "id": "demogorgon-hood-cat",
        "productId": "demogorgon-hood",
        "sku": "KRY-DH-CAT",
        "label": "Cat",
        "price": 24.90,
        "shipping": 12.99,
        "status": "available",
        "checkoutEnabled": false,
        "images": [
          "/products/v2/dh-cat-1.jpg",
          "/products/v2/dh-cat-2.jpg"
        ],
        "imageStatus": "matched",
        "compatibility": "baby-size"
      },
      {
        "id": "demogorgon-hood-dog",
        "productId": "demogorgon-hood",
        "sku": "KRY-DH-DOG",
        "label": "Dog",
        "price": 24.90,
        "shipping": 12.99,
        "status": "available",
        "checkoutEnabled": false,
        "images": [
          "/products/v2/dh-dog-1.jpg",
          "/products/v2/dh-dog-2.jpg"
        ],
        "imageStatus": "matched",
        "compatibility": "baby-size"
      },
      {
        "id": "demogorgon-hood-lamb",
        "productId": "demogorgon-hood",
        "sku": "KRY-DH-LAMB",
        "label": "Lamb",
        "price": 24.90,
        "shipping": 12.99,
        "status": "available",
        "checkoutEnabled": false,
        "images": [
          "/products/v2/dh-lamb-1.jpg",
          "/products/v2/dh-lamb-2.jpg"
        ],
        "imageStatus": "matched",
        "compatibility": "baby-size"
      }
    ],
    "size": "Approximate size: 4–8 cm, depending on the design and variant.",
    "isBestPick": false
  },
  {
    "currency": "USD",
    "shipping": 12.99,
    "status": "available",
    "isNew": false,
    "isLimited": false,
    "madeToOrder": true,
    "packagedWeightGrams": 100,
    "figureIncluded": false,
    "productionTime": "7 Business Days",
    "active": true,
    "compatibility": "baby-size",
    "checkoutEnabled": false,
    "id": "little-elephant-slide",
    "slug": "little-elephant-slide",
    "name": "Little Elephant Slide",
    "category": "Miniature Accessories",
    "categorySlug": "miniature-accessories",
    "price": 33.90,
    "images": [
      "/products/v2/els-overview-1.png"
    ],
    "coverImage": "/products/v2/els-overview-1.png",
    "description": "Little Elephant Slide, made to order for small figure worlds.",
    "shortDescription": "A miniature accessory for Baby Size figures.",
    "keyringIncluded": true,
    "includedAccessories": [
      "One complimentary keyring loop"
    ],
    "variantOption": "Color",
    "variants": [
      {
        "id": "little-elephant-slide-pink",
        "productId": "little-elephant-slide",
        "sku": "KRY-ELS-PINK",
        "label": "Pink",
        "price": 33.90,
        "shipping": 12.99,
        "status": "available",
        "checkoutEnabled": false,
        "images": [
          "/products/v2/els-pink-1.png"
        ],
        "imageStatus": "matched",
        "compatibility": "baby-size"
      },
      {
        "id": "little-elephant-slide-blue",
        "productId": "little-elephant-slide",
        "sku": "KRY-ELS-BLUE",
        "label": "Blue",
        "price": 33.90,
        "shipping": 12.99,
        "status": "available",
        "checkoutEnabled": false,
        "images": [
          "/products/v2/els-blue-1.png",
          "/products/v2/els-blue-2.png"
        ],
        "imageStatus": "matched",
        "compatibility": "baby-size"
      },
      {
        "id": "little-elephant-slide-yellow",
        "productId": "little-elephant-slide",
        "sku": "KRY-ELS-YELLOW",
        "label": "Yellow",
        "price": 33.90,
        "shipping": 12.99,
        "status": "available",
        "checkoutEnabled": false,
        "images": [
          "/products/v2/els-yellow-1.png",
          "/products/v2/els-yellow-2.png",
          "/products/v2/els-yellow-3.png",
          "/products/v2/els-yellow-4.png",
          "/products/v2/els-yellow-5.png",
          "/products/v2/els-yellow-6.png"
        ],
        "imageStatus": "matched",
        "compatibility": "baby-size"
      }
    ],
    "size": "Approximate size: 4–8 cm, depending on the design and variant.",
    "isBestPick": false
  },
  {
    "currency": "USD",
    "shipping": 12.99,
    "status": "available",
    "isNew": false,
    "isLimited": false,
    "madeToOrder": true,
    "packagedWeightGrams": 100,
    "figureIncluded": false,
    "productionTime": "7 Business Days",
    "active": true,
    "compatibility": "baby-size",
    "checkoutEnabled": false,
    "id": "polka-dot-macaron-house",
    "slug": "polka-dot-macaron-house",
    "name": "Polka Dot Macaron House",
    "category": "Miniature Accessories",
    "categorySlug": "miniature-accessories",
    "price": 34.90,
    "images": [
      "/products/v2/pmh-mint-1.jpg",
      "/products/v2/pmh-mint-2.jpg",
      "/products/v2/pmh-mint-3.jpg"
    ],
    "coverImage": "/products/v2/pmh-mint-1.jpg",
    "description": "Polka Dot Macaron House, made to order for small figure worlds.",
    "shortDescription": "A miniature accessory for Baby Size figures.",
    "keyringIncluded": true,
    "includedAccessories": [
      "One complimentary keyring loop"
    ],
    "variantOption": "Color",
    "variants": [
      {
        "id": "polka-dot-macaron-house-pink",
        "productId": "polka-dot-macaron-house",
        "sku": "KRY-PMH-PINK",
        "label": "Pink",
        "price": 34.90,
        "shipping": 12.99,
        "status": "available",
        "checkoutEnabled": false,
        "images": [
          "/products/v2/pmh-pink-1.jpg"
        ],
        "imageStatus": "matched",
        "compatibility": "baby-size"
      },
      {
        "id": "polka-dot-macaron-house-mint",
        "productId": "polka-dot-macaron-house",
        "sku": "KRY-PMH-MINT",
        "label": "Mint Green",
        "price": 34.90,
        "shipping": 12.99,
        "status": "available",
        "checkoutEnabled": false,
        "images": [
          "/products/v2/pmh-mint-1.jpg",
          "/products/v2/pmh-mint-2.jpg",
          "/products/v2/pmh-mint-3.jpg"
        ],
        "imageStatus": "matched",
        "compatibility": "baby-size"
      },
      {
        "id": "polka-dot-macaron-house-blue",
        "productId": "polka-dot-macaron-house",
        "sku": "KRY-PMH-BLUE",
        "label": "Blue",
        "price": 34.90,
        "shipping": 12.99,
        "status": "available",
        "checkoutEnabled": false,
        "images": [
          "/products/v2/pmh-blue-main.png"
        ],
        "imageStatus": "matched",
        "compatibility": "baby-size"
      }
    ],
    "size": "Approximate size: 4–8 cm, depending on the design and variant.",
    "isBestPick": false
  },
  {
    "currency": "USD",
    "shipping": 12.99,
    "status": "available",
    "isNew": false,
    "isLimited": false,
    "madeToOrder": true,
    "packagedWeightGrams": 100,
    "figureIncluded": false,
    "productionTime": "7 Business Days",
    "active": true,
    "compatibility": "baby-and-triplet-baby-size",
    "checkoutEnabled": false,
    "id": "pearlescent-pelicans-foot-shell-charm",
    "slug": "pearlescent-pelicans-foot-shell-charm",
    "name": "Pearlescent Pelican's Foot Shell Charm",
    "category": "Miniature Accessories",
    "categorySlug": "miniature-accessories",
    "price": 28.90,
    "images": [
      "/products/v2/shell-general-1.png",
      "/products/v2/shell-general-2.png",
      "/products/v2/shell-general-3.png",
      "/products/v2/shell-general-4.png",
      "/products/v2/shell-general-5.png",
      "/products/v2/shell-general-6.png",
      "/products/v2/shell-general-7.png",
      "/products/v2/shell-general-8.png"
    ],
    "coverImage": "/products/v2/shell-general-1.png",
    "description": "Pearlescent Pelican's Foot Shell Charm, made to order for small figure worlds.",
    "shortDescription": "A miniature accessory for Baby Size figures.",
    "keyringIncluded": true,
    "includedAccessories": [
      "One complimentary keyring loop"
    ],
    "variantOption": "Size",
    "variants": [
      {
        "id": "pearlescent-pelicans-foot-shell-charm-baby",
        "productId": "pearlescent-pelicans-foot-shell-charm",
        "sku": "KRY-PFS-BABY",
        "label": "Baby Size",
        "price": 34.90,
        "shipping": 12.99,
        "status": "available",
        "checkoutEnabled": false,
        "images": [
          "/products/v2/shell-baby-main.jpg",
          "/products/v2/shell-baby-detail.jpg"
        ],
        "imageStatus": "matched",
        "compatibility": "baby-size"
      },
      {
        "id": "pearlescent-pelicans-foot-shell-charm-triplet",
        "productId": "pearlescent-pelicans-foot-shell-charm",
        "sku": "KRY-PFS-TRIPLET",
        "label": "Triplet Baby Size",
        "price": 28.90,
        "shipping": 12.99,
        "status": "available",
        "checkoutEnabled": false,
        "images": ["/products/v2/shell-triplet-main.png"],
        "imageStatus": "matched",
        "compatibility": "triplet-baby-size"
      }
    ],
    "size": "Approximate size: 4–8 cm, depending on the design and variant.",
    "isBestPick": true
  },
  {
    "currency": "USD",
    "shipping": 12.99,
    "status": "available",
    "isNew": false,
    "isLimited": false,
    "madeToOrder": true,
    "packagedWeightGrams": 100,
    "figureIncluded": false,
    "productionTime": "7 Business Days",
    "active": true,
    "compatibility": "baby-size",
    "checkoutEnabled": false,
    "id": "red-cookie-treehouse",
    "slug": "red-cookie-treehouse",
    "name": "Red Cookie Treehouse",
    "category": "Miniature Accessories",
    "categorySlug": "miniature-accessories",
    "price": 34.90,
    "images": [
      "/products/v2/red-treehouse-2.jpg",
      "/products/v2/red-treehouse-1.jpg",
      "/products/v2/red-treehouse-3.jpg"
    ],
    "coverImage": "/products/v2/red-treehouse-2.jpg",
    "description": "Red Cookie Treehouse, made to order for small figure worlds.",
    "shortDescription": "A miniature accessory for Baby Size figures.",
    "keyringIncluded": true,
    "includedAccessories": [
      "One complimentary keyring loop"
    ],
    "variants": [
      {
        "id": "red-cookie-treehouse-default",
        "productId": "red-cookie-treehouse",
        "sku": "KRY-RCT",
        "label": "Red Cookie Treehouse",
        "price": 34.90,
        "shipping": 12.99,
        "status": "available",
        "checkoutEnabled": false,
        "images": [
          "/products/v2/red-treehouse-2.jpg",
          "/products/v2/red-treehouse-1.jpg",
          "/products/v2/red-treehouse-3.jpg"
        ],
        "imageStatus": "matched",
        "compatibility": "baby-size"
      }
    ],
    "size": "Approximate size: 4–8 cm, depending on the design and variant.",
    "isBestPick": false
  },
  {
    "currency": "USD",
    "shipping": 12.99,
    "status": "available",
    "isNew": false,
    "isLimited": false,
    "madeToOrder": true,
    "packagedWeightGrams": 100,
    "figureIncluded": false,
    "productionTime": "7 Business Days",
    "active": true,
    "compatibility": "baby-size",
    "checkoutEnabled": false,
    "id": "chocolate-cookie-treehouse",
    "slug": "chocolate-cookie-treehouse",
    "name": "Chocolate Cookie Treehouse",
    "category": "Miniature Accessories",
    "categorySlug": "miniature-accessories",
    "price": 34.00,
    "images": [
      "/products/v2/chocolate-treehouse-main.jpg",
      "/products/v2/chocolate-treehouse-2.jpg",
      "/products/v2/chocolate-treehouse-3.jpg",
      "/products/v2/chocolate-treehouse-4.jpg"
    ],
    "coverImage": "/products/v2/chocolate-treehouse-main.jpg",
    "description": "Chocolate Cookie Treehouse, made to order for small figure worlds.",
    "shortDescription": "A miniature accessory for Baby Size figures.",
    "keyringIncluded": true,
    "includedAccessories": [
      "One complimentary keyring loop"
    ],
    "variants": [
      {
        "id": "chocolate-cookie-treehouse-default",
        "productId": "chocolate-cookie-treehouse",
        "sku": "KRY-CCT",
        "label": "Chocolate Cookie Treehouse",
        "price": 34.00,
        "shipping": 12.99,
        "status": "available",
        "checkoutEnabled": false,
        "images": [
          "/products/v2/chocolate-treehouse-main.jpg",
          "/products/v2/chocolate-treehouse-2.jpg",
          "/products/v2/chocolate-treehouse-3.jpg",
          "/products/v2/chocolate-treehouse-4.jpg"
        ],
        "imageStatus": "matched",
        "compatibility": "baby-size"
      }
    ],
    "size": "Approximate size: 4–8 cm, depending on the design and variant.",
    "isBestPick": false
  }
] as Product[]).map((product) => ({ ...product, shipping: product.shipping === null ? null : 8.99, variants: product.variants?.map((variant) => ({ ...variant, shipping: variant.shipping === null ? null : 8.99 })) }));

function isPublicProduct(product: Product) {
  return product.active && product.status !== "hidden";
}

function hasConfiguredShipping(product: Product): product is ProductWithShipping {
  return product.shipping !== null && product.price !== null;
}

export function getProductById(id: string) {
  return products.find((product) => product.id === id);
}

export function getProductBySlug(slug: string) {
  return products.find((product) => product.slug === slug);
}

export function getProductWithShippingById(
  id: string
): ProductWithShipping | undefined {
  const product = getProductById(id);
  return product && hasConfiguredShipping(product) ? product : undefined;
}

export function getProductCategory(categorySlug: string) {
  return productCategories.find((category) => category.slug === categorySlug);
}

export function getActiveProducts() {
  return products.filter(isPublicProduct);
}

export function getProductsByCategory(categorySlug: string) {
  return getActiveProducts().filter(
    (product) => product.categorySlug === categorySlug
  );
}

export function getNewProducts() {
  return getActiveProducts().filter((product) => product.isNew);
}

export function isProductPurchasable(
  product: Product
): product is ProductWithShipping {
  return (
    product.checkoutEnabled === true && product.active && product.status === "available" && hasConfiguredShipping(product)
  );
}

export function isVariantPurchasable(product: Product, variant?: ProductVariant): variant is ProductVariant & { price: number; shipping: number } {
  return Boolean(isProductPurchasable(product) && variant && variant.productId === product.id &&
    product.variants?.some((item) => item.id === variant.id && item.sku === variant.sku) &&
    variant.status === "available" && variant.checkoutEnabled && variant.imageStatus === "matched" && variant.images.length &&
    variant.price !== null && Number.isFinite(variant.price) && variant.price > 0 && variant.shipping !== null);
}
