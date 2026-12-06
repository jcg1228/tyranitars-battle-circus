import Host from './components/Host';
import Layout from './components/Layout';
import { PixelButton } from './components/ui';
import { matchPath, usePathname } from './lib/router';
import DevPool from './pages/DevPool';
import Health from './pages/Health';
import Home from './pages/Home';
import Players from './pages/Players';
import Room from './pages/Room';
import Rules from './pages/Rules';
import SummitLog from './pages/SummitLog';
import TrainerEditor from './pages/TrainerEditor';
import TyranitarLines from './pages/TyranitarLines';

type Params = Record<string, string>;

const ROUTES: [string, (p: Params) => React.JSX.Element][] = [
  ['/', () => <Home />],
  ['/rules', () => <Rules />],
  ['/players', () => <Players />],
  ['/players/new', () => <TrainerEditor />],
  ['/players/:id/edit', (p) => <TrainerEditor id={p.id} />],
  ['/room/:code', (p) => <Room code={p.code.toUpperCase()} />],
  ['/room/:code/rules', (p) => <Room code={p.code.toUpperCase()} rulesOnly />],
  ['/health', () => <Health />],
  ['/summit-log', () => <SummitLog />],
  ['/ringmaster-log', () => <SummitLog />], // old address, kept so saved links still work
  ['/tyranitar-lines', () => <TyranitarLines />],
  ['/dev/pool', () => <DevPool />],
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
  for (const [pattern, render] of ROUTES) {
    const params = matchPath(pattern, path);
    // key: a fresh page (and a fresh Tyranitar line) on every navigation.
    if (params) return <Layout><div key={path} className="route">{render(params)}</div></Layout>;
  }
  return <Layout><NotFound key={path} /></Layout>;
}
