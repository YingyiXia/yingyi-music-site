import { TLink as Link } from '@/components/TLink';
import { getShelfWorks } from '@/lib/works';
import { assetUrl } from '@/lib/asset';
import { CONTACT_EMAIL, INSTAGRAM_URL } from '@/lib/site';

export const metadata = { title: 'About — Yingyi' };

export default async function About() {
  const works = await getShelfWorks();
  const genres = [...new Set(works.map((w) => w.genre))].join(', ');
  return (
    <section className="about">
      <div className="photo"><img src={assetUrl('/panda.jpg')} alt="Yingyi in a panda mask" /></div>
      <div className="txt">
        <p>Writing and producing between New York, Paris and Shanghai. Studying Interactive Media and Business at NYU. Open to collaboration.</p>
        <dl className="facts">
          <dt>role</dt><dd>songwriter &amp; producer</dd>
          <dt>on the shelf</dt><dd>{works.length} works</dd>
          <dt>genres</dt><dd>{genres}</dd>
        </dl>
        <div className="contact">
          <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">instagram ↗</a>
          <a href={CONTACT_EMAIL ? `mailto:${CONTACT_EMAIL}` : '#'}>email ↗</a>
        </div>
        <Link className="back big" href="/">← back to works</Link>
      </div>
    </section>
  );
}
