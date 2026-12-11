type SizeGuideProps = { tripletAvailable?: boolean };

/** Figure-height fit reference; these are not external product dimensions. */
export function SizeGuide({ tripletAvailable = false }: SizeGuideProps) {
  return <div className="size-guide">
    <p>Compatibility is based on the figure’s height, not the outside dimensions of this item.</p>
    <dl>
      <div><dt>Baby Size</dt><dd>For standing baby figures approximately 4–5 cm tall.</dd></div>
      {tripletAvailable ? <div><dt>Triplet Baby Size</dt><dd>For baby figures approximately 3–3.5 cm tall.</dd></div> : null}
    </dl>
  </div>;
}
