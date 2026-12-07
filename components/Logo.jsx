// The CeylonTraders brand lockup. The artwork carries its own dark background,
// so it sits inside a rounded tile — no stray white box, no squashed aspect.
export default function Logo({ size = 'md', className = '' }) {
  return (
    <span className={`brand-logo is-${size}${className ? ` ${className}` : ''}`}>
      <img src="/brand/logo.webp" alt="CeylonTraders" width="1154" height="500" />
    </span>
  );
}
