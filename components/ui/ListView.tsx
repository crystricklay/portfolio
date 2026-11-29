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

const CATEGORY_LABEL: Record<SkillCategory, string> = {
  platform: 'Platforms',
  framework: 'Frameworks',
  language: 'Languages',
  tool: 'Tools',
  practice: 'Practices',
};

/** Plain, complete 2D version of the site: reduced-motion / no-WebGL fallback, SEO and quick scanning. */
export function ListView({ notice }: { notice?: React.ReactNode }) {
  const newestFirst = [...hives].reverse();
  const categories = Object.keys(CATEGORY_LABEL) as SkillCategory[];
  return (
    <div className={styles.list}>
      {notice}
      <section className={styles.listIntro} aria-labelledby="list-about">
        <div className={styles.introHead}>
          {profile.photo && (
            // eslint-disable-next-line @next/next/no-img-element -- static export, image is pre-sized and tiny
            <img className={styles.avatar} src={withBase(profile.photo)} alt={profile.name} width={88} height={88} />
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
                Open the {hive.name} hive
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="list-skills">
        <h2 id="list-skills" className={styles.listHeading}>
          Skills
        </h2>
        <div className={styles.skillGroups}>
          {categories.map((c) => (
            <div key={c}>
              <h3>{CATEGORY_LABEL[c]}</h3>
              <ul className={styles.tags}>
                {skills
                  .filter((s) => s.category === c)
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

      <section className={styles.twoCol}>
        <div aria-labelledby="list-languages">
          <h2 id="list-languages" className={styles.listHeading}>
            Languages
          </h2>
          <ul className={styles.plain}>
            {profile.languages.map((l) => (
              <li key={l.name}>
                {l.name} — {l.level}
              </li>
            ))}
          </ul>
        </div>
        <div aria-labelledby="list-certs">
          <h2 id="list-certs" className={styles.listHeading}>
            Certifications
          </h2>
          <ul className={styles.plain}>
            {profile.certifications.map((c) => (
              <li key={c.name}>
                {c.name} — {c.issuer}, {formatYearMonth(c.date)}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
