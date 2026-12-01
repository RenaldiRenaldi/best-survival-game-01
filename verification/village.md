# Wooden village defense verification — December 1, 2026

Continued recorded session: `01a23087-b83c-7f53-a908-4268f60db9d1`.
Baseline: `ab502b8a38806f47aa9a2146986fa6e5b5a8d3c9` on master. History was preserved.

## Implemented

- Six varied wooden cottages with pitched roofs, doors, windows, chimneys and porches. Paths, fence, central well and market stall. E near a house restores health and provides rain cover. Every replay builds the ordinary campfire in the village center.
- Five villagers follow bounded home/well/market routines. Each has 30 health and takes 10 damage per contact hit. A death costs 200 score; each survivor earns 150 at victory. The protection quest completes only with all five alive at victory. The live HUD reports survivors. Existing survival and Demon Crown victory routes remain intact; losses affect score rather than imposing a new instant loss.
- Fifty continuous 150-HP concrete segments enclose the village, including an automatic player-only east gate. All hostile waves, both bosses and summons spawn outside. Enemies break a real wall before advancing toward residents. The wall archer launches actual one-damage arrows and stops if its supporting segment breaks.
- Concrete costs 6 wood + 10 stone. E within 100 units repairs 35 HP for 2 wood + 2 stone. Missing perimeter pieces snap into their original slots and orientations, including corners and gate. Two crack stages and a nearby HP/repair prompt show damage. Wood (30 HP) and stone (80 HP) remain buildable.
- Counts: 12 camp recipes + 4 tools = **16**, five hero classes, six jobs, ten quests, two bosses. The former wolf-kill quest slot now protects villagers; wolf kill statistics/rewards remain.

## Tests and browser

- `node game/tests.mjs`: **71 passed**, including 58 retained/adapted rule/replay cases and 13 settlement cases. Legacy fixtures isolate old mechanics from the new prebuilt village; settlement cases and all four replays use the production generator.
- `browser-check.cjs`: **zero console/page errors**. Checks all five hero cards, profession controls, movement/footprints, pause/restart, inventory, tool tiers, chest modifiers, both dawn drafts, Demon name/summon/slam/crown, both victories, defeat, minimap positions/fire colors, rain/wet rejection/dry E relight, Stone Wall, wall damage/HP/breach, Concrete Wall menu placement, E repair, gate crossing, resident movement/death and live 4/5 HUD. All four action replays render and their states are checked.
- Audio unlocked on a gesture: 13 effect events, music notes and nonzero sampled PCM. See `browser.log` for the observed RMS.
- Final art/status refinements were recaptured through the same live renderer with `capture.cjs`; no page errors. These cover the small fence, correctly scaled rain-roof masking and house-only SHELTERED status. All simulation tests were also rerun.

## Final shot review at 1280px and 512px

All four JPEGs were opened at both sizes. Six wooden houses, residents, well/market, central campfire, pond, trees and the full concrete ring are visible. Selected trees are complete. The primary character remains readable and HUD panels do not overlap. Secondary recipe/feature descriptions are small at 512px; the primary actions, structures, enemies and villager count are clear.

| Shot | Native and reduced review |
|---|---|
| 1 — fishing | Hero and held rod at pond, fish feedback, lit village fire, villagers inside. |
| 2 — night defense | Archer physically on the east wall, flying arrow and ARROW -1; Knight on the ground with sword/slash and -2; Alpha, five wolves and nine horde monsters outside. Residents inside, rain visible, central fire out. |
| 3 — building | Open CAMP menu shows Concrete Wall, 150 HP and actual cost; paid concrete piece and crafted Stone Axe; complete ring and village. |
| 4 — cooking/title | Hero holds a fish skewer above the lit central fire; village-defense/protection feature list and complete settlement with full trees. |

`measure-shots.py` counts selected source-JPEG silhouette rectangles at both sizes, including the largest house's chimney/porch and excluding shadows, NPCs and rain. Rectangles were checked against enlarged crops with source-y ticks. Edge uncertainty is 1–2 px from JPEG/antialiasing. It asserts 1280x720, <=262144 bytes, and tree/house ratios within 3–4. Exact dimensions, bounds, bytes and SHA256 hashes are in `shot-measurements.json`; annotated copies regenerate inside this repo. Measured heights: shots 1–3, 338/111 px at 1280 (3.045x), 135/45 px at 512 (3.000x); shot 4, 309/99 px (3.121x), 124/40 px (3.100x).

The night replay deterministically arranges outside enemies after two actual sheltered nights and real dawn choices, as requested. Damage, descending arrows, wall attacks, weather and resident states are simulated. That replay precedes the Demon's 330-second arrival; the Demon is verified separately in browser and simulation tests.

## Build integrity and caveats

- Independent main.ts execution from `.village-check/` into a fresh output directory and a separate direct `buildDossier` call both compare byte-identical with `out/dossier.json` using `cmp`. Game and screenshot source/output trees match.
- Raw dossier keys only: **cover, images, schema, text**. No postprocessing. Its source-text cap naturally truncates the tail of the test listing; every gameplay module is present, and complete tests remain in `out/game/tests.mjs`. Main entrypoint differs from kit starter.
- Forbidden-term search over game/main/README: zero matches. `git diff --check`: clean.
- Kit check without supplied transcripts: **4 pass / 1 fail / 15 skip / 5 submission-deferred**. Only failure: `transcripts_present`. Existing untracked `transcripts.tar.gz` was not modified or staged. No transcript rebundling, push, submission or sealing.
