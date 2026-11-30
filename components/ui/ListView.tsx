import Link from 'next/link';
import type { SkillCategory } from '@/content/types';
import { hives, profile, skills } from '@/lib/content';
import { withBase } from '@/lib/config';
import { formatYearMonth } from '@/lib/dates';
import { routes } from '@/lib/routes';
import { HiveDetail } from './HiveDetail';
import { ContactLinks } from './ContactLinks';
import { LogoMark } from './LogoMark';
import styles from './ui.module.css';

const SKILL_GROUPS: { title: string; categories: SkillCategory[] }[] = [
  { title: 'Platforms', categories: ['platform'] },
  { title: 'Practices', categories: ['practice'] },
  { title: 'Programming languages & frameworks', categories: ['language', 'framework'] },
  { title: 'Tools', categories: ['tool'] },
];

/** Plain, complete 2D version of the site: reduced-motion / no-WebGL fallback, SEO and quick scanning. */
export function ListView({ notice }: { notice?: React.ReactNode }) {
  const newestFirst = [...hives].reverse();
  return (
    <div className={styles.list}>
      {notice}
      <section className={styles.listIntro} aria-labelledby="list-about">
        <div className={styles.introHead}>
          {profile.photo && (
            // eslint-disable-next-line @next/next/no-img-element -- static export, image is pre-sized and tiny
            <img className={styles.avatar} src={withBase(profile.photo)} alt="" width={88} height={88} />
          )}
          <h2 id="list-about" className={styles.listName}>
            {profile.name}
          </h2>
        </div>
        <p className={styles.listRole}>
          {profile.role} · {profile.location}
        </p>
        <p className={styles.listBio}>{profile.bio}</p>
        <ContactLinks />
      </section>

      <section aria-labelledby="list-timeline">
        <h2 id="list-timeline" className={styles.listHeading}>
          Experience &amp; education
        </h2>
        <ol className={styles.timeline}>
          {newestFirst.map((hive) => (
            <li key={hive.slug} className="glass-panel">
              <HiveDetail hive={hive} headingLevel={2} />
              <Link className={styles.permalink} href={routes.hive(hive.slug)}>
                View hive in 3D<span className="visually-hidden"> for {hive.name}</span>
                <span aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section className={styles.resumeCard} aria-labelledby="list-skills">
        <h2 id="list-skills" className={styles.resumeTitle}>
          Skills
        </h2>
        <div className={styles.skillGroups}>
          {SKILL_GROUPS.map(({ title, categories }) => (
            <div className={styles.skillGroup} key={title}>
              <h3>{title}</h3>
              <ul className={styles.tags}>
                {skills
                  .filter((s) => categories.includes(s.category))
                  .map((s) => (
                    <li key={s.id}>
                      {s.icon && <LogoMark src={s.icon} className={styles.tagIcon} />}
                      {s.name}
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <div className={styles.credentials}>
        <section className={styles.resumeCard} aria-labelledby="list-languages">
          <h2 id="list-languages" className={styles.resumeTitle}>
            Languages
          </h2>
          <dl className={styles.languageList}>
            {profile.languages.map((l) => (
              <div key={l.name}>
                <dt>{l.name}</dt>
                <dd>{l.level}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className={styles.resumeCard} aria-labelledby="list-certs">
          <h2 id="list-certs" className={styles.resumeTitle}>
            Certifications
          </h2>
          <ul className={styles.certList}>
            {profile.certifications.map((c) => (
              <li key={c.name}>
                <strong>{c.name}</strong>
                <span>{c.issuer} · <time dateTime={c.date}>{formatYearMonth(c.date)}</time></span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
