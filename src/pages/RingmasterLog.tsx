import progress from '../../PROGRESS.json';

type Feedback = { text: string; status: 'open' | 'fixed'; date: string };
type Slice = {
  id: number;
  title: string;
  status: string;
  checklist: { item: string; done: boolean }[];
  howToTest: string[];
  feedback: Feedback[];
};

const STATUS_CLASS: Record<string, string> = {
  'Not started': 's-none',
  Building: 's-building',
  'Ready for review': 's-review',
  'Changes requested': 's-changes',
  Approved: 's-approved',
};

export default function RingmasterLog() {
  const slices = progress.slices as Slice[];
  const approved = slices.filter((s) => s.status === 'Approved').length;
  return (
    <main className="page">
      <h1 className="pixel">The Ringmaster's Log</h1>
      <div className="textbox">
        <img
          className="host-sprite"
          src="https://play.pokemonshowdown.com/sprites/gen5/tyranitar.png"
          alt="Tyranitar, the ringmaster"
          width={96}
          height={96}
        />
        <p>
          Ladies and gentlemen! The big top is going up, one act at a time.{' '}
          <strong>{approved} of {slices.length}</strong> acts approved.
        </p>
      </div>

      <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={slices.length} aria-valuenow={approved}>
        <div className="progress-fill" style={{ width: `${(approved / slices.length) * 100}%` }} />
      </div>

      {progress.previewUrl && (
        <p>
          Current preview: <a href={progress.previewUrl}>{progress.previewUrl}</a>
        </p>
      )}
      <p className="muted">Last updated {progress.updated}</p>

      <ol className="slices">
        {slices.map((s) => {
          const open = s.feedback.filter((f) => f.status === 'open');
          return (
            <li key={s.id} className="slice">
              <div className="slice-head">
                <span className="pixel slice-num">{s.id}</span>
                <span className="slice-title">{s.title}</span>
                <span className={`badge ${STATUS_CLASS[s.status] ?? ''}`}>{s.status}</span>
              </div>
              <ul className="checklist">
                {s.checklist.map((c) => (
                  <li key={c.item} className={c.done ? 'done' : ''}>
                    <span aria-hidden>{c.done ? '☑' : '☐'}</span> {c.item}
                  </li>
                ))}
              </ul>
              {s.howToTest.length > 0 && (
                <details>
                  <summary>How to test</summary>
                  <ol>{s.howToTest.map((t) => <li key={t}>{t}</li>)}</ol>
                </details>
              )}
              {open.length > 0 && (
                <div className="feedback">
                  <strong>Open feedback</strong>
                  <ul>{open.map((f) => <li key={f.text}>“{f.text}” <span className="muted">({f.date})</span></li>)}</ul>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </main>
  );
}
