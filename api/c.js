// Challenge links: /c/gambit?s=1240&n=3&i=TLT
// Link previews (Messages, X, Slack…) read the tags below and show the share card from /api/og;
// people who tap the link are sent straight on to the game.

const GAMES = {
  gambit:   { name: 'Gambit',   page: '/gambit',   tag: 'Throw cards. Combine powers. Survive the fall.' },
  dropface: { name: 'Dropface', page: '/dropface', tag: 'Ten levels, three drops. Call where it lands.' },
  slice:    { name: 'Slice',    page: '/slice',    tag: 'Things fly at you. Cut them in half...perfectly.' },
  trace:    { name: 'Trace',    page: '/trace',    tag: 'Ten shapes. Stay on the line. Build your pile.' },
  spiral:   { name: 'Spiral',   page: '/spiral',   tag: 'Ten throws, one target. Throw the perfect spiral.' },
  frames:   { name: 'Frames',   page: '/frames',   tag: 'One lane, ten pins. Knock them all down.' },
  rings:    { name: 'Rings',    page: '/rings',    tag: 'Ten balls, six rings. Make them count.' },
  snipe:    { name: 'Snipe',    page: '/snipe',    tag: 'Ten pucks, two thumbs. Pick your corner.' },
};
// reactions a challenger can send (see dc-react.js); kept off the preview card so it's a surprise when the friend opens the link
const REACT = { fire: 'Too hot', crown: 'Bow down', mic: 'Mic drop', gg: 'GG', eyes: 'Your move', trophy: 'Beat that', zap: 'Zing!', snail: 'Too slow', lolly: 'Suck it!', luck: 'Good luck', sweat: 'Sweating?', bullseye: 'Bullseye', rocket: 'Catch me' };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function GET(req) {
  const url = new URL(req.url);
  const key = GAMES[url.searchParams.get('game')] ? url.searchParams.get('game') : 'gambit';
  const g = GAMES[key];
  const hasScore = url.searchParams.has('s');
  const s = Math.max(0, Math.min(99999999, parseInt(url.searchParams.get('s') || '', 10) || 0));
  const n = Math.max(0, Math.min(99999, parseInt(url.searchParams.get('n') || '', 10) || 0));
  const ini = (url.searchParams.get('i') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3);
  const r = REACT[url.searchParams.get('r')] ? url.searchParams.get('r') : '';

  const score = s.toLocaleString('en-US');
  const title = hasScore ? (ini ? `${ini} says you can't beat ${score}` : `Can you beat ${score}?`) : `${g.name} on Dailycade`;
  const desc = (hasScore ? `${g.name}${n ? ` · Daily challenge No. ${n}` : ''} on Dailycade. ${g.tag}` : g.tag);
  const q = new URLSearchParams({ game: key });
  if (hasScore) q.set('s', String(s));
  if (n) q.set('n', String(n));
  if (ini) q.set('i', ini);
  q.set('v', '5'); // card design version: bump to refresh cached previews
  const image = `${url.origin}/api/og?${q}`;
  const d = new URLSearchParams({ via: 'challenge' }); // the game shows who challenged you, their score and sticker
  if (r) d.set('r', r);
  if (hasScore) d.set('s', String(s));
  if (n) d.set('n', String(n));
  if (ini) d.set('i', ini);
  const dest = `${url.origin}${g.page}?${d}`;

  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Dailycade">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url.href)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(image)}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0b0b;color:#fff;font:16px system-ui,sans-serif}a{color:#9deba8}</style>
<script>try{sessionStorage.setItem('dc.crton','1')}catch(e){}location.replace(${JSON.stringify(dest)});</script>
</head><body><p><a href="${esc(dest)}">Play ${esc(g.name)} on Dailycade</a></p></body></html>`;

  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' } });
}
