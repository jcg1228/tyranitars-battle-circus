import Host from './components/Host';
import Layout from './components/Layout';
import { PixelButton } from './components/ui';
import { matchPath, usePathname } from './lib/router';
import DevPool from './pages/DevPool';
import Health from './pages/Health';
import Home from './pages/Home';
import SummitLog from './pages/SummitLog';
import TyranitarLines from './pages/TyranitarLines';
import Rules from './pages/Rules';

const ROUTES: [string, () => React.JSX.Element][] = [
  ['/', Home],
  ['/rules', () => <Rules />],
  ['/health', Health],
  ['/summit-log', SummitLog],
  ['/ringmaster-log', SummitLog], // old address, kept so saved links still work
  ['/tyranitar-lines', TyranitarLines],
  ['/dev/pool', DevPool],
];

function NotFound() {
  return (
    <main className="page">
      <Host moment="lost" size="small" />
      <PixelButton to="/" variant="primary">Back to the summit</PixelButton>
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
