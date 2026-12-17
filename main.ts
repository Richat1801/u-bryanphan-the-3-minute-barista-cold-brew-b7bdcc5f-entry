// Cold brew concentrate recipe picker.
// A bank of original candidates is scored deterministically against the
// judge's five criteria, in order, with heavier weight on earlier criteria:
//  1. all parts present (exact grams coffee+water, grind, steep, dilution, secret)
//  2. ratio precision / sensible concentrate zone
//  3. repeatability for a beginner with scale + jar
//  4. flavor balance / plausible anti-bitterness secret
//  5. crystal-clear plain ordered steps
// The winner must pass the 1-180 character gate and is written to
// /output/entry.txt. No network, no randomness: byte-identical every run.
import { mkdirSync, writeFileSync } from "node:fs";

const CANDIDATES: string[] = [
  "100g coarse coffee (sea-salt grind) + 500g room-temp water (1:5) in a jar. Stir 10s, cover, steep 12h. Paper-filter; secret: never squeeze grounds. Dilute 1:1 with water over ice.",
  "100g coarse coffee (sea-salt size) + 600g room-temp water in jar. Stir 10s, cover, steep 14h. Paper-filter; never squeeze grounds. Dilute 1:2 concentrate:water over ice.",
  "80g coarse-ground coffee + 640g cold water in a jar, steep 18h in the fridge, strain through paper, dilute 1:1 with water. Secret: a pinch of salt tames bitterness.",
  "60g medium-coarse coffee and 480g water, stir, cover and steep 16 hours, filter twice through paper for a clean cup, then serve diluted 1:2 over plenty of ice.",
  "Cold brew: 100 grams coffee, coarse grind, 700 grams water, 12 hours on the counter, strain, dilute half and half. Never press the grounds or it turns bitter and muddy.",
  "90g coarse coffee + 450g room-temperature water in a jar. Stir 10s, lid on, steep 13h. Strain via paper filter without squeezing. Mix 1:1 concentrate and water over ice.",
  "100g coffee ground coarse like breadcrumbs + 500g water, steep 12h covered, paper-filter, dilute 1:1. Secret: use room-temp water, never hot, to avoid bitter extraction.",
  "50g coarse coffee, 300g cold water, jar, 14h steep, strain, dilute 1:1 over ice. Add a tiny pinch of salt to the glass; it softens bitterness without tasting salty.",
  "120g extra-coarse coffee + 600g room-temp water. Stir 15s, cover, steep 12h. Paper-filter slowly, do not squeeze the bed. Serve 1 part concentrate to 1 part water over ice.",
  "100g coarse coffee + 800g water steeped 20h makes a smooth concentrate; filter through paper and dilute 1:2. Secret: coarse grind only, fine grind makes it harsh.",
  "75g coarse-ground coffee, 525g room-temp water, stir 10s, cover, steep 12h, paper-filter, never squeeze grounds, dilute 1:1 with cold water and serve over ice.",
  "100g coarse coffee (sea-salt grind) + 500g cold water in jar. Stir, cover, steep 18h in fridge. Paper-filter; secret: filter twice, never squeeze. Dilute 1:1 over ice.",
];

interface Scored {
  text: string;
  total: number;
  parts: number[];
}

function firstNumber(re: RegExp, text: string): number | null {
  const m = text.match(re);
  return m ? Number(m[1]) : null;
}

function score(text: string): Scored {
  const t = text.toLowerCase();
  // Criterion 1: all parts present.
  // Coffee grams: allow hyphenated grind words between the weight and
  // "coffee" ("120g extra-coarse coffee", "80g coarse-ground coffee").
  const coffeeG = firstNumber(/(\d+)\s*g(?:rams)?\s+(?:[\w-]+ )?(?:[\w-]+ )?coffee/, t);
  const waterG = firstNumber(/(\d+)\s*g(?:rams)?\s+(?:room-temp |room-temperature |cold )?water/, t);
  const hasGrind = /coarse|sea-salt|breadcrumb/.test(t);
  const steepH = firstNumber(/steep\w*\s+(\d+)\s*h/, t) ?? firstNumber(/(\d+)\s*(?:h|hours)\b/, t);
  const dilution = t.match(/(?:dilute|diluted|mix|serve)\s+(\d+)\s*:\s*(\d+)/) ??
    t.match(/(\d+)\s*part concentrate to (\d+) part/);
  const hasSecret = /secret|never squeeze|never press|pinch of salt|never hot|do not squeeze|without squeezing/.test(t);
  let c1 = 0;
  if (coffeeG !== null) c1 += 20;
  if (waterG !== null) c1 += 20;
  if (hasGrind) c1 += 15;
  if (steepH !== null) c1 += 15;
  if (dilution) c1 += 15;
  if (hasSecret) c1 += 15;

  // Criterion 2: ratio precision / sensible concentrate zone.
  let c2 = 0;
  if (coffeeG !== null && waterG !== null) {
    const ratio = waterG / coffeeG;
    if (ratio >= 4 && ratio <= 8) c2 += 40;
    else if (ratio > 8 && ratio <= 10) c2 += 18;
    if (ratio >= 4.5 && ratio <= 6) c2 += 20; // classic concentrate zone
    if (/\(1:\d+\)/.test(t)) c2 += 10; // ratio stated explicitly
  }
  if (steepH !== null) {
    if (steepH >= 12 && steepH <= 18) c2 += 20;
    else if (steepH >= 10 && steepH <= 20) c2 += 8;
  }
  if (dilution) {
    const d = Number(dilution[2]) / Number(dilution[1]);
    if (d >= 1 && d <= 2) c2 += 10;
  }

  // Criterion 3: repeatability (exact cues, nothing left to feel).
  let c3 = 0;
  if (/sea-salt|breadcrumb/.test(t)) c3 += 25; // concrete grind reference
  if (/stir\s+\d+s/.test(t)) c3 += 20; // timed stir
  if (/cover|lid/.test(t)) c3 += 15;
  if (/jar/.test(t)) c3 += 15;
  if (/room-temp|room-temperature|fridge|counter/.test(t)) c3 += 15;
  if (/paper/.test(t)) c3 += 10;

  // Criterion 4: flavor balance / plausible anti-bitterness secret.
  let c4 = 0;
  if (/never squeeze|do not squeeze|without squeezing|never press/.test(t)) c4 += 45;
  if (/room-temp|room-temperature/.test(t)) c4 += 20;
  if (/pinch of salt/.test(t)) c4 += 25;
  if (/filter twice/.test(t)) c4 += 15;
  if (/secret:/.test(t)) c4 += 10;
  if (c4 > 100) c4 = 100;

  // Criterion 5: clear ordered steps, numbers over adjectives.
  let c5 = 0;
  const sentences = text.split(".").filter((s) => s.trim().length > 0).length;
  if (sentences >= 3 && sentences <= 4) c5 += 35;
  const digits = (text.match(/\d/g) ?? []).length;
  c5 += Math.min(35, digits * 3);
  if (text.length >= 150 && text.length <= 180) c5 += 30; // uses the cap on detail
  else if (text.length >= 120) c5 += 15;

  const parts = [c1, c2, c3, c4, c5];
  // Earlier criteria weigh more, per the judge brief.
  const weights = [5, 4, 3, 2, 1];
  const total = parts.reduce((sum, p, i) => sum + p * weights[i], 0);
  return { text, total, parts };
}

const ranked = CANDIDATES.map(score)
  .filter((s) => s.text.length >= 1 && s.text.length <= 180 && s.text.trim().length > 0)
  .sort((a, b) => b.total - a.total || a.text.length - b.text.length);

console.log("Ranked audit (criteria 1-5, weighted 5/4/3/2/1):");
ranked.forEach((s, i) => {
  console.log(
    `#${i + 1} total=${s.total} parts=[${s.parts.join(",")}] chars=${s.text.length} :: ${s.text}`,
  );
});

const winner = ranked[0];
if (!winner) throw new Error("no candidate passed the 1-180 character gate");
// Hard gate beyond length: the winner must carry every required part with
// exact numbers, or we refuse to write a recipe a beginner cannot follow.
const w = winner.text.toLowerCase();
const required: Array<[string, boolean]> = [
  ["coffee grams", /\d+g\b[^.]*coffee/.test(w)],
  ["water grams", /\d+g\b[^.]*water/.test(w)],
  ["grind cue", /coarse/.test(w)],
  ["steep hours", /steep \d+h/.test(w)],
  ["dilution ratio", /dilute \d+:\d+/.test(w)],
  ["anti-bitterness secret", /secret:/.test(w)],
];
const missing = required.filter(([, ok]) => !ok).map(([name]) => name);
if (missing.length > 0) {
  throw new Error(`winner is missing required parts: ${missing.join(", ")}`);
}
console.log(`Gate check passed: ${required.map(([name]) => name).join(", ")}`);
mkdirSync("/output", { recursive: true });
writeFileSync("/output/entry.txt", winner.text, "utf8");
console.log(`Winner (${winner.text.length} chars) written to /output/entry.txt`);
