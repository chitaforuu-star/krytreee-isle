export type Product = {
  id: string;
  name: string;
  slug: string;
  category: string;
  priceFrom: number;
  currency: "USD";
  status: string;
  size: string;
  material: string;
  description: string;
  shippingNote: string;
  imageLabel: string;
  images: string[];
  paypalLink?: string;
  stripeLink?: string;
};

export const products: Product[] = [
  {
    id: "castle-charm",
    name: "Castle Charm",
    slug: "castle-charm",
    category: "Carrying Charm",
    priceFrom: 68,
    currency: "USD",
    status: "made-to-order",
    size: "Approx. 7 cm tall",
    material: "3D printed resin, hand-painted finish, metal charm hardware",
    description:
      "A miniature castle-inspired charm designed for Sylvanian figures. Hand-painted and assembled by hand, created as a tiny world you can carry with you.",
    shippingNote: "Shipping fee will be confirmed after order request.",
    imageLabel: "Castle",
    images: ["/products/castle-01.jpg", "/products/castle-02.jpg"],
  },
  {
    id: "fish-tank-charm",
    name: "Fish Tank Charm",
    slug: "fish-tank-charm",
    category: "Carrying Charm",
    priceFrom: 68,
    currency: "USD",
    status: "made-to-order",
    size: "Approx. 7 cm tall",
    material:
      "3D printed resin, hand-painted finish, clear decorative details",
    description:
      "A tiny fish tank scene made for Sylvanian friends. Each piece is individually handcrafted with miniature details and painted finishes.",
    shippingNote: "Shipping fee will be confirmed after order request.",
    imageLabel: "Fish Tank",
    images: ["/products/fish-tank-01.jpg", "/products/fish-tank-02.jpg"],
  },
  {
    id: "demogorgon-hood",
    name: "Demogorgon Hood",
    slug: "demogorgon-hood",
    category: "Fan-made Accessory",
    priceFrom: 49,
    currency: "USD",
    status: "made-to-order",
    size: "Approx. 4.2 cm",
    material: "3D printed resin, hand-painted finish",
    description:
      "A Stranger Things inspired hood accessory for Sylvanian figures. Hand-painted and made in small batches for collectors and fans.",
    shippingNote: "Shipping fee will be confirmed after order request.",
    imageLabel: "Demogorgon Hood",
    images: [
      "/products/hood-01.jpg",
      "/products/hood-02.jpg",
      "/products/hood-03.jpg",
      "/products/hood-04.jpg",
      "/products/hood-05.jpg",
      "/products/hood-06.jpg",
      "/products/hood-07.jpg",
    ],
  },
];

export function getProductBySlug(slug: string) {
  return products.find((product) => product.slug === slug);
}
