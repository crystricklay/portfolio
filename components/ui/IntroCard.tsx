'use client';

import { useEffect } from 'react';
import { withBase } from '@/lib/config';
import { profile } from '@/lib/content';
import { useApiary } from '@/state/store';
import styles from './ui.module.css';

/** Keep in sync with INTRO_SEEN_SCRIPT in app/layout.tsx. */
const SEEN_KEY = 'apiary:intro-seen';

function readSeen(): boolean {
  try {
    return window.sessionStorage.getItem(SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

function writeSeen() {
  try {
    window.sessionStorage.setItem(SEEN_KEY, '1');
  } catch {
    // Storage can be unavailable (private mode); the intro simply shows again next time.
  }
}

/** Entry overlay on `/` — the beekeeper's introduction. Server-rendered so the name and bio are in the HTML. */
export function IntroCard() {
  const dismissed = useApiary((s) => s.introDismissed);
  const dismiss = useApiary((s) => s.dismissIntro);
  useEffect(() => {
    if (readSeen()) dismiss();
  }, [dismiss]);

  useEffect(() => {
    if (dismissed) writeSeen();
  }, [dismissed]);

  if (dismissed) return null;

  return (
    <section className={`glass-panel ${styles.intro}`} aria-labelledby="intro-title" data-intro>
      <div className={styles.introHead}>
        {profile.photo && (
          // eslint-disable-next-line @next/next/no-img-element -- static export, image is pre-sized and tiny
          <img className={styles.avatar} src={withBase(profile.photo)} alt={profile.name} width={88} height={88} />
        )}
        <div>
          <p className={styles.eyebrow}>Welcome to the apiary</p>
          <h1 id="intro-title" className={styles.introName}>
            {profile.name}
          </h1>
        </div>
      </div>
      <p className={styles.introRole}>
        {profile.role} · {profile.location}
      </p>
      <p className={styles.introBio}>{profile.bio}</p>
      <p className={styles.muted}>Every hive is a place I worked or studied. Flowers around them are the skills they feed on.</p>
      <button type="button" className={`${styles.button} ${styles.primary}`} onClick={dismiss} autoFocus>
        Enter the apiary
      </button>
    </section>
  );
}
