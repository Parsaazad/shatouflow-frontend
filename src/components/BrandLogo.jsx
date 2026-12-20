export default function BrandLogo({
  size = 36,
  wordmark = false,
  subtitle = "SHATOU FLOW",
  className = "",
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 min-w-0 ${className}`}>
      <span
        className="relative shrink-0 overflow-hidden rounded-[22%] ring-1 ring-white/25 shadow-[0_10px_28px_rgba(50,41,47,0.28)]"
        style={{ width: size, height: size }}
      >
        <img
          src="/brand/shatouflow-logo.png"
          alt=""
          className="w-full h-full object-cover"
          width={size}
          height={size}
        />
      </span>
      {wordmark && (
        <span className="min-w-0 text-right leading-tight">
          <span className="block font-bold tracking-tight">شاتوفلو</span>
          {subtitle && <span className="block text-[11px] opacity-70 font-medium">{subtitle}</span>}
        </span>
      )}
    </span>
  );
}
