// Builds tracker/index.html (the "Battle Circus Build Tracker" Claude artifact) from PROGRESS.json.
// Run: node scripts/build-tracker.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const p = JSON.parse(readFileSync(new URL('../PROGRESS.json', import.meta.url), 'utf8'));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const slug = { 'Not started': 'none', Building: 'building', 'Ready for review': 'review', 'Changes requested': 'changes', Approved: 'approved' };

const approved = p.slices.filter((s) => s.status === 'Approved').length;
const current = p.slices.find((s) => s.id === p.currentSlice);

const card = (s) => {
  const open = s.feedback.filter((f) => f.status === 'open');
  const done = s.checklist.filter((c) => c.done).length;
  return `<article class="act ${s.id === p.currentSlice ? 'now' : ''}" id="act-${s.id}">
  <header><span class="num">${s.id}</span><h3>${esc(s.title)}</h3><span class="st st-${slug[s.status] ?? 'none'}">${esc(s.status)}</span></header>
  <p class="count">${done} of ${s.checklist.length} checks</p>
  <ul class="checks">${s.checklist.map((c) => `<li class="${c.done ? 'ok' : ''}"><span aria-hidden="true">${c.done ? '■' : '□'}</span>${esc(c.item)}</li>`).join('')}</ul>
  ${s.howToTest.length ? `<details><summary>How to test</summary><ol>${s.howToTest.map((t) => `<li>${esc(t)}</li>`).join('')}</ol></details>` : ''}
  ${open.length ? `<div class="fb"><strong>Open feedback</strong><ul>${open.map((f) => `<li>“${esc(f.text)}” <small>${esc(f.date)}</small></li>`).join('')}</ul></div>` : ''}
</article>`;
};

const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Battle Circus Build Tracker</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Press+Start+2P&family=Nunito:wght@400;700;800&display=swap" rel="stylesheet">
<style>
/* VOICE: a circus ringmaster's backstage log, playful but readable.
   IDEA: the program board pinned outside a big top, one card per act.
   PICTURE: a marquee header on tent stripes, with lit bulbs counting approved acts.
   COLOUR and TYPE: tent red, cream, near-black, marquee gold. Press Start 2P for headings, Nunito for text.
   LAYOUT: marquee band, then a grid of act cards; one column on phones. */
:root{color-scheme:light dark;--bg:light-dark(#f4efe1,#141218);--card:light-dark(#fffdf6,#201d26);--ink:light-dark(#1a1a22,#f2eee4);--mut:light-dark(#5b5866,#b5b0c0);--red:#c8202a;--gold:#f6c414;--line:light-dark(#1a1a22,#000)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 Nunito,system-ui,sans-serif;overflow-x:clip}
.px{font-family:'Press Start 2P',monospace}
.tent{background:repeating-linear-gradient(90deg,var(--red) 0 56px,#f4efe1 56px 112px);padding:clamp(20px,4vw,48px) max(5vw,16px) 0}
.marquee{max-width:1100px;margin:0 auto;background:#1a1a22;color:#f4efe1;border:4px solid #000;border-bottom:0;padding:24px clamp(16px,3vw,36px) 20px;position:relative}
.marquee h1{font-family:'Press Start 2P',monospace;font-size:clamp(18px,3.4vw,32px);line-height:1.3;color:var(--gold);margin:0 0 14px;text-wrap:balance}
.marquee p{margin:0;max-width:62ch;color:#e6e0d0}
.bulbs{display:flex;gap:10px;flex-wrap:wrap;margin:20px 0 6px}
.bulb{width:30px;height:30px;border-radius:50%;background:#3a3640;border:3px solid #000;display:grid;place-items:center;font:9px 'Press Start 2P',monospace;color:#8a8494}
.bulb.on{background:radial-gradient(circle at 35% 30%,#fff6c2,var(--gold) 55%,#c99800);color:#1a1a22;box-shadow:0 0 14px #f6c41499}
.score{font-family:'Press Start 2P',monospace;font-size:13px;color:var(--gold);margin-top:8px}
.now-strip{max-width:1100px;margin:0 auto;background:var(--gold);color:#1a1a22;border:4px solid #000;padding:12px clamp(16px,3vw,36px);display:flex;gap:8px 20px;flex-wrap:wrap;align-items:center;font-weight:800}
.now-strip a{color:#1a1a22}
main{max-width:1100px;margin:0 auto;padding:28px max(2vw,0px) 48px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:18px;padding:0 max(3vw,16px)}
.act{background:var(--card);border:3px solid var(--line);box-shadow:5px 5px 0 var(--line);padding:14px 16px}
.act.now{outline:4px solid var(--gold);outline-offset:3px}
.act header{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.num{font:12px 'Press Start 2P',monospace;background:#1a1a22;color:var(--gold);padding:6px 7px}
.act h3{font-size:17px;margin:0;flex:1}
.st{font-size:13px;font-weight:800;padding:2px 8px;border:2px solid #000;color:#1a1a22;white-space:nowrap}
.st-none{background:#dcd6c8}.st-building{background:#a9c6ff}.st-review{background:var(--gold)}.st-changes{background:#ffb39c}.st-approved{background:#9fe2b0}
.count{margin:8px 0 2px;font-size:14px;color:var(--mut)}
.checks{list-style:none;padding:0;margin:6px 0 0;font-size:15px}
.checks li{display:flex;gap:8px;margin:5px 0}.checks li.ok{color:light-dark(#1d7036,#7fd897)}
details{margin-top:10px;font-size:15px}summary{cursor:pointer;font-weight:800;min-height:32px}
.fb{margin-top:10px;background:light-dark(#fff1cc,#3a3220);padding:8px 10px;font-size:15px}.fb ul{margin:4px 0 0;padding-left:18px}
footer{text-align:center;color:var(--mut);font-size:14px;padding:0 16px 32px}
@media(max-width:600px){.tent{padding:0}.marquee,.now-strip{border-left:0;border-right:0}}
</style></head><body>
<div class="tent"><section class="marquee">
<h1>Tyranitar's Battle Circus — Build Tracker</h1>
<p>The Ringmaster's Log, backstage edition. Ten acts make the show, and each one goes on only after John approves it.</p>
<div class="bulbs" aria-hidden="true">${p.slices.map((s) => `<span class="bulb ${s.status === 'Approved' ? 'on' : ''}">${s.id}</span>`).join('')}</div>
<div class="score">${approved} / ${p.slices.length} acts approved</div>
</section></div>
<div class="now-strip"><span>Now building: Act ${current.id}, ${esc(current.title)} (${esc(current.status)})</span>${p.previewUrl ? `<span>Preview: <a href="${esc(p.previewUrl)}">${esc(p.previewUrl)}</a></span>` : '<span>No preview link yet</span>'}</div>
<main><div class="grid">${p.slices.map(card).join('\n')}</div></main>
<footer>Updated ${esc(p.updated)}. Built from PROGRESS.json in the repo.</footer>
</body></html>
`;

mkdirSync(new URL('../tracker/', import.meta.url), { recursive: true });
writeFileSync(new URL('../tracker/index.html', import.meta.url), html);
console.log('Wrote tracker/index.html');
