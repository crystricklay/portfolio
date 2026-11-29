import type { CSSProperties } from 'react';
import { withBase } from '@/lib/config';
import styles from './ui.module.css';

/**
 * Monochrome SVG rendered through a CSS mask, so it takes the surrounding text colour
 * (the SVGs in /public use currentColor, which <img> cannot inherit).
 */
export function LogoMark({ src, className, label }: { src: string; className?: string; label?: string }) {
  const url = `url("${withBase(src)}")`;
  return (
    <span
      className={`${styles.logoMark} ${className ?? ''}`}
      style={{ maskImage: url, WebkitMaskImage: url } as CSSProperties}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}
