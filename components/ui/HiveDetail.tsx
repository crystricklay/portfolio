import type { Hive } from '@/content/types';
import { BUILD_MONTH, HIVE_TYPE_LABEL, getSkill } from '@/lib/content';
import { formatDuration, formatPeriod, monthsBetween } from '@/lib/dates';
import { hiveEnd, hiveMonths, hiveStart, monogramFor } from '@/lib/hiveMetrics';
import { LogoMark } from './LogoMark';
import styles from './ui.module.css';

interface HiveDetailProps {
  hive: Hive;
  /** Heading level for the hive name (2 in the list, 1 on a hive page). */
  headingLevel?: 1 | 2;
  headingId?: string;
  /** Interactive mode: only the selected tier's frames are shown and tiers are buttons. */
  selectedTier?: number;
  onSelectTier?: (index: number) => void;
  hoveredFrame?: number | null;
  onHoverFrame?: (index: number | null) => void;
}

export function HiveDetail({ hive, headingLevel = 2, headingId, selectedTier, onSelectTier, hoveredFrame, onHoverFrame }: HiveDetailProps) {
  const Heading = headingLevel === 1 ? 'h1' : 'h2';
  const interactive = onSelectTier !== undefined && selectedTier !== undefined;
  const months = hiveMonths(hive, BUILD_MONTH);
  const visibleTiers = interactive ? [hive.tiers[selectedTier]] : hive.tiers;

  return (
    <article className={styles.detail}>
      <header className={styles.detailHeader}>
        <span className={styles.monogram} aria-hidden="true">
          {hive.logo ? <LogoMark src={hive.logo} /> : monogramFor(hive)}
        </span>
        <div>
          <p className={styles.eyebrow}>
            <span className={styles.typeBadge} data-type={hive.type}>
              {HIVE_TYPE_LABEL[hive.type]}
            </span>
            {hive.location && <span>{hive.location}</span>}
          </p>
          <Heading id={headingId} className={styles.detailTitle} tabIndex={-1}>
            {hive.name}
          </Heading>
          <p className={styles.period}>
            {formatPeriod(hiveStart(hive), hiveEnd(hive))} · {formatDuration(months)}
          </p>
        </div>
      </header>

      {hive.context && <p className={styles.context}>{hive.context}</p>}
      <p className={styles.summary}>{hive.summary}</p>

      {interactive && hive.tiers.length > 1 && (
        <div className={styles.tierTabs} role="group" aria-label="Roles">
          {hive.tiers.map((tier, i) => (
            <button key={tier.title} type="button" aria-pressed={i === selectedTier} onClick={() => onSelectTier(i)}>
              {tier.title}
            </button>
          ))}
        </div>
      )}

      {visibleTiers.map((tier) => (
        <section key={tier.title} className={styles.tier}>
          <h3 className={styles.tierTitle}>
            {tier.title}
            <span>
              {formatPeriod(tier.start, tier.end)} · {formatDuration(monthsBetween(tier.start, tier.end, BUILD_MONTH))}
            </span>
          </h3>
          <ol className={styles.frames}>
            {tier.frames.map((frame, i) => (
              <li
                key={frame}
                data-active={interactive && hoveredFrame === i ? '' : undefined}
                onMouseEnter={onHoverFrame ? () => onHoverFrame(i) : undefined}
                onMouseLeave={onHoverFrame ? () => onHoverFrame(null) : undefined}
              >
                {frame}
              </li>
            ))}
          </ol>
        </section>
      ))}

      <ul className={styles.tags} aria-label="Skills">
        {hive.skills.map((id) => {
          const skill = getSkill(id);
          return (
            <li key={id}>
              {skill?.icon && <LogoMark src={skill.icon} className={styles.tagIcon} />}
              {skill?.name ?? id}
            </li>
          );
        })}
      </ul>

      {hive.links && hive.links.length > 0 && (
        <ul className={styles.links}>
          {hive.links.map((l) => (
            <li key={l.href}>
              <a href={l.href} target="_blank" rel="noreferrer">
                {l.label} ↗
              </a>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
