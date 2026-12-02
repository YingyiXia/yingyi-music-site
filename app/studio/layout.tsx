import type { Metadata } from 'next';
import { StudioBar } from '@/components/studio/StudioBar';

export const metadata: Metadata = { title: 'Studio — Yingyi', robots: { index: false, follow: false } };

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="studio">
      <StudioBar />
      <div className="body pad">{children}</div>
    </div>
  );
}
