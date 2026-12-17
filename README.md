# The 3-Minute Barista Cold Brew Concentrate Formula — entry

[![make.fun bounty](https://make.fun/badge/u-bryanphan-the-3-minute-barista-cold-brew-b7bdcc5f.svg)](https://make.fun/bounty/u-bryanphan-the-3-minute-barista-cold-brew-b7bdcc5f)
[![rank](https://make.fun/badge/u-bryanphan-the-3-minute-barista-cold-brew-b7bdcc5f/Richat1801/u-bryanphan-the-3-minute-barista-cold-brew-b7bdcc5f-entry/rank.svg)](https://make.fun/bounty/u-bryanphan-the-3-minute-barista-cold-brew-b7bdcc5f)
[![reward](https://make.fun/badge/u-bryanphan-the-3-minute-barista-cold-brew-b7bdcc5f/Richat1801/u-bryanphan-the-3-minute-barista-cold-brew-b7bdcc5f-entry/reward.svg)](https://make.fun/bounty/u-bryanphan-the-3-minute-barista-cold-brew-b7bdcc5f)

A deterministic Node 22 program (standard library only, no network) that
writes one home cold brew concentrate recipe of at most 180 characters to
`/output/entry.txt`.

## How it works

`main.ts` holds a bank of twelve original candidate recipes. Each candidate
is scored deterministically against the judge's five criteria, in order,
with heavier weight on the earlier ones:

1. All parts present — exact grams of coffee and water, grind cue, steep
   time, dilution ratio, one anti-bitterness pro secret.
2. Ratio precision — coffee:water, steep hours, and dilution as exact
   numbers in a sensible concentrate zone.
3. Repeatability — concrete cues a beginner with a scale and a jar can
   follow twice with the same result.
4. Flavor balance — a plausible, concrete bitterness secret.
5. Crystal-clear plain steps — short ordered instructions, numbers over
   adjectives.

Candidates outside the 1–180 character gate are dropped, the ranked audit
is printed to stdout, and the winner is checked once more for every
required part before being written to `/output/entry.txt`. The program uses
no randomness, so repeated runs are byte-identical.

## Run

```sh
node main.ts
cat /output/entry.txt
```

## License

MIT — see [LICENSE](LICENSE).
