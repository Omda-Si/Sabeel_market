export function Logo({ compact = false }) {
  return (
    <svg
      width={compact ? 42 : 52}
      height={compact ? 42 : 52}
      viewBox="0 0 64 64"
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="16" fill="#1B6B57" />
      <path d="M20 26h24l-2.2 22.5A4 4 0 0 1 37.8 52H26.2a4 4 0 0 1-4-3.5L20 26Z" fill="#F6F1E8" />
      <path d="M26 26c0-5 2.8-9 6-9s6 4 6 9" fill="none" stroke="#F6F1E8" strokeWidth="2.4" />
      <path
        d="M32 33.5c-3.4 0-5.2 2.2-5.2 4.4 0 2.8 2.4 4.2 5.2 6.1 2.8-1.9 5.2-3.3 5.2-6.1 0-2.2-1.8-4.4-5.2-4.4Z"
        fill="#1B6B57"
      />
    </svg>
  );
}
