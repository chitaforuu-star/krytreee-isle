// Payments stay display-only unless a separately approved deployment explicitly opts out.
// The safe default is intentional: missing, malformed, or empty configuration never opens checkout.
export function isDisplayOnlyRelease(value = process.env.DISPLAY_ONLY_RELEASE) {
  return value !== "false";
}

export const DISPLAY_ONLY_RELEASE = isDisplayOnlyRelease();
