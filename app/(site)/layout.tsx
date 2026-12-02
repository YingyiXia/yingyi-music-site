import { getShelfWorks } from '@/lib/works';
import { PlayerProvider } from '@/components/PlayerProvider';
import { StartScreen } from '@/components/StartScreen';
import { Header } from '@/components/Header';
import { Main } from '@/components/Main';
import { BottomPlayer } from '@/components/BottomPlayer';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const works = await getShelfWorks();
  return (
    <PlayerProvider works={works}>
      <StartScreen />
      <div className="app">
        <Header />
        <Main>{children}</Main>
        <BottomPlayer />
      </div>
    </PlayerProvider>
  );
}
