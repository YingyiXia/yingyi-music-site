import Link from 'next/link';
import { readWorksFresh } from '@/lib/store';
import { WorkList } from '@/components/studio/WorkList';
import { InboxPanel } from '@/components/studio/InboxPanel';
import { LogicVersions } from '@/components/studio/LogicVersions';

export const dynamic = 'force-dynamic';

export default async function StudioHome() {
  const works = await readWorksFresh();
  const list = works.map(({ id, slug, title, kind, visibility, genre, bpm, key, durationSec, cover, coverImageUrl }) => ({ id, slug, title, kind, visibility, genre, bpm, key, durationSec, cover, coverImageUrl }));
  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
        <h2>works <span style={{ color: 'var(--muted)', fontSize: 18 }}>{works.length}</span></h2>
        <Link className="btn" href="/studio/new">upload new</Link>
      </div>
      <LogicVersions tracks={works.map(({id,title,audioUrl})=>({id,title,audioUrl}))}/>
      <InboxPanel />
      <WorkList key={list.map(item=>item.id).join(',')} initial={list} />
    </>
  );
}
