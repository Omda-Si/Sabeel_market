export function Logo() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg width="32" height="32" viewBox="0 0 32 32">
        <rect width="32" height="32" rx="10" fill="#0b6b3a" />
        <path
          d="M9 20.2c3.1-7.2 11-7.2 14 0"
          fill="none"
          stroke="#eef6f2"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <circle cx="16" cy="11.2" r="2.4" fill="#c9a227" />
      </svg>
    </span>
  );
}
