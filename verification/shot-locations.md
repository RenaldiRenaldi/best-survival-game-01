> Historical verification of the prior build; superseded by shot2-party-shot3-right-shot4-animals-missions.md.

# Location replay verification

Session: 01a23087-b83c-7f53-a908-4268f60db9d1

Viewed each final JPEG at 1280 × 720 and each generated preview at 512 × 288.

| Shot | Visual inspection at both sizes |
| --- | --- |
| 1-day | Village night defense composition unchanged. All six houses now have warm lamp-lit windows and subtle porch light. Villagers inside, wall archer above, sword hero and monsters outside, visible rain and campfire out. Shot recaptured only for night house lighting; SHA256 9f74499cb803f32171aa0deee58a74b1c107821bf9da73a07418587873dea201. |
| 2-night | Forest melee, zoom 1.1. Four selected real trees, rocks and bushes; hero separated from trunks; both goblins and skeleton visible. Sword attack and −2 label visible at both sizes. No village geometry in scene. |
| 3-build | Approved lake fishing unchanged, zoom 2. Hero, rod, airborne fish, bobber and +1 Fish readable at both sizes. SHA256 remains 7bc19cb0cb6cdb0420d522c3eeb1988441c1a42eb950758b9fc9490023a1cbb3. |
| 4-title | Wilderness cooking, zoom 1.3. Lit built fire, hero, fish skewer and +1 Roast Fish readable at both sizes, clear of trunks. Three real trees to the left, existing log, bushes and rocks; title feature card above. No village geometry in scene. |

The close forest/title cameras intentionally crop tall canopies at the top; native tree scale is preserved. The approved lake image retains a thin strip of village geometry behind the far-left HUD; it was explicitly protected and has not been edited. The minimap retains the village in every shot.

Cover pixel measurements: tree y222–560 = 338 px, house y361–472 = 111 px, ratio 3.045. At 512 px: 135/45 = 3.0. Other scenes provide no house for a tree-to-house measurement. Measurements and exact byte counts/hashes are recorded in shot-measurements.json.

All resource x/y coordinates are compared with a fresh seeded world in the replay regression test. Only forest/title opt into close-tree visibility. Boar relocation is confined to those replays. The renderer retains the approved camera.closeTrees && object.shotTree condition, with compact night-only house lamp glows added in the lamp-light fix.

71/71 system tests pass. Browser interaction checks pass with zero errors, including audio PCM, movement, footprints, pause, inventory, crafting/tools, rain/extinguish/relight, wall collision/damage/breach/repair, villagers, hero/jobs, bosses, upgrades, quests, win/loss/restart, and all four replays. Browser verification writes diagnostic captures only, never final screenshots.

Rebuilt out/ with main.ts, built independently into .village-check/shot-round2, then invoked raw buildDossier there. Both dossier comparisons pass byte-for-byte. Raw keys are cover, images, schema, text; all gameplay modules are present in full. Game and screenshot output mirrors match. Content audit found zero prohibited terms in textual content, including parsed dossier text; encoded images and binary archives are not prose. main.ts differs from kit starter. All four final JPEGs are 1280 × 720 and below 256 KiB.
