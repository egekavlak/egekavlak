// Draws the static cards and link buttons used in README.md. No dependencies.
import { mkdirSync, writeFileSync } from "node:fs";

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";
const THEMES = {
  dark: { card: "#151b23", text: "#f0f3f6", muted: "#9ba3ad", accent: "#8fabff", line: "#2a313b" },
  light: { card: "#f4f6f9", text: "#1f2328", muted: "#57606a", accent: "#3b62d9", line: "#d5dae1" },
};
const out = new URL("../assets/cards/", import.meta.url);
mkdirSync(out, { recursive: true });
const esc = (s) => s.replace(/&/g, "&amp;");
const save = (name, draw) => {
  for (const [theme, t] of Object.entries(THEMES)) writeFileSync(new URL(`${name}-${theme}.svg`, out), draw(t) + "\n");
};
const svg = (w, h, label, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h + 6}" viewBox="0 0 ${w} ${h + 6}" role="img" aria-label="${esc(label)}">${body}</svg>`;
const text = (x, y, size, weight, fill, s, extra = "") => `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${fill}" ${extra}>${esc(s)}</text>`;
const arrow = (x, y, c) => `<path d="M${x} ${y + 9}L${x + 9} ${y}M${x + 2} ${y}H${x + 9}V${y + 7}" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;

function card(name, { w, h, over, title, lines, foot, link }) {
  save(name, (t) => svg(w, h, [over, title, lines.join(" "), foot].filter(Boolean).join(". "),
    `<rect width="${w}" height="${h}" rx="16" fill="${t.card}"/>` +
    (over ? text(22, 36, 13, 600, t.accent, over) : "") +
    text(22, over ? 66 : 42, 21, 600, t.text, title, 'letter-spacing="-.3"') +
    lines.map((l, i) => text(22, (over ? 94 : 72) + i * 22, 15, 400, t.muted, l)).join("") +
    (foot ? text(22, h - 22, 13, 600, t.accent, foot) : "") +
    (link ? arrow(w - 32, 27, t.muted) : "")));
}

const now = { w: 272, h: 160 };
card("now-eventas", { ...now, over: "Live", title: "eventAS", lines: ["On iOS, Android and the web.", "React Native, TypeScript", "and Firebase."], link: true });
card("now-kapici", { ...now, over: "In development", title: "Kapıcı", lines: ["A detective game set in an old", "Istanbul apartment building,", "made with Unity."] });
card("now-graduation", { ...now, over: "Graduation project", title: "Encrypted chat, broken", lines: ["Intercepting AES messages", "with a weak key. Next up:", "detecting the attack."] });

const project = { w: 410, h: 150, link: true };
card("nlp", { ...project, title: "Spoiler detector", lines: ["Finds spoilers and predicts ratings in", "IMDB reviews. Two-person project."], foot: "PyTorch, Word2Vec, GloVe" });
card("fault", { ...project, title: "Machine fault diagnosis", lines: ["Reads vibration signals to find faults in", "rotating machines. Team project."], foot: "Python, 1D-CNN, XGBoost" });
card("tezgah", { ...project, title: "Tezgâh", lines: ["Tracks stock and sales for small shops,", "and suggests what to reorder."], foot: "Python, Tkinter, pandas" });
card("portfolio", { ...project, title: "Portfolio", lines: ["The code behind my site, with a blog,", "an admin panel and browser tools."], foot: "PHP, SQLite, JavaScript" });

for (const [name, label, w, main] of [["eventas", "eventastr.com", 142, true], ["appstore", "App Store", 106], ["play", "Google Play", 120], ["site", "My site", 90], ["linkedin", "LinkedIn", 98]]) {
  save(`link-${name}`, (t) => svg(w, 40, label,
    `<rect x=".75" y=".75" width="${w - 1.5}" height="38.5" rx="19.25" fill="${main ? t.text : "none"}" stroke="${main ? t.text : t.line}" stroke-width="1.5"/>` +
    text(w / 2, 25.5, 15, 600, main ? t.card : t.text, label, 'text-anchor="middle"')));
}
