import { contactLinks } from "@/data/contact";

type ContactLinksProps = {
  className?: string;
  linkClassName?: string;
};

export function ContactLinks({
  className = "flex flex-wrap gap-3 text-sm font-semibold",
  linkClassName = "rounded-[8px] border border-stone-200 bg-[#faf9f4] px-5 py-3 text-stone-900",
}: ContactLinksProps) {
  return (
    <div className={className}>
      {contactLinks.map((link) => (
        <a
          key={link.id}
          href={link.href}
          target={link.newTab ? "_blank" : undefined}
          rel={link.newTab ? "noopener noreferrer" : undefined}
          className={linkClassName}
        >
          {link.label}
        </a>
      ))}
    </div>
  );
}
