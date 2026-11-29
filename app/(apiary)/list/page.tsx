import type { Metadata } from 'next';
import { ListView } from '@/components/ui/ListView';
import styles from '@/components/ui/ui.module.css';

export const metadata: Metadata = {
  title: 'Experience & skills',
  description: 'All hives of the apiary as a plain list: experience, education, skills and contact.',
};

export default function ListPage() {
  return (
    <div className={styles.listPage}>
      <h1 className="visually-hidden">Experience &amp; skills</h1>
      <ListView />
    </div>
  );
}
