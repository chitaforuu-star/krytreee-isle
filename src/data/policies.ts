import { PRODUCTION_NOTICE, PRODUCTION_NOTICE_TITLE } from "@/data/production";

export type PolicySlug = "shipping" | "returns" | "privacy" | "terms" | "copyright";

export type PolicySection = { heading: string; content?: string };
export type PolicyContent = {
  slug: PolicySlug;
  title: string;
  status: "draft" | "published";
  sections: PolicySection[];
};
export const policies: Record<PolicySlug, PolicyContent> = {
  shipping: {
    slug: "shipping", title: "Shipping", status: "draft",
    sections: [
      { heading: "Made to order", content: `${PRODUCTION_NOTICE_TITLE}. ${PRODUCTION_NOTICE} Production and shipping are separate stages.` },
      { heading: "Shipping charges", content: "The configured shipping charge is USD 12.99 for the first item and USD 4.99 for each additional item, where the destination is enabled. We will confirm destination serviceability and the final shipping charge before payment." },
      { heading: "Destinations and transit", content: `We do not promise delivery to every country or region. Availability and final shipping must be confirmed before an order is agreed. International transit time varies and is additional to the production period; no fixed delivery date is guaranteed.` },
      { heading: "Delivery questions", content: "Contact krytreee@outlook.com with your destination country or region for a manual shipping confirmation." },
    ],
  },
  returns: {
    slug: "returns", title: "Returns & Refunds", status: "draft",
    sections: [
      { heading: "Quality issues", content: "If your item has a quality issue, contact krytreee@outlook.com with your order reference and a description of the problem. We will review the issue and arrange a reasonable return, refund or replacement as appropriate." },
      { heading: "Before you order", content: "Please choose the correct figure type, color or size. Figures in product photos are for display only and are not included. Product pages identify whether a keyring loop is included." },
      { heading: "Cancellation and other returns", content: "Cancellation timing and other return/refund conditions require merchant confirmation and are not established by this draft. Contact us before ordering if you need to discuss a change." },
    ],
  },
  privacy: {
    slug: "privacy", title: "Privacy Policy", status: "draft",
    sections: [
      { heading: "Product inquiries", content: "This display version does not submit or store inquiries on the website. If you choose WhatsApp or email, your message is handled by that service after you review and send it. Include only information needed to reply to your inquiry." },
      { heading: "Orders and delivery", content: "Payment and order-record handling have not been enabled on this display version. Any later order process, retention period, legal business identity and shipping-provider data sharing require merchant/privacy review before an order flow is opened." },
      { heading: "Privacy questions", content: "Contact krytreee@outlook.com with questions about an inquiry or this draft policy." },
    ],
  },
  terms: {
    slug: "terms", title: "Terms of Service", status: "draft",
    sections: [
      { heading: "Products", content: `${PRODUCTION_NOTICE_TITLE}. ${PRODUCTION_NOTICE} Approximate external size is 4–8 cm, depending on the design and variant. Figure compatibility measurements describe the figure that fits the item.` },
      { heading: "What is included", content: "Figures shown in photos are not included. A complimentary keyring loop is included only where the product page says so. Please review the selected figure type, color or size." },
      { heading: "Inquiry and order confirmation", content: "This website is currently for product display and manual inquiries; it does not take automatic payment. Price is shown in USD. Product availability, destination serviceability and final shipping must be confirmed directly before an order is agreed." },
      { heading: "Terms requiring confirmation", content: "The legal seller identity, cancellation terms, taxes/duties handling and remaining transaction terms require merchant review before these Terms become active." },
      { heading: "Order questions", content: "Contact krytreee@outlook.com about an inquiry or a confirmed order." },
    ],
  },
  copyright: {
    slug: "copyright", title: "Copyright & Intellectual Property", status: "published",
    sections: [
      { heading: "Original Designs", content: "Purchasing a physical item does not by itself grant permission to reproduce its design or make commercial use of it. Contact Krytreee to discuss specific permissions." },
      { heading: "Product Photography & Videos", content: "Product photographs and videos are provided to present Krytreee items. A purchase does not by itself grant permission to reuse these materials." },
      { heading: "Intellectual Property Inquiries", content: "For licensing requests or questions about the use of designs and media, contact us through the Contact page." },
    ],
  },
};
