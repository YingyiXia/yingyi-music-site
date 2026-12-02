import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { Home } from '@/components/Home';
import { getPublicWorkSlugs, getWorkBySlug } from '@/lib/works';

export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getPublicWorkSlugs()).map((slug) => ({ slug }));
}

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const w = await getWorkBySlug((await params).slug);
  return { title: w ? `${w.title.toLowerCase()} — Yingyi` : 'Yingyi' };
}

export default async function Page({ params }: P) {
  const w = await getWorkBySlug((await params).slug);
  if (!w) notFound();
  return <Home initialWork={w} />;
}
