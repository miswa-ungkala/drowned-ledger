# THE DROWNED LEDGER — the deckbuilder that reads you

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/miswa-ungkala/drowned-ledger/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/miswa-ungkala/drowned-ledger/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

Descend 12 floors of a flooded vault-archive and slay **THE FIRST
ARCHIVIST**. 36 cards in three inks (▲ Ember, ✿ Thorn, ≈ Tide), 12 relics,
6 potions, 9 drowned enemies with exact intent banners, a branching map
of battles, elites, rests, a shop, events and a treasure vault — and one
twist: **the vault reads you**.

Every card you play is tallied by ink. Play one ink 3 times in a combat
and every enemy **Wards** against it (that ink's damage halves) while
their attacks switch to the counter-ink — Ember > Thorn > Tide > Ember.
Specialising is power; specialising forever is a trap. Play all three
inks in one turn instead and the **TRINITY** combo fires: +1 Energy,
draw 1. Your deck is a sentence; the vault is learning to read it.

## Play

Static files, no build step, no network: open `game/index.html` in
desktop Chrome, or serve it:

```
node serve.ts          # http://localhost:8080
```

Controls: click a card or press 1–5 · click an enemy to target it ·
E / Space end turn · click a lit map room (or 1–3) to descend ·
click a potion to drink it · D deck · H help · M mute · R restart.

Same seed = same descent: `game/index.html?seed=7` replays one exactly.
Screenshot states (real autopiloted runs, fixed seeds):
`game/index.html?shot=cover|map|reward|boss&seed=2`

## Hand in

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output and writes `dossier.json` with the kit's
vendored `buildDossier`. Source is split one job per file under
`game/src/`: card/relic/enemy catalogs, combat engine, run state, map
generator, autopilot, screenshot staging, and three render modules.

Built for the make.fun bounty
[best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).
New to make.fun? Join with my referral: https://make.fun/r/sg70sg70
