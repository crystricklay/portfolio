import type { Hive } from '@/content/types';
import { BUILD_MONTH, HIVE_TYPE_LABEL, getSkill } from '@/lib/content';
import { formatDuration, formatPeriod, monthsBetween } from '@/lib/dates';
import { hiveEnd, hiveMonths, hiveStart, isCurrentWorkplace, monogramFor } from '@/lib/hiveMetrics';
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
  inspectedFrame?: number | null;
  onToggleFrameFocus?: (index: number) => void;
}

export function HiveDetail({ hive, headingLevel = 2, headingId, selectedTier, onSelectTier, inspectedFrame, onToggleFrameFocus }: HiveDetailProps) {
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
            {isCurrentWorkplace(hive, BUILD_MONTH) ? (
              <span className={styles.workplaceBadge}>Current workplace</span>
            ) : (
              <span className={styles.typeBadge} data-type={hive.type}>{HIVE_TYPE_LABEL[hive.type]}</span>
            )}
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
            <button key={tier.title} type="button" aria-pressed={i === selectedTier} onClick={() => {
              if (i !== selectedTier) onSelectTier(i);
            }}>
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
          {onToggleFrameFocus && <p className={styles.frameHint}>Select a highlight to look closer at its frame.</p>}
          <ol className={styles.frames}>
            {tier.frames.map((frame, i) => (
              <li
                key={frame}
                data-interactive={onToggleFrameFocus ? '' : undefined}
                data-active={onToggleFrameFocus && inspectedFrame === i ? '' : undefined}
              >
                {onToggleFrameFocus ? (
                  <button type="button" aria-pressed={inspectedFrame === i} onClick={() => onToggleFrameFocus(i)}>
                    {frame}
                  </button>
                ) : frame}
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
