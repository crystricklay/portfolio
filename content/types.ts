/** Month precision date string: 'YYYY-MM'. */
export type YearMonth = `${number}-${number}`;

export type HiveType = 'company' | 'university' | 'project';

export interface Tier {
  /** Role, degree or sub-project. */
  title: string;
  start: YearMonth;
  /** Omitted = ongoing. */
  end?: YearMonth;
  /** One highlight per comb frame. */
  frames: string[];
}

export interface HiveLink {
  label: string;
  href: string;
}

export interface Hive {
  /** URL-safe and unique. */
  slug: string;
  type: HiveType;
  name: string;
  /** One-line context about the organisation itself. */
  context?: string;
  location?: string;
  /** 1–3 characters engraved on the hive. Defaults to the initials of `name`. */
  monogram?: string;
  /** Short name for the 3D nameplate when `name` is too long. */
  shortName?: string;
  /** Monochrome SVG logo under /public (e.g. '/logos/veni.svg'), shown as a relief on the cap. */
  logo?: string;
  summary: string;
  /** At least one, chronological by start. */
  tiers: Tier[];
  /** Skill ids. */
  skills: string[];
  links?: HiveLink[];
  /** Optional axial hex-grid override. */
  position?: { q: number; r: number };
  /** Content still awaiting the owner's review. Shown as a subtle marker in development only. */
  draft?: boolean;
}

export type SkillCategory = 'language' | 'framework' | 'platform' | 'tool' | 'practice';

export interface Skill {
  id: string;
  name: string;
  category: SkillCategory;
  /** Monochrome SVG under /public (e.g. '/icons/git.svg'). */
  icon?: string;
}

export interface SocialLink {
  label: 'LinkedIn' | 'GitHub' | 'Upwork';
  /** `null` while the URL is not known yet; such links are not rendered. */
  href: string | null;
}

export interface Profile {
  name: string;
  role: string;
  location: string;
  /** Square portrait under /public, metadata stripped. */
  photo?: string;
  bio: string;
  email: string;
  socials: SocialLink[];
  /** Path below the base path. `null` until the public CV is uploaded. */
  cvPath: string | null;
  languages: { name: string; level: string }[];
  certifications: { name: string; issuer: string; date: YearMonth }[];
}
