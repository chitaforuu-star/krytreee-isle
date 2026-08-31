export type ProductStatus = "available" | "sold-out" | "hidden";

export type ProductCategory = {
  name: string;
  slug:
    | "miniature-accessories"
    | "doll-clothing"
    | "handmade-collectibles"
    | "isle-editions";
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  shortName?: string;
  category: string;
  categorySlug: ProductCategory["slug"];
  price: number;
  currency: "USD";
  shipping: number | null;
  images: string[];
  coverImage: string | null;
  description: string;
  shortDescription: string;
  materials?: string;
  size?: string;
  status: ProductStatus;
  isNew: boolean;
  isLimited: boolean;
  madeToOrder: boolean;
  active: boolean;
};

export const productCategories: ProductCategory[] = [
  { name: "Miniature Accessories", slug: "miniature-accessories" },
  { name: "Doll Clothing", slug: "doll-clothing" },
  { name: "Handmade Collectibles", slug: "handmade-collectibles" },
  { name: "Isle Editions", slug: "isle-editions" },
];

export const DEFAULT_PRODUCT_ID = "gothic-church-figure-display-carry-case";

export type ProductWithShipping = Product & { shipping: number };

export const products: Product[] = [
  {
    id: DEFAULT_PRODUCT_ID,
    slug: "gothic-church-figure-display-carry-case",
    name: "Gothic Church Figure Display & Carry Case",
    shortName: "Gothic Church Carry Case",
    category: "Isle Editions",
    categorySlug: "isle-editions",
    price: 68,
    currency: "USD",
    shipping: 12.99,
    images: [],
    coverImage: null,
    shortDescription:
      "A sculptural display and carry case made for small figure worlds.",
    description:
      "A compact Gothic Church inspired display and carry case for keeping a favorite small figure close, protected, and ready for its next tiny journey.",
    materials: "Hand-finished display case with miniature details",
    size: "Compact figure display and carry case",
    status: "available",
    isNew: true,
    isLimited: false,
    madeToOrder: false,
    active: true,
  },
  {
    id: "castle-charm",
    slug: "castle-charm",
    name: "Castle Charm",
    category: "Handmade Collectibles",
    categorySlug: "handmade-collectibles",
    price: 68,
    currency: "USD",
    shipping: null,
    images: ["/products/castle-01.jpg", "/products/castle-02.jpg"],
    coverImage: "/products/castle-01.jpg",
    shortDescription:
      "A hand-finished miniature charm created as a tiny world to carry.",
    description:
      "A miniature castle-inspired charm designed for Sylvanian figures. Hand-painted and assembled by hand, created as a tiny world you can carry with you.",
    materials: "3D printed resin, hand-painted finish, metal charm hardware",
    size: "Approx. 7 cm tall",
    status: "available",
    isNew: false,
    isLimited: false,
    madeToOrder: true,
    active: true,
  },
  {
    id: "fish-tank-charm",
    slug: "fish-tank-charm",
    name: "Fish Tank Charm",
    category: "Miniature Accessories",
    categorySlug: "miniature-accessories",
    price: 68,
    currency: "USD",
    shipping: null,
    images: ["/products/fish-tank-01.jpg", "/products/fish-tank-02.jpg"],
    coverImage: "/products/fish-tank-01.jpg",
    shortDescription:
      "A small underwater scene made for Sylvanian friends.",
    description:
      "A tiny fish tank scene made for Sylvanian friends. Each piece is individually handcrafted with miniature details and painted finishes.",
    materials:
      "3D printed resin, hand-painted finish, clear decorative details",
    size: "Approx. 7 cm tall",
    status: "available",
    isNew: false,
    isLimited: false,
    madeToOrder: true,
    active: true,
  },
  {
    id: "demogorgon-hood",
    slug: "demogorgon-hood",
    name: "Demogorgon Hood",
    category: "Doll Clothing",
    categorySlug: "doll-clothing",
    price: 49,
    currency: "USD",
    shipping: null,
    images: [
      "/products/hood-01.jpg",
      "/products/hood-02.jpg",
      "/products/hood-03.jpg",
      "/products/hood-04.jpg",
      "/products/hood-05.jpg",
      "/products/hood-06.jpg",
      "/products/hood-07.jpg",
    ],
    coverImage: "/products/hood-01.jpg",
    shortDescription:
      "A small-batch hood accessory for collectors and figure worlds.",
    description:
      "A Stranger Things inspired hood accessory for Sylvanian figures. Hand-painted and made in small batches for collectors and fans.",
    materials: "3D printed resin, hand-painted finish",
    size: "Approx. 4.2 cm",
    status: "available",
    isNew: false,
    isLimited: false,
    madeToOrder: true,
    active: true,
  },
];

function isPublicProduct(product: Product) {
  return product.active && product.status !== "hidden";
}

function hasConfiguredShipping(product: Product): product is ProductWithShipping {
  return product.shipping !== null;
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
    product.active && product.status === "available" && hasConfiguredShipping(product)
  );
}
