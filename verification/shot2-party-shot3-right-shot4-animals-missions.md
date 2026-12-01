# Six-fix verification

Session: `01a23087-b83c-7f53-a908-4268f60db9d1`. Continued/resumed the same session; no fork. Base: `290310d86ebbd63256ccc2c0bfbf54e7a46fc5b1`, branch master. Existing uncommitted work was inspected and retained. No push, submission or seal. The pre-existing untracked transcripts.tar.gz is excluded from the commit.

## Changes and visual inspection

All four final JPEGs and their actual 512 × 288 previews were opened and inspected after capture. Base village lamps, wall/gate battle, live residents and rain logic remain. All selected resource-tree x/y coordinates are regression-compared with a fresh seeded world.

| Shot | 1280 × 720 inspection | 512 × 288 inspection |
| --- | --- | --- |
| 1 — night village defense | Demon King stands clearly outside the right perimeter with a separate RAJA IBLIS HP bar; Alpha Wolf and bar remain. Six warm wooden houses, five safe villagers, wall Archer, airborne arrow/damage, ground Knight/sword hit, crowd outside, rain and extinguished fire remain. Boss bar moved left to avoid the Archer label. | Demon silhouette and both bars remain distinct; warm windows, wall Archer, sword hero and villagers can be distinguished. Small journal/body text is naturally fine at this size. |
| 2 — forest ambush | Six small monsters (three goblins, two skeletons, one slime), plus one Demon King. Main melee hero and party Archer are separated, with an airborne arrow and ARROW −1 hit label. HORDE counts seven including the boss. Three real selected trees, rocks/bushes and fallen timber; no village geometry. | Boss, both skeletons, three goblins, slime, main hero and Archer remain distinguishable. Arrow/damage label reads. No actor is hidden by a trunk; small enemy/hero attack silhouettes touch at the intentional melee contact. |
| 3 — lake fishing | Hero is on the east/right bank, faces left; BFS travel routes around water. Mirrored rod, curved line, bobber and concentric ripples all lead left over blue water. No airborne fish sprite. +1 Fish remains as feedback. No village geometry. | Large right-hand hero, rod, bobber, ripples and lake remain clear. Water intentionally continues beyond the left/bottom frame. |
| 4 — wilderness cooking/title | Real cooking, skewer, lit built campfire, title/features with 12 quests, three deer and two rabbits. Animals are separated from hero/fire/title. No village geometry; minimap still depicts the world. | Hero/fire and three deer remain readable. Two rabbits remain visible but deliberately small. Title/features stay separated from the action. |

No tree is cut by the image boundary. HUD/title overlays can occlude parts of scenery, as overlays normally do. To satisfy close-up scale without moving real trees, closeTrees replay rendering uses 0.68 tree scale; normal gameplay, village shot and lake shot retain native scale.

## Pixel measurements

Selected bounds are recorded in shot-measurements.json and checked with annotated diagnostic images. Values are rendered silhouette bounds, approximately ±3 px due to JPEG edges, shadows, poses and antlers; ratios are pixel divisions, not physical-world measurements. 512 values use corresponding rounded preview coordinates.

| Shot / comparison | 1280 px heights / ratio | 512 px heights / ratio |
| --- | --- | --- |
| Village tree / house | 338 / 111 = 3.045× | 135 / 45 = 3.000× |
| Village Demon / Knight | 143 / 62 = 2.306× | 58 / 24 = 2.417× |
| Forest tree / hero | 341 / 93 = 3.667× | 136 / 37 = 3.676× |
| Forest Demon / hero | 220 / 93 = 2.366× | 88 / 37 = 2.378× |
| Lake hero | 271 px | 108 px |
| Campsite tree / hero | 380 / 103 = 3.689× | 152 / 41 = 3.707× |
| Campsite deer / hero | 82 / 103 = 0.796× | 32 / 41 = 0.780× |
| Campsite rabbit / hero | 24 / 103 = 0.233× | 10 / 41 = 0.244× |

Wilderness shots have no houses, so a tree/house measurement there would be invented. Boss horns and deer antlers contribute to silhouette heights.

## Gameplay and run-summary verification

`node game/tests.mjs`: **72/72 pass**, including all 71 prior tests updated for 12 quests and replay changes, plus a chief/hunting end-to-end regression. Checks cover real actions, rewards awarded once, deer recovery/reset, two initial boars, protected residents, concrete, collisions, rain/relight, fishing/cooking, jobs/classes, drafts/tools, inventory, wildlife/footprints, combat, boss abilities, both victory paths and defeat/restart.

`node verification/browser-check.cjs`: **0 console errors, 0 page errors**, final run passed. Real keyboard/mouse controls exercised movement, gathering, pause/restart, audio with measured nonzero PCM, build/repair, menus/tools, all hero cards/jobs, boss bar/summon/slam, rain/extinguish/relight, chief dialogue and hunts. Fixtures position actors, accelerate time and provide deterministic encounters; this was not an uninterrupted three-day manual playthrough.

Chief is a separately rendered entity, never a sixth protected villager. E dialogue mentions protecting five villagers, hunting three deer/two boars and the Alpha Wolf. Keyboard Space kills three real deer and two real boars; counters become 3/3 and 2/2, meat drops, score rises and quest events appear. Completed quest rewards do not repeat.

Both end modals were opened at 1280 and 512. Browser assertions compare every displayed run-summary row against the current state, including score + floor(elapsed), day, built structures, resources, monster kills, living villagers and completed missions. True victory was reached by damaging the real Demon King to death. The later defeat is actual starvation after keyboard gathering and hunting plus real campfire placement: **15 gathered, 1 structure, 5/12 missions, 5/5 villagers**, all matching the journal/current run. Victory fixture showed **1 monster slain, 3/12 missions, 5/5 villagers**. Restart resets counters.

Semantics: Structures built counts currently surviving player-built structures (builtAt > 0), excludes the initial settlement and destroyed buildings. Days survived displays the existing day index (1–3), not completed 24-hour periods. These match the requested existing counters. Missions remain in the journal; no extra active-mission HUD was added.

## Output and budget audit

Fresh `MAKEFUN_OUTPUT_DIR=out node main.ts` and a second fresh build into `.village-check/dossier-final` compare byte-for-byte using cmp. A direct raw buildDossier Uint8Array comparison against out/dossier.json also passes byte-for-byte. Dossier keys are exactly **cover, images, schema, text**. Text: **163,632 bytes**, **208 bytes below 163,840**. Every one of the **17 game/src/*.js files is present as its full exact source string**, not merely a filename. Only the tests.mjs tail is omitted by the vendor's deterministic truncation. No gameplay module is cut.

Combined game/src/*.js + tests.mjs source is **1,826 bytes smaller than HEAD**, funding features by removing comments, trimming indentation and reusing existing art/rules. Dossier packing leaves text 31 bytes above the earlier reported 163,601-byte baseline, despite the smaller source; it remains under cap, with only test-tail truncation. main.ts retains raw buildDossier output and differs from the kit starter; its authored header now says twelve quests.

Content grep for all prohibited terms across game/src and main.ts returns zero matches. git diff --check passes. game and screenshot output mirrors match their sources. No new runtime module or external dependency was added.

All final screenshots are exactly 1280 × 720 and at most 262,144 bytes:

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| 1-day.jpg | 214,199 | `93426ed90d331a853e8dcbc2c727f957a4ca968f2211d6ff935ff776108d5d7d` |
| 2-night.jpg | 184,737 | `c79cd7110668290210950205fe3e7e498797ab6cc372b8aaf7f8fc29cafabb42` |
| 3-build.jpg | 164,892 | `f0a5b34fae1864187ff02af4a0e21153350078291d3c15d67816f84163775932` |
| 4-title.jpg | 173,160 | `6fbdc4279856534ecba76a8838c79ed1b9f00ef40d0cd6374bee388f0a10058a` |

The previews and this report supplement the four final screenshots. Historical lamp/location reports describe previous commits and are superseded here. Honest limits: the browser uses deterministic fixtures rather than a fully manual long run; small journal text and rabbits are necessarily small at 512px; Demon horn-inclusive height is about 2.3× hero rather than exactly 2×. No known console/page failures remain.
