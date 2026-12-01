# Held item / tool panel / hotbar verification

Base: 3caf686f572b4ad554b6f3b6ab83055c52c20480, master.
Session: 01a23087-b83c-7f53-a908-4268f60db9d1, resumed in place; no fork.

## Changes

The renderer accepts a replay toolLabel override. Combat replays select no hotbar slot and label the sword; lake/title replays select FISH and label their rod/skewer. Reset clears the override so regular gameplay retains its normal axe-tier label. Non-shot weather/repair/utility/action messages were shortened with their instructions retained. Runtime sources combined are 2 bytes smaller than HEAD. No actor, camera, activity, sprite, toast visible in a shot, or other HUD copy changed.

## Visual inspection

Viewed every new JPEG at native 1280×720 and its 512×288 preview.

| Shot | Held item | Tool panel | Highlight | Result at both sizes |
|---|---|---|---|---|
| 1 village night | Sword | SWORD | None, selected=-1 | Consistent; house lamps, Knight, wall Archer, bosses and villagers preserved. |
| 2 forest | Sword | SWORD | None, selected=-1 | Consistent; party Archer, airborne arrow, labels and monsters preserved. |
| 3 lake | Fishing rod | FISHING ROD | FISH, selected=6 | Consistent; rod, line, bobber, ripples and four ground fish preserved. |
| 4 campfire | Fish skewer | FISH SKEWER | ROAST FISH, selected=6 | Consistent; fire, title, deer and enlarged rabbits preserved. |

The automated browser verification first rendered the HEAD modules through request interception. Every baseline JPEG matched its committed HEAD screenshot byte-for-byte. New replay state then matched the complete baseline state after removing only toolLabel and normalizing selected. Lossless PNG comparison found zero changed pixels outside the tool-label region (1010,144)-(1259,174) and the AXE/FISH hotbar cells (679,641)-(835,705). This proves staging and all other rendered content are unchanged; JPEG recompression can introduce local block differences. No new overlap observed. Small secondary HUD copy remains small at 512px, as in the approved baseline.

## Validation

- Existing system suite: 72/72 passed; no test-count change.
- Dedicated held-item browser assertions: all four drawn panel labels and selections passed; reset clears override; normal gameplay displays WOOD AXE; zero browser errors.
- Full browser playtest passed with zero console/page errors: movement, footprints, audio/mute, crafting/tools/chest, dawn drafts, rain/relighting, minimap, walls/repair/breach, villagers, five hero selections, Demon King, victory/defeat summaries, restart, chief dialogue, real keyboard kills for 3 deer and 2 boars, both hunting quest rewards, and all four replays. An initial run lost its local server late in verification; the entire browser check was rerun successfully.
- Fresh MAKEFUN_OUTPUT_DIR build compared with out/dossier.json: byte-identical. Direct buildDossier bytes also checked.
- Raw dossier keys exactly cover, images, schema, text.
- Final dossier text: 163,805 UTF-8 bytes (35 bytes below 163,840). All 17 game/src/*.js module contents appear in full; only the vendor-limited tests.mjs tail is truncated.
- No matches for the prohibited content terms in game/src/ or main.ts.
- main.ts remains different from kit starter and uses raw buildDossier output.
- Four JPEGs are 1280×720: 213,706 / 185,701 / 168,960 / 174,165 bytes, all below 262,144.
- git diff --check passed.

Pre-existing untracked 512px copies were moved from screenshots/ to ignored .village-check/held-item-existing-previews/ so they cannot violate the four-image build cap. The pre-existing transcripts.tar.gz is excluded from the commit. No push, submission or sealing performed.
