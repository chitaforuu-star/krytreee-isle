import type { Metadata } from "next";
import { PolicyPage } from "@/components/policy-page";
import { policies } from "@/data/policies";

export const metadata: Metadata = {
  title: policies["copyright"].title,
  robots: policies["copyright"].status === "draft" ? { index: false, follow: false } : undefined,
};

export default function Page() {
  return <PolicyPage policy={policies["copyright"]} />;
}
