import { notFound } from 'next/navigation';
import { readWorksFresh } from '@/lib/store';
import { WorkForm } from '@/components/studio/WorkForm';

export const dynamic = 'force-dynamic';

export default async function EditWork({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const works = await readWorksFresh();
  const w = works.find((x) => x.id === id);
  if (!w) notFound();
  return (
    <>
      <h2>{w.title.toLowerCase()}</h2>
      <WorkForm initial={w} tracks={works.map(({id,title})=>({id,title}))} />
    </>
  );
}
