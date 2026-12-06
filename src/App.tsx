import Host from './components/Host';
import Layout from './components/Layout';
import { Link, matchPath, usePathname } from './lib/router';
import DevPool from './pages/DevPool';
import Health from './pages/Health';
import Home from './pages/Home';
import RingmasterLog from './pages/RingmasterLog';
import Rules from './pages/Rules';

const ROUTES: [string, () => React.JSX.Element][] = [
  ['/', Home],
  ['/rules', () => <Rules />],
  ['/health', Health],
  ['/ringmaster-log', RingmasterLog],
  ['/dev/pool', DevPool],
];

function NotFound() {
  return (
    <main className="page">
      <Host moment="lost" size="small" />
      <p><Link to="/">Back to the big top</Link></p>
    </main>
  );
}

export default function App() {
  const path = usePathname();
  const match = ROUTES.find(([pattern]) => matchPath(pattern, path));
  const Page = match ? match[1] : NotFound;
  // key: a fresh page (and a fresh Tyranitar line) on every navigation.
  return <Layout><Page key={path} /></Layout>;
}
