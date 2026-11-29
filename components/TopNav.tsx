import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';

import styles from './TopNav.module.scss';

const TABS = [
  { href: '/', label: 'Home' },
  { href: '/running', label: 'Running' },
  { href: '/photography', label: 'Photography' },
  { href: '/blog', label: 'Blog' },
];

// The Blog tab stays active on post pages.
function isActive(pathname: string, href: string) {
  return pathname === href || (href !== '/' && pathname.startsWith(`${href}/`));
}

export function TopNav({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  return (
    <nav className={styles.nav}>
      <div className={styles.tabs}>
        {TABS.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            className={`${styles.tab} ${isActive(router.pathname, tab.href) ? styles.activeTab : ''}`}
          >
            {tab.label}
          </Link>
        ))}
      </div>
      <section className={styles.section}>{children}</section>
      <div className={styles.icons}>
        <Link href="https://github.com/mangoejuice" target="_blank" rel="noreferrer noopener" className={styles.icon}>
          <i className="fi fi-brands-github" />
        </Link>
        <Link href="https://www.linkedin.com/in/manav-goel/" target="_blank" rel="noreferrer noopener" className={styles.icon}>
          <i className="fi fi-brands-linkedin" />
        </Link>
      </div>
    </nav>
  );
}
