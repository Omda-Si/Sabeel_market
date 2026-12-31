import Link from 'next/link';

const VARIANT = {
  primary: 'btn btn-primary primary-btn',
  secondary: 'btn btn-secondary taupe-btn',
  text: 'btn btn-text ghost-btn',
  danger: 'btn btn-danger danger-btn',
};

export function Button({
  variant = 'primary',
  href,
  className = '',
  type = 'button',
  children,
  ...props
}) {
  const cls = `${VARIANT[variant] || VARIANT.primary} ${className}`.trim();
  if (href) {
    return (
      <Link href={href} className={cls} {...props}>
        {children}
      </Link>
    );
  }
  return (
    <button className={cls} type={type} {...props}>
      {children}
    </button>
  );
}
