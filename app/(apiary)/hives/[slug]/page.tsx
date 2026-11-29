import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { HivePanel } from '@/components/ui/HivePanel';
import { getHive, hives, neighbours } from '@/lib/content';

export const dynamicParams = false;

export function generateStaticParams() {
  return hives.map((h) => ({ slug: h.slug }));
}

export async function generateMetadata({ params }: PageProps<'/hives/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const hive = getHive(slug);
  if (!hive) return {};
  return { title: hive.name, description: hive.summary };
}

export default async function HivePage({ params }: PageProps<'/hives/[slug]'>) {
  const { slug } = await params;
  const hive = getHive(slug);
  if (!hive) notFound();
  const { prev, next } = neighbours(slug);
  const pick = (h: typeof prev) => (h ? { slug: h.slug, name: h.name } : null);
  return <HivePanel hive={hive} prev={pick(prev)} next={pick(next)} />;
}
