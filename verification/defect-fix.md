# Defect fixes above c52a4d9

Session `01a23087-b83c-7f53-a908-4268f60db9d1`: same resumed session, no fork. Base `c52a4d933a2d100d726726f812248e49b8ca2399`, branch master. One local commit only; no push, submission or seal. Existing transcripts.tar.gz is excluded.

## Scope and changes

Shot 1, its output mirror, its preview and its night staging are unchanged. Byte comparisons against HEAD pass; SHA-256 remains `93426ed90d331a853e8dcbc2c727f957a4ca968f2211d6ff935ff776108d5d7d`. The Demon sprite and normal gameplay arrow-hit offsets are unchanged.

- Forest: option B, move the staged ARROW −1 particle to empty grass (2650,850). Also move the staged −2 melee particle to (2470,940), because that smaller panel covered part of the melee goblin too. Actors, real trees, arrows and combat remain. Browser geometry assertions check both label rectangles against all seven monster bounds: no overlap.
- Lake: four fish, matching the four caught fish, are arranged as a compact staggered catch pile on dry ground beside the right-hand hero, with small contact shadows. Existing fish icons are reused. The +1 Fish particle is above the pile at (1950,890), rather than above open water. No fish is attached to the rod or drawn airborne. fishPile resets with the world.
- Title: only the two staged rabbits receive big=true. Their sprite scale is 0.90 rather than 0.32, exactly 2.8125 times the original, to ensure roughly 50px ears-to-feet silhouettes (about 20px at 512). The second rabbit moves slightly down to (2390,1310) for separation from deer. The first remains (2240,1270). Three deer and their scale are unchanged. Ordinary gameplay rabbits remain at 0.32.
- Funding: trim indentation in render.js; no gameplay module, function or test was removed. Combined runtime plus test source is 460 bytes smaller than the base commit. No new runtime module/dependency.

## Fresh visual inspection

Each final JPEG and each actual 512 × 288 preview was opened and viewed after its final capture. Shot 1 was viewed without recapture.

| Shot | 1280 × 720 | 512 × 288 |
| --- | --- | --- |
| 1 — approved night defense | Unchanged warm windows, rain, campfire out, safe villagers, gate Knight, wall Archer, arrows, horde and both boss bars. Body/horn measurement only; no edits. | Unchanged approved composition. Warm windows and combat roles remain distinguishable. |
| 2 — forest | Three goblins, two skeletons and slime are clear, plus the Demon King. Both damage panels are on empty grass. The goblin and slime formerly beneath ARROW −1 are fully revealed. Party Archer, bow and airborne arrow remain visible. | Goblin, slime, Archer, main hero and Demon are identifiable. ARROW −1 and −2 are separate from actor silhouettes. No label covers a monster. Intentional sword contact remains. |
| 3 — fishing | Four blue/silver fish with tails and eyes form a staggered ground pile to the hero's right, clear of cape, rod, water, bobber and ripples. +1 Fish sits immediately above the pile. Hero stays right-facing-left; no airborne fish. Each fish is about 74px long. | All four fish remain countable, approximately 30px long each; pile and label are distinct from hero/water. Rod, line, bobber and ripples remain clear. |
| 4 — cooking/title | Two large rabbits have visible ears, eyes, bodies and tails; the selected full silhouette including outline/contact shadow is about 53px high. They are clear of the three deer, cooking hero, fire, title card and interaction panel. | About 20–21px high, recognizably rabbits rather than white dots. Three deer, fire, hero and full title/features remain readable. |

No new text/actor overlap, image-boundary tree clipping or other unresolved visual defect was found in the requested changes. HUDs overlay scenery as before; shot 1 is the explicitly protected approved image.

## Demon body measurement — no resize needed

Measured body from the head crest (excluding both horns) to feet, using the final JPEGs; shadows excluded. Approximate edge uncertainty is ±2–3px from antialiasing/pose.

| Shot | Body bounds y | Body height | Hero height | Body / hero | 512 corresponding heights |
| --- | --- | ---: | ---: | ---: | --- |
| 1 | 345–453 | 108px | 62px | 1.742× | about 43 / 24px |
| 2 | 410–574 | 164px | 93px | 1.763× | about 66 / 37px |

The roughly 2.3× earlier figure included the long horns. The body is not larger than twice the hero, so drawMonster's 1.8 multiplier is retained. Demon remains the largest creature with a clear name and HP bar. Tree/house and tree/hero measurements from the previous report remain unchanged.

## Tests and playtest

**72/72 system tests pass**, count unchanged; existing tests now cover label staging, four-fish pile, big-rabbit flags and resetting fishPile. No new test case was added.

The full browser check passes with **0 console/page errors**, including actual chief E dialogue, keyboard kills of three deer and two boars, quest completion/reward feedback, real keyboard gathering, building/repair, rain/relighting, audio, movement, inventory/tools, bosses, both victory paths, defeat and restart. Run-summary assertions still compare displayed values with live state. Defeat after hunting/gathering/building reports 15 gathered, one surviving player-built structure and 5/12 missions. The final lake and title captures also report zero errors. Replay checks now assert that both forest damage panels do not intersect any monster and that the lake pile and enlarged title rabbits exist.

These are browser-driven gameplay checks with deterministic placement/time fixtures, not a claim of an uninterrupted manual three-day playthrough. Visual checks above are direct inspection of the final 1280px images and 512px previews.

## Dossier and integrity

Fresh baseline measured in this session was 163,632 text bytes (the brief's estimate was 163,439). Final dossier text: **163,807 bytes**, **33 bytes below 163,840**. Combined runtime/test source is smaller by 460 bytes; vendor whole-line truncation packs a different tests.mjs tail, so final text length need not shrink by the source saving.

All **17 game/src/*.js modules are present in full, exact source**, not just filenames. Only tests.mjs tail lines are omitted by the vendor cap. Raw keys exactly **cover, images, schema, text**. Fresh MAKEFUN_OUTPUT_DIR build into `.village-check/defect-final` compares byte-identically with out/dossier.json; a direct raw buildDossier Uint8Array comparison also passes. No dossier post-processing. Output game and screenshot mirrors match.

Required content grep across game/src and main.ts returns zero matches. git diff --check passes. main.ts remains unchanged and differs from the kit starter. Protected .gitignore, owner.json and README are unchanged. All four screenshots are 1280 × 720 and <=262,144 bytes:

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| 1-day.jpg | 214,199 | `93426ed90d331a853e8dcbc2c727f957a4ca968f2211d6ff935ff776108d5d7d` |
| 2-night.jpg | 186,215 | `d7c6c0da2437fc2506be3be75c2eb72ee7d2f2f98050cfcf6ecc3a8936b3ad1a` |
| 3-build.jpg | 168,711 | `f57547721ec3ead8b9c17d0161cfa77c9885e03e988f53fba907071d94017d13` |
| 4-title.jpg | 174,018 | `0555e6aa8239d556872745ec19140524b8675e6b78ea32a4671c8287352fb5c7` |

Known limits: visual assurance is bounded to the inspected images and exercised gameplay paths; it cannot prove absence of every possible runtime bug. No unresolved instance of the three reported visual defects remains. The dossier has little spare text budget, but every gameplay module is intact. Enlarged rabbits intentionally prioritize screenshot readability under the explicit exception.
