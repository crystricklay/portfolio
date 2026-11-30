'use client';

import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { detectQuality, parseShotMode } from '@/lib/quality';
import { hiveSlugFromPath, isListPath } from '@/lib/routes';
import { useApiary } from '@/state/store';
import { ContactDialog } from './ui/ContactDialog';
import { Header } from './ui/Header';
import { HiveDock } from './ui/HiveDock';
import { ListView } from './ui/ListView';
import styles from './ui/ui.module.css';

// three.js and the scene graph load only in the browser, after the HTML overlays are interactive.
const ApiaryCanvas = dynamic(() => import('./scene/ApiaryCanvas'), {
  ssr: false,
  loading: () => <SceneLoader />,
});

function SceneLoader() {
  return (
    <div className={styles.loader} role="status">
      <span className={styles.loaderHex} aria-hidden="true" />
      <span className="visually-hidden">Loading the apiary…</span>
    </div>
  );
}

/**
 * Persistent shell for every apiary route. It lives in the route-group layout, so the WebGL canvas
 * survives navigation between `/`, `/hives/[slug]/` and `/list/`; the page content renders as an overlay.
 */
export function Experience({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const inList = isListPath(pathname);
  const quality = useApiary((s) => s.quality);
  const setQuality = useApiary((s) => s.setQuality);
  const setReducedMotion = useApiary((s) => s.setReducedMotion);
  const resetView = useApiary((s) => s.resetView);
  const introDismissed = useApiary((s) => s.introDismissed);
  const sceneReady = useApiary((s) => s.sceneReady);
  const shotReady = useApiary((s) => s.shotReady);
  const setShot = useApiary((s) => s.setShot);
  const hiveOpen = hiveSlugFromPath(pathname) !== null;

  useEffect(() => {
    const decision = detectQuality(window);
    setQuality(decision.quality, decision.pinned);
    setShot(parseShotMode(window.location.search));
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [setQuality, setReducedMotion, setShot]);

  const use3d = quality === 'high' || quality === 'medium';

  return (
    <div className={styles.shell} data-view={inList ? 'list' : '3d'} data-hive-open={hiveOpen || undefined}
      data-scene-ready={sceneReady || undefined}
      data-shot-ready={shotReady || undefined} data-quality={quality ?? 'pending'}>
      {use3d && (!inList || sceneReady) && (
        <div className={styles.stage} aria-hidden={inList || undefined} inert={inList || undefined}>
          <ApiaryCanvas paused={inList} />
        </div>
      )}
      {quality === 'low' && !inList && (
        <div className={styles.fallback}>
          <ListView
            notice={
              <p className={`glass-panel ${styles.notice}`} role="note">
                Showing the list view because this device can’t run the 3D apiary smoothly.{' '}
                <button type="button" className={styles.linkButton} onClick={() => setQuality('medium', true)}>
                  Try 3D anyway
                </button>
              </p>
            }
          />
        </div>
      )}
      <Header />
      <main className={styles.overlay}>{children}</main>
      {use3d && !inList && (introDismissed || pathname !== '/') && (
        <>
          <HiveDock />
          {!hiveOpen && (
            <button type="button" className={`glass-panel ${styles.resetView}`} onClick={resetView} aria-label="Reset view">
              <span aria-hidden="true">⟲</span>
            </button>
          )}
        </>
      )}
      <ContactDialog />
    </div>
  );
}
