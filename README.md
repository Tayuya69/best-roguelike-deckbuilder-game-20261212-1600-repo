# 🌿 VERDIGRIS GARDEN — Deck of the Clockwork Greenhouse

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Tayuya69/best-roguelike-deckbuilder-game-20261212-1600-repo/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Tayuya69/best-roguelike-deckbuilder-game-20261212-1600-repo/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

Bounty: https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600

A complete, original roguelike deckbuilder in bright emerald, gold and cream. You are the keeper of a
brass-and-glass greenhouse; climb 15 branching floors of battles, elites, shops, rests, events and
treasure, draft a deck from 44 cards, and slay **THE GLASSHOUSE WARDEN** at the top.

**Combo families, named on the cards:** 🌱 Seed → 🌸 Bloom (plant seeds, bloom cards scale) ·
🌵 Thorn (reflect) · ☀ Sunlight (energy) · 🍂 Compost (exhaust synergy) · 🐝 Pollen (draw).
Plus block, strength, weak, vulnerable, poison, 10 relics, potions, card upgrades, enemy intents
(⚔ attack / 🛡 defend / ⬆ buff / ✚ summon / ★ charge), damage numbers, screen shake and a WebAudio synth.

**Play:** `node serve.ts` then open http://localhost:8141/ — keyboard + mouse
(1–9 play cards, E end turn, M deck, Esc pause). Static files under `game/`, no network, no build step.

**Source layout:** `game/src/cards.js` (44-card pool) · `enemies.js` (pests + intents) ·
`map.js` (branching floors + events) · `combat.js` (turn engine) · `render.js` (screens) ·
`audio.js` (synth) · `rng.js` (seeded runs) · `main.js` (run state machine).
