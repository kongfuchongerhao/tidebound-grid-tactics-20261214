# Tidebound Grid
[![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/kongfuchongerhao/tidebound-grid-tactics-20261214/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/kongfuchongerhao/tidebound-grid-tactics-20261214/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

Turn-based tactics on a 7x5 tidal grid. Three keepers hold against three fog
waves and the Fog Bell Knight:

- **Bellkeeper** — range 2; skill *Toll*: every foe within 2 takes 2 and is shoved right.
- **Tideguard** — melee bruiser; skill *Bulwark*: +5 shield to self and adjacent allies.
- **Lanternist** — fast, mends a wounded ally +4; skill *Flare*: blind a foe within 3 (it misses its next strike).

Skills replace the attack action and cool down over 3 turns. Enemy intent is
telegraphed (➜ target). Foes: Fog Wraiths, a ranged Fog Spitter, an armored
Fog Brute (shrugs off 1 damage), and the armored Fog Bell Knight, who enrages
below half HP. The blue tide column floods every end-of-turn: −1 HP and
shoved right — for both sides, so positioning around the forecast column is
the core decision. Clearing a wave grants a party-wide boon (damage / vitality
/ move). Score rewards kills and surviving HP.

Play: open index.html (or serve the folder). `?shot=battle` / `?shot=boss`
render deterministic screenshot presets.
Test: `node test.mjs` — unit checks (skills, armor, cooldowns, spawn
no-stacking) + 200 greedy-bot full games + wiring checks.
Measured balance (2026-12-14): greedy bot wins 102/200 (51.0%).
