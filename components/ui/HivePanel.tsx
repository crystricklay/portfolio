'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef } from 'react';
import type { Hive } from '@/content/types';
import { routes } from '@/lib/routes';
import { useApiary } from '@/state/store';
import { HiveDetail } from './HiveDetail';
import styles from './ui.module.css';

interface HivePanelProps {
  hive: Hive;
  prev: Pick<Hive, 'slug' | 'name'> | null;
  next: Pick<Hive, 'slug' | 'name'> | null;
}

/** The open hive, rendered as the `/hives/[slug]/` page: a side sheet on desktop, a bottom sheet on mobile. */
export function HivePanel({ hive, prev, next }: HivePanelProps) {
  const router = useRouter();
  const ref = useRef<HTMLElement>(null);
  const selectedTier = useApiary((s) => s.tierBySlug[hive.slug] ?? hive.tiers.length - 1);
  const inspectedFrame = useApiary((s) => s.frameFocusSlug === hive.slug ? s.frameBySlug[hive.slug] : null);
  const hasScene = useApiary((s) => s.quality === 'high' || s.quality === 'medium');
  const setTier = useApiary((s) => s.setTier);
  const toggleFrameFocus = useApiary((s) => s.toggleFrameFocus);
  const clearFrameFocus = useApiary((s) => s.clearFrameFocus);
  const dismissIntro = useApiary((s) => s.dismissIntro);
  const reducedMotion = useApiary((s) => s.reducedMotion);
  const headingId = `hive-${hive.slug}-title`;

  // A deep link or an opened hive means the visitor is past the intro.
  useEffect(() => dismissIntro(), [dismissIntro]);
  useEffect(() => () => clearFrameFocus(hive.slug), [clearFrameFocus, hive.slug]);

  const backToHive = useCallback(() => {
    ref.current?.querySelector<HTMLButtonElement>('[data-active] button')?.focus({ preventScroll: true });
    clearFrameFocus(hive.slug);
  }, [clearFrameFocus, hive.slug]);

  // Move focus to the heading when the hive opens or changes, so keyboard and screen-reader users land in
  // the panel; when the panel goes away, hand focus back to this hive's chip in the dock.
  useEffect(() => {
    document.getElementById(headingId)?.focus({ preventScroll: true });
    const slug = hive.slug;
    const panel = ref.current;
    return () => {
      // The closed page may stay mounted but hidden (React Activity) for a moment, so focus can still
      // sit on its heading here. Restore unless the visitor has already moved focus somewhere visible.
      const restore = () => {
        const active = document.activeElement as HTMLElement | null;
        const lost = !active || active === document.body || panel?.contains(active) || !active.checkVisibility();
        if (!lost) return;
        const chip = document.querySelector<HTMLElement>(`[data-hive-chip="${slug}"]`);
        if (chip?.checkVisibility()) chip.focus({ preventScroll: true });
      };
      requestAnimationFrame(restore);
      setTimeout(restore, 120);
    };
  }, [headingId, hive.slug]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // An open dialog (e.g. Contact) owns Escape; keydown reaches us before the dialog's cancel event.
      if (e.key !== 'Escape' || e.defaultPrevented || document.querySelector('dialog[open]')) return;
      if (useApiary.getState().frameFocusSlug === hive.slug) {
        backToHive();
        return;
      }
      router.push(routes.home, { scroll: false });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [router, hive.slug, backToHive]);

  useGSAP(
    () => {
      if (reducedMotion) return;
      // Opacity, not autoAlpha: visibility:hidden would make the heading unfocusable during the entrance.
      gsap.from(ref.current, { opacity: 0, x: 24, duration: 0.5, ease: 'power3.out' });
    },
    { dependencies: [hive.slug], scope: ref },
  );

  return (
    <aside ref={ref} className={`glass-panel ${styles.panel}`} aria-labelledby={headingId}
      data-testid="hive-panel" data-frame-focus={inspectedFrame !== null || undefined}>
      <div className={styles.panelBar}>
        {inspectedFrame !== null && (
          <button type="button" className={`${styles.linkButton} ${styles.backToHive}`} onClick={backToHive}>
            Back to hive
          </button>
        )}
        <Link href={routes.home} scroll={false} className={styles.iconButton} aria-label="Close hive">
          ✕
        </Link>
      </div>
      <div className={styles.panelBody}>
        <HiveDetail
          hive={hive}
          headingLevel={1}
          headingId={headingId}
          selectedTier={selectedTier}
          onSelectTier={(i) => setTier(hive.slug, i)}
          inspectedFrame={inspectedFrame}
          onToggleFrameFocus={hasScene ? (i) => toggleFrameFocus(hive.slug, i) : undefined}
        />
      </div>
      <nav className={styles.panelNav} aria-label="Other hives">
        {prev ? (
          <Link href={routes.hive(prev.slug)} scroll={false} rel="prev">
            ← {prev.name}
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link href={routes.hive(next.slug)} scroll={false} rel="next">
            {next.name} →
          </Link>
        )}
      </nav>
    </aside>
  );
}
