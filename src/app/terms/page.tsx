import type { Metadata } from "next";
import { PolicyPage } from "@/components/policy-page";
import { policies } from "@/data/policies";

export const metadata: Metadata = {
  title: policies["terms"].title,
  robots: policies["terms"].status === "draft" ? { index: false, follow: false } : undefined,
};

export default function Page() {
  return <PolicyPage policy={policies["terms"]} />;
}
