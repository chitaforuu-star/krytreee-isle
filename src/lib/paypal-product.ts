import { DEFAULT_PRODUCT_ID, getProductById } from "@/data/products";

// Keeps the original single-product export available without duplicating data.
export const PAYPAL_PRODUCT = getProductById(DEFAULT_PRODUCT_ID)!;
