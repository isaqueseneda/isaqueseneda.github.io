// ShieldFont, opened: the dashed lines of the film, YOU READ on the white sheet and AI READS on the dark card. Drawn over the clip as sharp
// shapes in the page's own text colour (the words are outlines of Playtype's Optik, shieldfont-words.json). The CSS draws them in after the sheet has peeled.
import WORDS from "./shieldfont-words.json";
// Points measured on the opened clips, in units of 1/800 of the clip's height. mid: middle of the clip; right: right edge of the dark card.
// film: elbow and end of the slanted line; tight: x, end and text height of the straight one, for narrow cards. ai: x, text height, edge of the card, end.
const AT = { card: { mid: 880, right: 1126, film: [420, 292, 544, 435], tight: [562, 433, 232], ai: [779, 232, 367, 426] }, hero: { mid: 940, right: 1224, film: [440, 258, 566, 411], tight: [585, 409, 196], ai: [829, 196, 335, 402] } };
const at = (c) => (c.file.endsWith("hero") ? AT.hero : AT.card), EDGE = 14;
/* How far the opened object moves (and shrinks, on phones) so that both words fit, and down to the bottom edge where the clip is shorter than its box. On wide cards the free space on the right stays the same. */
export function room(w, h, c, top, H) { const p = at(c), u = h / 800, s = Math.min(1, (w - 2 * EDGE) / ((p.right - p.tight[0]) * u)); return { s, y: Math.max(0, H - top - (h * (1 + s)) / 2), x: Math.max(p === AT.card ? w / 2 - 32 - 0.34 * h : 0, 0, EDGE - w / 2 + (p.mid - p.tight[0]) * u * s) }; }
export function lines(el, mx, top, h, c, kind) {
  const w = el.clientWidth, H = el.clientHeight, p = at(c), u = h / 800, { x, y, s } = room(w, h, c, top, H), X = (v) => +(mx + x + (v - p.mid) * u * s).toFixed(1), Y = (v) => +(top + y + h / 2 + (v - 400) * u * s).toFixed(1), size = kind === "hero" && w > 700 ? 17 : 12, k = size / 100, cap = WORDS.cap * k, gap = size * 0.55;
  const word = (t, a, b) => `<path class="w" transform="translate(${a.toFixed(1)} ${b.toFixed(1)}) scale(${k})" d="${t.d}"/>`, [ex, ey, fx, fy] = p.film, film = X(ex) - 20 - gap - WORDS.you.w * k > EDGE - 2;
  const you = film ? word(WORDS.you, X(ex) - 20 - gap - WORDS.you.w * k, Y(ey) + cap / 2) : word(WORDS.you, X(p.tight[0]) - 1, Y(p.tight[2])), a = film ? `M${X(ex) - 20} ${Y(ey)}H${X(ex)}L${X(fx)} ${Y(fy)}` : `M${X(p.tight[0])} ${Y(p.tight[2]) + gap}V${Y(p.tight[1])}`;
  const [ax, ay, card, end] = p.ai, ai = word(WORDS.ai, X(ax) - (WORDS.ai.w * k) / 2, Y(ay)), b = `M${X(ax)} ${Y(ay) + gap}V`, html = `<defs><mask id="lab-a" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${H}"><path class="m" pathLength="1" d="${a}"/></mask><mask id="lab-b" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${H}"><path class="m" pathLength="1" d="${b}${Y(end)}"/></mask></defs>${you}${ai}<path class="l" mask="url(#lab-a)" d="${a}"/><path class="l" mask="url(#lab-b)" d="${b}${Y(card)}"/><path class="l on-card" mask="url(#lab-b)" d="M${X(ax)} ${Y(card)}V${Y(end)}"/>`;
  let g = el.querySelector(".lab-lines"); if (!g) { g = document.createElementNS("http://www.w3.org/2000/svg", "svg"); g.setAttribute("class", "lab-lines"); g.setAttribute("aria-hidden", "true"); el.append(g); g.getBoundingClientRect(); }
  if (g.dataset.of !== html.length + a + b) { g.dataset.of = html.length + a + b; g.setAttribute("viewBox", `0 0 ${w} ${H}`); g.innerHTML = html; }
}
