import { withBase } from '@/lib/config';
import { profile } from '@/lib/content';
import styles from './ui.module.css';

export function ContactLinks() {
  return (
    <ul className={styles.contactLinks}>
      <li>
        <a href={`mailto:${profile.email}`}>{profile.email}</a>
      </li>
      {profile.socials.map((s) =>
        s.href ? (
          <li key={s.label}>
            <a href={s.href} target="_blank" rel="noreferrer">
              {s.label} ↗
            </a>
          </li>
        ) : null,
      )}
      {profile.cvPath && (
        <li>
          <a href={withBase(profile.cvPath)} download>
            Download CV (PDF)
          </a>
        </li>
      )}
    </ul>
  );
}
