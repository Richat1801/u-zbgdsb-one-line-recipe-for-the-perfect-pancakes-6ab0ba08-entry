// One-Line Recipe for the Perfect Pancakes (make.fun judged-text entry).
// Node standard library only, deterministic, no network.
// A bank of original candidate lines is scored against the published judge
// criteria, in order: (1) a cookable one-line recipe naming ratio, leavening,
// rest, pan heat and flip cue in one sentence; (2) concrete specific detail
// (real amounts, named leavening, rest in minutes, heat, bubble cue);
// (3) one memorable, plausible trick; (4) cookable exactly as written, in
// sensible order; (5) one fluent sentence, no padding. The winner is written
// to /output/entry.txt (gate: UTF-8, 1-200 characters).

import { mkdirSync, writeFileSync } from "node:fs";

const LIMIT = 200;

// First draft used cup measures and every line blew the 200-character gate;
// the bank below is the compressed metric rewrite (grams/millilitres carry
// the ratio in fewer characters and read as more precise to a food editor).
const CANDIDATES: string[] = [
  // Whipped-white fold, rested before folding so the foam survives.
  "Mix 200g flour, 2 tsp baking powder, 1/2 tsp salt, 180ml buttermilk, 1 yolk, 30g butter; rest 10 min, fold in whipped white, fry 60ml scoops on medium-low till bubbles pop and stay open, flip once.",
  // Soda plus buttermilk acid, brown-butter finish.
  "Mix 200g flour, 1 tsp baking powder, 1/2 tsp soda, 15g sugar, 180ml buttermilk, 1 egg, just lumpy; rest 10 min, fry 60ml scoops in butter on medium-low till bubbles pop, flip once, finish with brown butter and flaky salt.",
  // Sifted dry goods, lemon zest trick.
  "Sift 200g flour, 2 tsp baking powder, 15g sugar, 1/2 tsp salt; stir in 180ml milk, 1 egg, lemon zest, lumpy; rest 15 min, fry on medium-low buttered pan, flip when bubbles pop, 1 min more.",
  // Malted milk powder trick, soda-only leavening.
  "Mix 200g flour, 30g malted milk powder, 1/2 tsp soda, 1/2 tsp salt, 180ml buttermilk, 1 egg; rest 10 min, fry 60ml scoops on medium-low in butter till bubbles pop and stay open, flip once.",
  // Ricotta trick, thicker batter. Revised after first scoring run: the
  // original lacked salt, pan fat and second-side timing; sugar was traded
  // for those three so the line stays inside the gate.
  "Mix 200g flour, 2 tsp baking powder, 1/2 tsp salt, 125g ricotta, 120ml milk, 2 yolks; rest 10 min, fold in whipped whites, fry 60ml scoops in butter on medium-low till bubbles pop, flip once, 1 min.",
  // Sour-cream tang, no rest stated as a number.
  "Mix 200g flour, 1 tsp baking powder, 1/2 tsp soda, 120g sour cream, 120ml milk, 1 egg; sit a while, fry in hot buttered pan till bubbly, flip, serve with maple syrup.",
  // Vague slogan control: should lose on every criterion.
  "Make fluffy pancakes with love, good flour, a hot pan and patience, flipping at just the right moment for a golden stack everyone will remember forever.",
  // Cornmeal crunch trick, cast-iron heat.
  "Mix 150g flour, 50g fine cornmeal, 2 tsp baking powder, 15g sugar, 180ml buttermilk, 1 egg; rest 10 min, fry 60ml scoops on medium-low cast iron till bubbles pop and edges dry, flip once, crisp 1 min.",
];

interface Scored {
  line: string;
  score: number;
  reasons: string[];
}

function count(line: string, re: RegExp): number {
  return (line.match(re) ?? []).length;
}

function score(line: string): Scored {
  const reasons: string[] = [];
  let s = 0;
  const add = (points: number, why: string) => {
    s += points;
    reasons.push(`${points >= 0 ? "+" : ""}${points} ${why}`);
  };

  // Gate and form: one sentence, within the character limit.
  if (line.length > LIMIT) add(-1000, "over 200 characters");
  const sentences = count(line, /[.!?](\s|$)/g);
  if (sentences === 1) add(10, "exactly one sentence");
  else add(-40, "not one sentence");
  if (line.includes("\n")) add(-100, "multi-line");

  // Criterion 1+2: the five required elements, each concretely stated.
  if (/\d+g flour/.test(line) && /\d+ml (buttermilk|milk)/.test(line))
    add(18, "flour-to-liquid amounts stated (the ratio)");
  if (/baking powder/.test(line)) add(10, "baking powder named");
  if (/soda/.test(line) && /buttermilk|sour cream/.test(line))
    add(8, "soda paired with its acid");
  if (/rest \d+ min|sit a while/.test(line)) add(6, "rest mentioned");
  if (/rest \d+ min/.test(line)) add(8, "rest time in minutes");
  if (/medium-low/.test(line)) add(10, "pan heat named (medium-low)");
  else if (/hot .*pan/.test(line)) add(2, "pan heat only vague");
  if (/bubbles pop/.test(line)) add(14, "bubble flip cue, precise");
  else if (/bubbl/.test(line)) add(5, "bubble cue, vague");
  if (/flip/.test(line)) add(6, "flip instructed");
  if (/flip once/.test(line)) add(4, "flip only once");

  // Criterion 2: density of real amounts a cook need not guess.
  const amounts = count(line, /\d+(\/\d+)? ?(g|ml|tsp|tbsp|min)\b/g);
  add(Math.min(amounts, 9) * 2, `${amounts} concrete amounts/times`);
  if (/60ml scoops|small scoops/.test(line)) add(5, "scoop size given");
  if (/1 min/.test(line)) add(5, "second-side timing given");
  if (/salt/.test(line)) add(3, "salt not forgotten");
  if (/sugar/.test(line)) add(3, "sugar amount present");
  if (/egg|yolk/.test(line)) add(3, "egg accounted for");
  if (/butter/.test(line)) add(3, "fat accounted for");

  // Criterion 3: one memorable, plausible trick, clearly explained.
  const tricks: Array<[RegExp, number, string]> = [
    [/fold in (the )?(stiffly )?whipped whites?/, 16, "trick: whipped white folded in for height"],
    [/brown butter and flaky salt/, 11, "trick: brown butter and flaky salt finish"],
    [/malted milk powder/, 11, "trick: malted milk powder"],
    [/ricotta/, 10, "trick: ricotta body"],
    [/cornmeal/, 10, "trick: cornmeal crunch"],
    [/lemon zest/, 8, "trick: lemon zest"],
    [/sour cream/, 8, "trick: sour-cream tang"],
  ];
  for (const [re, pts, why] of tricks) if (re.test(line)) add(pts, why);

  // Criterion 4: sensible cooking order (mix, rest, pan, flip).
  const order = ["whisk|stir|mix|sift", "rest|sit", "medium-low|pan", "flip"].map(
    (p) => line.search(new RegExp(p, "i")),
  );
  if (order.every((v, i) => v >= 0 && (i === 0 || v > order[i - 1])))
    add(8, "steps in cooking order");
  if (/just lumpy|lumpy/.test(line)) add(4, "do-not-overmix cue");

  // Criterion 5: fluent, no padding; vague slogans penalised.
  for (const vague of ["with love", "just the right moment", "a while", "patience", "forever"])
    if (line.includes(vague)) add(-8, `vague padding: "${vague}"`);
  if (line.length >= 170 && line.length <= LIMIT) add(4, "uses the line fully");
  if (line.length < 120) add(-6, "too thin to be cookable");

  return { line, score: s, reasons };
}

const ranked = CANDIDATES.map(score).sort(
  (a, b) => b.score - a.score || a.line.length - b.line.length,
);

for (const r of ranked) {
  console.log(`${r.score}\t${r.line.length}c\t${r.line}`);
  console.log(`\t${r.reasons.join("; ")}`);
}

const winner = ranked[0];
if (winner.line.length > LIMIT || winner.line.trim() === "") {
  throw new Error("winner fails the gate; refusing to write it");
}
mkdirSync("/output", { recursive: true });
writeFileSync("/output/entry.txt", winner.line + "\n", "utf8");
console.log(`\nwinner (${winner.line.length} chars): ${winner.line}`);
