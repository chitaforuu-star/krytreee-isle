import { SiteHeader } from "@/components/site-header";

export default function StoreLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <><SiteHeader />{children}</>;
}
