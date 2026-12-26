// Draws the numbers, languages and snake graphics from public GitHub data. No dependencies.
import { mkdirSync, writeFileSync } from "node:fs";

const USER = "egekavlak";
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";
const THEMES = {
  dark: { card: "#151b23", text: "#f0f3f6", muted: "#9198a1", empty: "#1b212a", accent: "#8fabff", snake: "#f0f3f6", levels: ["#2b3a66", "#42599c", "#5f7bcc", "#7b9cff"] },
  light: { card: "#f4f6f9", text: "#1f2328", muted: "#59636e", empty: "#ebeef2", accent: "#3b62d9", snake: "#1f2328", levels: ["#c3d0f7", "#93aaf0", "#6483e3", "#3b62d9"] },
};

const headers = { "User-Agent": "profile-readme" };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
const api = async (path) => {
  const res = await fetch(`https://api.github.com${path}`, { headers });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
};

// Public contribution calendar
const page = await fetch(`https://github.com/users/${USER}/contributions`, { headers: { "User-Agent": "profile-readme" } });
if (!page.ok) throw new Error(`contributions: ${page.status}`);
const html = await page.text();
const cells = [...html.matchAll(/<td[^>]*data-date="([\d-]+)" id="contribution-day-component-(\d+)-(\d+)" data-level="(\d)"/g)]
  .map(([, date, y, x, level]) => ({ date, x: +x, y: +y, level: +level }));
const total = html.match(/([\d,]+)\s+contributions?\s+in the last year/)?.[1];
if (cells.length < 300 || !total) throw new Error("Could not read the contribution calendar");

const days = [...cells].sort((a, b) => a.date.localeCompare(b.date));
const activeDays = days.filter((d) => d.level).length;

// Languages in own public repositories
const repos = (await api(`/users/${USER}/repos?per_page=100`)).filter((r) => !r.fork && r.name !== USER);
const bytes = {};
for (const r of repos) for (const [k, v] of Object.entries(await api(`/repos/${USER}/${r.name}/languages`))) bytes[k] = (bytes[k] ?? 0) + v;
const sum = Object.values(bytes).reduce((a, b) => a + b, 0);
const langs = Object.entries(bytes).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, v]) => ({ name, share: v / sum }));
const rest = 1 - langs.reduce((a, l) => a + l.share, 0);
if (rest > 0.005) langs.push({ name: "Other", share: rest });

function numbers(t) {
  const nums = [[total, "contributions"], [activeDays, "active days"], [repos.length, "projects"]];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="410" height="156" viewBox="0 0 410 156" role="img" aria-label="Last year: ${nums.map((n) => n.join(" ")).join(", ")}">
<style>.n{font:600 38px ${FONT};fill:${t.text};letter-spacing:-1px}.k{font:15px ${FONT};fill:${t.muted}}.h{font:600 13px ${FONT};fill:${t.accent}}</style>
<rect width="410" height="150" rx="16" fill="${t.card}"/><text class="h" x="22" y="36">Public activity, last year</text>
${nums.map(([n, k], i) => `<text class="n" x="${22 + i * 138}" y="98">${n}</text><text class="k" x="${22 + i * 138}" y="124">${k}</text>`).join("")}
</svg>\n`;
}

function languages(t) {
  const opacity = [1, 0.78, 0.6, 0.45, 0.32, 0.2];
  let x = 22;
  const bar = langs.map((l, i) => {
    const w = l.share * 366;
    const s = `<rect x="${x.toFixed(1)}" y="52" width="${Math.max(w - 3, 1).toFixed(1)}" height="8" rx="2" fill="${t.accent}" opacity="${opacity[i]}"/>`;
    x += w;
    return s;
  }).join("");
  const legend = langs.map((l, i) => `<g transform="translate(${22 + (i % 3) * 126} ${93 + Math.floor(i / 3) * 28})"><circle cx="5" cy="-5" r="5" fill="${t.accent}" opacity="${opacity[i]}"/><text x="16" class="k">${l.name.replace("Jupyter Notebook", "Jupyter")} ${Math.round(l.share * 100)}%</text></g>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="410" height="156" viewBox="0 0 410 156" role="img" aria-label="Languages: ${langs.map((l) => `${l.name} ${Math.round(l.share * 100)}%`).join(", ")}">
<style>.k{font:14px ${FONT};fill:${t.muted}}.h{font:600 13px ${FONT};fill:${t.accent}}</style>
<rect width="410" height="150" rx="16" fill="${t.card}"/><text class="h" x="22" y="36">Languages</text>${bar}${legend}
</svg>\n`;
}

// Snake route: always walk to the nearest uneaten day, never turning back on itself
const SIZE = 11, GAP = 5, STEP = SIZE + GAP, LEN = 5;
const grid = new Map(cells.map((c) => [`${c.x},${c.y}`, c]));
const left = new Set(cells.filter((c) => c.level).map((c) => `${c.x},${c.y}`));
const eaten = new Map();
const route = [{ x: 0, y: -1 }];
let dir = { x: 1, y: 0 };
const move = (d) => {
  const h = route.at(-1), n = { x: h.x + d.x, y: h.y + d.y }, k = `${n.x},${n.y}`;
  route.push(n);
  dir = d;
  if (left.delete(k)) eaten.set(k, route.length - 1);
};
const go = (tx, ty) => {
  for (;;) {
    const h = route.at(-1), dx = Math.sign(tx - h.x), dy = Math.sign(ty - h.y);
    if (!dx && !dy) return;
    const options = [dx && { x: dx, y: 0 }, dy && { x: 0, y: dy }].filter(Boolean);
    const ok = options.find((o) => o.x !== -dir.x || o.y !== -dir.y);
    move(ok ?? (dir.x ? { x: 0, y: h.y < 6 ? 1 : -1 } : { x: h.x < 52 ? 1 : -1, y: 0 }));
  }
};
while (left.size) {
  const h = route.at(-1);
  const [x, y] = [...left].map((k) => k.split(",").map(Number)).sort((a, b) => Math.abs(a[0] - h.x) + Math.abs(a[1] - h.y) - Math.abs(b[0] - h.x) - Math.abs(b[1] - h.y))[0];
  go(x, y);
}
go(route.at(-1).x, 7);
go(0, 7);
go(-1, 7);
go(-1, -1);
go(0, -1);

function snake(t) {
  const n = route.length - 1, dur = n * 0.09, pct = (i) => ((i / n) * 100).toFixed(2);
  const corners = route.map((p, i) => [p, i]).filter(([p, i]) => {
    const a = route[i - 1], b = route[i + 1];
    return !a || !b || b.x - p.x !== p.x - a.x || b.y - p.y !== p.y - a.y;
  });
  const path = corners.map(([p, i]) => `${pct(i)}%{transform:translate(${p.x * STEP}px,${p.y * STEP}px)}`).join("");
  let css = "";
  const squares = cells.map((c) => {
    const at = eaten.get(`${c.x},${c.y}`);
    const pos = `x="${c.x * STEP}" y="${c.y * STEP}" width="${SIZE}" height="${SIZE}" rx="2.5"`;
    if (!at) return `<rect ${pos} fill="${t.empty}"/>`;
    const id = `c${c.x}_${c.y}`, col = t.levels[c.level - 1];
    css += `@keyframes ${id}{0%,${pct(at)}%{fill:${col}}${pct(at + 0.5)}%,97%{fill:${t.empty}}100%{fill:${col}}}#${id}{animation:${id} ${dur.toFixed(1)}s linear infinite}`;
    return `<rect id="${id}" ${pos} fill="${col}"/>`;
  }).join("");
  const body = Array.from({ length: LEN }, (_, i) => {
    const inset = i * 0.5;
    return `<rect class="s" style="animation-delay:${(i * 0.09 - dur).toFixed(2)}s" x="${inset}" y="${inset}" width="${SIZE - inset * 2}" height="${SIZE - inset * 2}" rx="${i ? 3 : 4}" fill="${t.snake}" opacity="${1 - i * 0.12}"/>`;
  }).reverse().join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-17 -17 ${53 * STEP + 29} ${7 * STEP + 29}" role="img" aria-label="Snake eating ${total} contributions from the last year">
<style>@keyframes s{${path}}.s{animation:s ${dur.toFixed(1)}s linear infinite}${css}@media (prefers-reduced-motion:reduce){*{animation:none!important}.s{display:none}}</style>
${squares}${body}
</svg>\n`;
}

const dir_ = new URL("../assets/", import.meta.url);
mkdirSync(dir_, { recursive: true });
for (const [name, t] of Object.entries(THEMES)) {
  writeFileSync(new URL(`numbers-${name}.svg`, dir_), numbers(t));
  writeFileSync(new URL(`languages-${name}.svg`, dir_), languages(t));
  writeFileSync(new URL(`snake-${name}.svg`, dir_), snake(t));
}
console.log(`${total} contributions, ${activeDays} active days, ${repos.length} repos, ${route.length} snake steps`);
