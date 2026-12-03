import { getShelfWorks } from '@/lib/works';
import { PlayerProvider } from '@/components/PlayerProvider';
import { StartScreen } from '@/components/StartScreen';
import { Header } from '@/components/Header';
import { Main, Transition } from '@/components/Main';
import { BottomPlayer } from '@/components/BottomPlayer';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const works = await getShelfWorks();
  return (
    <PlayerProvider works={works}>
      <StartScreen />
      <Transition>
        <div className="app">
          <Header />
          <Main>{children}</Main>
          <BottomPlayer />
        </div>
      </Transition>
    </PlayerProvider>
  );
}
