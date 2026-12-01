# best-survival-game-01

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/RenaldiRenaldi/best-survival-game-01/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/RenaldiRenaldi/best-survival-game-01/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

Emberwild — **VILLAGE DEFENSE · PROTECT THE VILLAGERS**. A 2D woodland survival game with **5 hero classes · 6 jobs · 2 bosses: Alpha Wolf + Demon King · monster hordes · 10 journal quests · 16 crafting recipes · 6 dawn upgrades · 3 axe tiers**. Fish at dusk, chop standing pines for firewood, defend a wooden village and cook your catch. Survive three days with health, hunger and warmth intact.


Choose a hero and survival profession on the opening screen. **Archer:** 70 HP, 2 damage, arrows at 220 range, 1× speed, 0.8× chopping. **Knight:** 140 HP, 2 damage, 92 range, 0.85× speed, 25% armor reduction. **Wizard:** 70 HP, 2 damage, 150 targeting range with a 120-radius area blast, 1× speed, half warmth drain, 0.85× chopping. **Warrior:** 110 HP, 2 damage, 100 range, 1.05× speed, fast 0.35s swings. **Assassin:** 60 HP, 1 damage, 92 range, 1.35× speed, a seeded 25% chance of triple damage. The spear adds one damage and raises reach to at least 150. All five have distinct reference-studied, hand-drawn sprites and visible combat effects.

Six jobs change the simulation: **Woodcutter** chops 1.5× faster and gets an extra wood every fifth chop; **Fisher** has 0.6× bite time and an extra fish every third catch; **Hunter** deals 1.25× damage and gets extra wolf/boar meat; **Cook** roasts in 2s and restores 60 hunger from roast fish or 40 from dried berries; **Builder** pays 0.75× camp costs; **Blacksmith** pays 0.75× tool costs and mines iron 1.5× faster. Discounts round each item up, with a minimum of one. Hero, job, tool and dawn bonuses stack.

Night two brings four goblins and two skeletons alongside the wolves. Night three adds a larger mixed horde with slimes and the 10-HP Alpha Wolf. At 330 seconds elapsed, **Raja Iblis — the Demon King** arrives with 30 HP, 25 contact damage, two-goblin summons every 20s and a dodgeable 15-damage slam with a 0.7s warning. Slay him for an immediate **TRUE VICTORY** and the Demon Crown; lasting three days earns **SURVIVED** without the crown. The journal tracks both bosses separately. Five villagers follow routines around six wooden houses, a well and a market stall. They remain inside the perimeter; a breach lets monsters reach and kill them. Each death costs 200 score, and each survivor adds 150 score at either victory. The protection quest awards only if all five survive. Survival and Demon Crown victory conditions remain available, with resident losses affecting their score.

Every dawn pauses the wild for a working pick-one-of-three upgrade draft: Sharper Axe, Thick Hide, Deep Pockets, Warm Blood, Keen Eye or Swift Boots. Stone and Iron Axes multiply gathering speed; iron comes from a mineable ore vein and the Workbench unlocks iron forging. A Hunting Spear adds reach and damage. The Alpha arrives on night three and drops a pelt for a rain-proof Warm Cloak.

Twelve camp recipes cover wooden houses, campfires, wooden, stone and concrete walls, torches, snares, spike traps, drying racks, storage chests, rain lanterns and workbenches; four equipment recipes add the two improved axes, spear and cloak. A snare catches wandering rabbits, a rack turns berries into better food, chests extend expeditions, and spikes have three repairable charges. Peaceful deer and rabbits wander and flee; boars telegraph a charge and leave an opening after they rush.

**Live minimap:** the whole world updates every frame, including the pulsing survivor, pond, sampled resources, every built structure, red enemy dots and ringed bosses. Campfires turn orange while lit and grey when extinguished.

**Tiered defense walls: wood + stone + concrete.** Wood has 30 HP, stone 80 HP, and the complete concrete village perimeter has 150 HP per segment. The concrete recipe costs 6 wood + 10 stone; wooden and stone walls remain buildable as extra layers. Every enemy type stops to hit a blocking wall once per second. Two crack stages and a nearby HP readout show damage. Approach within 100 world units and press E to repair 35 HP for 2 wood + 2 stone; a destroyed perimeter piece snaps back into its original slot when rebuilt, including the gate. The east gate admits the player and blocks enemies. The wall-ring quest measures all 50 concrete slots, including the gate. The wall archer fires actual damage-dealing arrows at outside attackers and loses the firing position if its supporting segment breaks. All hostile spawns, including bosses and summons, begin outside the village.

**The Last Light:** wolves and horde monsters cannot enter the campfire's safe light. Darkness accelerates warmth loss. Rain extinguishes campfires and exposed torches; only an explicit interaction after the rain can relight a campfire. An enclosed Rain Lantern extends portable safe ground through storms. Wooden houses provide rain shelter and restorative E-rest, replacing the former camp shelter.

`audio.js` synthesizes effects, rain, crackle, growls and a quiet dusk score live with WebAudio. Sound starts on the first user gesture; M toggles mute. `feel.js` and `particles.js` synchronize sound events, hit flashes, screen shake, damage numbers, leaves, wood chips, embers and rain splashes. No audio or art downloads are required.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. On the opening screen, keys 1–5 or hero cards select a hero; Q/W/E/R/T/Y or job cards select a profession. Space, Enter or START confirms. Warrior + Woodcutter is preselected, so Space alone starts play. Move with WASD or arrows, interact/gather with E, craft with B, attack with Space or click, eat/select with 1–7, and pause with P or Esc. In the craft menu, Tab switches camp/tools, [ / ] changes camp pages, and 1–4 selects a recipe. The header and NEXT button are clickable. Dawn choices accept 1–3 or a card click. Chests use E to store and Shift+E to withdraw. Approach a drying rack to load/collect food, or a snare to collect meat. Spike repairs cost two wood. Press R after a win or loss to restart with the same hero and job.

Run all 71 rules and replay checks with `node game/tests.mjs`. Day, building and cooking replays use ordinary inputs and crafting costs. The night replay survives two sheltered nights and real dawn choices, then deterministically arranges the requested outside-wall encounter: NPC archer above, Knight with sword below, real arrows, damage and slash effects, villagers inside, rain and an extinguished campfire. The four wide compositions are fishing, defense, building and cooking/title. Browser verification is in `verification/browser-check.cjs`; measured JPEG bounds are in `verification/shot-measurements.json`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
