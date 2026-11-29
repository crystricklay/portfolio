'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { profile } from '@/lib/content';
import { isListPath, routes } from '@/lib/routes';
import { useApiary } from '@/state/store';
import styles from './ui.module.css';

export function Header() {
  const pathname = usePathname();
  const inList = isListPath(pathname);
  const setContactOpen = useApiary((s) => s.setContactOpen);

  return (
    <header className={styles.header}>
      <Link href={routes.home} className={`glass-panel ${styles.brand}`}>
        <span className={styles.brandMark} aria-hidden="true" />
        <span>
          <strong>{profile.name}</strong>
          <span className={styles.brandRole}>{profile.role}</span>
        </span>
      </Link>
      <nav className={`glass-panel ${styles.headerNav}`} aria-label="Site">
        <div className={styles.segmented} role="group" aria-label="View">
          <Link href={routes.home} aria-current={!inList ? 'page' : undefined}>
            3D
          </Link>
          <Link href={routes.list} aria-current={inList ? 'page' : undefined}>
            List
          </Link>
        </div>
        <button type="button" className={styles.button} onClick={() => setContactOpen(true)}>
          Contact
        </button>
      </nav>
    </header>
  );
}
