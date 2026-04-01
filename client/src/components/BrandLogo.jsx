import logoImage from "../images/logo.png";

export default function BrandLogo({ className = "", compact = false }) {
  const size = compact ? 42 : 48;

  return (
    <div
      className={`inline-flex items-center justify-center overflow-hidden rounded-2xl bg-white shadow-[0_10px_28px_rgba(108,138,228,0.16)] ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <img
        src={logoImage}
        alt=""
        className="h-full w-full object-cover"
        draggable="false"
      />
    </div>
  );
}
