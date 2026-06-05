const whatsappMessage =
  "Hi, I'm interested in Krytreee^isle handmade Sylvanian accessories.";
const emailSubject = "Krytreee^isle Order Inquiry";

export const siteConfig = {
  instagram: "https://www.instagram.com/krytreee/",
  tiktok: "https://www.tiktok.com/@krytreee",
  email: "kkrytreee@outlook.com",
  whatsapp: "https://wa.me/8613016000927",
} as const;

export const contact = {
  instagramUrl: siteConfig.instagram,
  whatsappNumber: siteConfig.whatsapp.replace("https://wa.me/", ""),
  whatsappMessage,
  whatsappUrl: `${siteConfig.whatsapp}?text=${encodeURIComponent(whatsappMessage)}`,
  emailAddress: siteConfig.email,
  emailSubject,
  emailUrl: `mailto:${siteConfig.email}?subject=${encodeURIComponent(emailSubject)}`,
} as const;

export const contactLinks = [
  {
    id: "instagram",
    label: "Instagram",
    href: contact.instagramUrl,
    newTab: true,
  },
  {
    id: "tiktok",
    label: "TikTok",
    href: siteConfig.tiktok,
    newTab: true,
  },
  {
    id: "whatsapp",
    label: "WhatsApp",
    href: contact.whatsappUrl,
    newTab: true,
  },
  {
    id: "email",
    label: "Email",
    href: contact.emailUrl,
    newTab: false,
  },
] as const;
