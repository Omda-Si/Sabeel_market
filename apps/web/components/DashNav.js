'use client';

import Link from 'next/link';

export function DashNav({ links }) {
  return (
    <div className="dash-nav">
      {links.map((link) => (
        <Link key={link.href} href={link.href}>
          {link.label}
        </Link>
      ))}
    </div>
  );
}
