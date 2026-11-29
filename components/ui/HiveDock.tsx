'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { hives } from '@/lib/content';
import { monogramFor } from '@/lib/hiveMetrics';
import { hiveSlugFromPath, routes } from '@/lib/routes';
import { useApiary } from '@/state/store';
import styles from './ui.module.css';

/**
 * Visible, focusable index of all hives in chronological order. It is the keyboard and screen-reader
 * path into the 3D scene: focus and hover are mirrored onto the hives.
 */
export function HiveDock() {
  const selected = hiveSlugFromPath(usePathname());
  const setFocused = useApiary((s) => s.setFocused);
  const setHovered = useApiary((s) => s.setHovered);
  const hovered = useApiary((s) => s.hoveredSlug);

  return (
    <nav className={`glass-panel ${styles.dock}`} aria-label="Hives">
      <ol>
        {hives.map((h) => (
          <li key={h.slug}>
            <Link
              href={routes.hive(h.slug)}
              scroll={false}
              aria-current={selected === h.slug ? 'page' : undefined}
              data-hovered={hovered === h.slug || undefined}
              onFocus={() => setFocused(h.slug)}
              onBlur={() => setFocused(null)}
              onMouseEnter={() => setHovered(h.slug)}
              onMouseLeave={() => {
                if (useApiary.getState().hoveredSlug === h.slug) setHovered(null);
              }}
              data-hive-chip={h.slug}
            >
              <span className={styles.dockMono} aria-hidden="true">
                {monogramFor(h)}
              </span>
              <span className={styles.dockName}>{h.name}</span>
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
