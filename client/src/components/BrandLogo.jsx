export default function BrandLogo({ className = "", compact = false }) {
  const size = compact ? 42 : 48;

  return (
    <div
      className={`inline-flex items-center justify-center rounded-2xl bg-white shadow-[0_10px_28px_rgba(108,138,228,0.16)] ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg width={compact ? 26 : 30} height={compact ? 26 : 30} viewBox="0 0 30 30" fill="none">
        <circle cx="15" cy="15" r="13" fill="#EEF2FF" />
        <path
          d="M7 18.5C9.4 14.2 13.2 12 18.4 12C20.6 12 22.7 12.4 24 13.2C22.2 9.1 18.5 6.2 14 6.2C8.1 6.2 3.4 11 3.4 16.8C3.4 22.6 8.1 27.4 14 27.4C18.7 27.4 22.7 24.3 24 20C22.1 21.1 20 21.7 17.7 21.7C13.7 21.7 10.1 20.6 7 18.5Z"
          fill="#6C8AE4"
        />
        <path
          d="M12.1 11.5C13.9 10.5 15.9 10 18.3 10C19.8 10 21.2 10.2 22.6 10.8"
          stroke="#5876D6"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="20.7" cy="9.2" r="2.3" fill="#FFD6A5" />
      </svg>
    </div>
  );
}
