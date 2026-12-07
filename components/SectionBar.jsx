// Animated frosted glass bar that labels each section.
// Colour only ever appears as a rotating light rim inside the glass.
export default function SectionBar({ label, meta }) {
  return (
    <div className="section-bar-wrap">
      <div className="section-bar">
        <span className="sb-dot" />
        <span className="sb-label">{label}</span>
        {meta && (
          <>
            <span className="sb-sep" />
            <span className="sb-meta">{meta}</span>
          </>
        )}
      </div>
    </div>
  );
}
