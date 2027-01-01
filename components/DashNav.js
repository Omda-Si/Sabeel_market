'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function DashNav({ links }) {
  const pathname = usePathname();
  return (
    <nav className="dash-nav" aria-label="Dashboard">
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          aria-current={pathname === link.href ? 'page' : undefined}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
