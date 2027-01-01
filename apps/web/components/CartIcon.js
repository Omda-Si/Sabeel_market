export function CartIcon({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M3.2 4.2h2.1l1.15 2.1"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.7 6.5h13.1l-1.35 7.15a1.7 1.7 0 0 1-1.67 1.4H9.15a1.7 1.7 0 0 1-1.67-1.38L6.15 6.5Z"
        fill="rgba(200, 230, 74, 0.38)"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M9.1 10.1h8.3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle
        cx="9.4"
        cy="18.6"
        r="1.35"
        fill="var(--lime)"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <circle
        cx="16.5"
        cy="18.6"
        r="1.35"
        fill="var(--lime)"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  );
}
