import { SiteFooter } from "@/components/site-footer";
import type { PolicyContent } from "@/data/policies";

export function PolicyPage({ policy }: { policy: PolicyContent }) {
  const isDraft = policy.status === "draft";
  return <main className="policy-page">
    <article className="policy-article">
      <p className="eyebrow">KRYTREEE ISLE</p>
      <h1>{policy.title}</h1>
      {isDraft ? <div className="policy-draft-notice" role="note">Working draft — this page is not an active store policy. Content requires confirmation before publication.</div> : null}
      {policy.sections.map((section) => <section key={section.heading} className="policy-section">
        <h2>{section.heading}</h2>
        {section.content ? <p>{section.content}</p> : isDraft ? <p className="policy-pending">Content pending confirmation.</p> : null}
      </section>)}
    </article>
    <SiteFooter />
  </main>;
}
