'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { withBase } from '@/lib/config';
import { profile } from '@/lib/content';
import { monogramFor } from '@/lib/hiveMetrics';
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
        <span className={styles.brandMark} aria-hidden="true">
          {profile.photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- reuse the local portrait from the list
            <img src={withBase(profile.photo)} alt="" width={36} height={36} />
          ) : monogramFor(profile)}
        </span>
        <span className={styles.brandText}>
          <strong className={styles.brandName}>{profile.name}</strong>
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
