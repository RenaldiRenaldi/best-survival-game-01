# best-survival-game-01

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/RenaldiRenaldi/best-survival-game-01/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/RenaldiRenaldi/best-survival-game-01/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

Emberwild — keep the last light burning. A 2D woodland survival game with **14 crafting recipes, 6 dawn upgrades, 3 axe tiers, 8 journal quests, charging boars and a 10-HP Alpha Wolf**. Fish at dusk, chop standing pines for firewood, build a refuge and cook your catch. Survive three days with health, hunger and warmth intact.

Every dawn pauses the wild for a working pick-one-of-three upgrade draft: Sharper Axe, Thick Hide, Deep Pockets, Warm Blood, Keen Eye or Swift Boots. Stone and Iron Axes multiply gathering speed; iron comes from a mineable ore vein and the Workbench unlocks iron forging. A Hunting Spear adds reach and damage. The Alpha arrives on night three and drops a pelt for a rain-proof Warm Cloak.

Ten camp recipes cover tents, campfires, walls, torches, snares, spike traps, drying racks, storage chests, rain lanterns and workbenches; four equipment recipes add the two improved axes, spear and cloak. A snare catches wandering rabbits, a rack turns berries into better food, chests extend expeditions, and spikes have three repairable charges. Peaceful deer and rabbits wander and flee; boars telegraph a charge and leave an opening after they rush.

**The Last Light:** wolves cannot enter the campfire's safe light. Darkness accelerates warmth loss. Rain extinguishes campfires and exposed torches; only an explicit interaction after the rain can relight a campfire. An enclosed Rain Lantern extends portable safe ground through storms. Shelter protects against rain and wolf bites.

`audio.js` synthesizes effects, rain, crackle, growls and a quiet dusk score live with WebAudio. Sound starts on the first user gesture; M toggles mute. `feel.js` and `particles.js` synchronize sound events, hit flashes, screen shake, damage numbers, leaves, wood chips, embers and rain splashes. No audio or art downloads are required.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. Move with WASD or arrows, interact/gather with E, craft with B, attack with Space or click, eat/select with 1–7, and pause with P or Esc. In the craft menu, Tab switches camp/tools, [ / ] changes camp pages, and 1–4 selects a recipe. The header and NEXT button are clickable. Dawn choices accept 1–3 or a card click. Chests use E to store and Shift+E to withdraw. Approach a drying rack to load/collect food, or a snare to collect meat. Spike repairs cost two wood. Press R after a win or loss to restart.

Run the rules and replay checks with `node game/tests.mjs`. Screenshot replays use ordinary game inputs and crafting costs, including two sheltered nights and real dawn choices before the final-night tree-chopping scene.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
