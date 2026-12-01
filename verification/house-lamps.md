> Historical verification of the prior build; superseded by shot2-party-shot3-right-shot4-animals-missions.md.

# Night house lamp verification

Session 01a23087-b83c-7f53-a908-4268f60db9d1; continuation of the existing session.

The renderer adds 284 net bytes. All six houses receive warm window fill, small radial halos and flattened porch/ground glows when nightAmount(time) > .5. Local lighting-mask openings keep the lamp glow visible through night shading. Indoor lamps are independent of rain; the campfire rules are unchanged. Staging is unchanged.

Viewed the final shot 1 at 1280 × 720 and 512 × 288: all six houses read as warmly occupied, the glow stays local, and the archer, sword hero, monsters, villagers, rain and HUD remain clear. The campfire remains out. No new text or text overlap. Shot 1 is 207125 bytes; all four JPEGs retain 1280 × 720 dimensions and meet the 256 KiB cap. Shots 2–4 compare byte-for-byte with the pre-fix commit.

71/71 system tests pass. Browser interaction checks report zero page/console errors. Fresh MAKEFUN_OUTPUT_DIR=/tmp/dossier-lampcheck output compares byte-for-byte with out/dossier.json. Raw keys are cover, images, schema, text. Text is 163795 bytes, 45 below the cap, and all game/src/*.js modules are included in full. Content audit passes. main.ts is unchanged and differs from the kit starter/main.ts. No gameplay or screenshot-staging changes beyond house lighting.

Caveat: dossier text has only 45 bytes of remaining headroom; future source additions must recheck module coverage and size.
