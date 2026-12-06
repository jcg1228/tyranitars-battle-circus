import { Link, matchPath, usePathname } from './lib/router';
import DevPool from './pages/DevPool';
import Health from './pages/Health';
import RingmasterLog from './pages/RingmasterLog';

function Home() {
  return (
    <main className="page">
      <h1 className="pixel">Tyranitar's Battle Circus</h1>
      <div className="textbox">
        <p>The big top is still going up! Come back soon, challengers.</p>
      </div>
      <nav className="links">
        <Link to="/ringmaster-log">The Ringmaster's Log</Link>
        <Link to="/dev/pool">Pool lab (dev)</Link>
        <Link to="/health">Health check</Link>
      </nav>
    </main>
  );
}

const ROUTES: [string, () => React.JSX.Element][] = [
  ['/', Home],
  ['/health', Health],
  ['/ringmaster-log', RingmasterLog],
  ['/dev/pool', DevPool],
];

export default function App() {
  const path = usePathname();
  const match = ROUTES.find(([pattern]) => matchPath(pattern, path));
  if (!match) {
    return (
      <main className="page">
        <h1 className="pixel">Lost in the crowd?</h1>
        <p>That page isn't part of the show. <Link to="/">Back to the big top</Link></p>
      </main>
    );
  }
  const Page = match[1];
  return <Page />;
}
