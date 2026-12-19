# Amphora Flight sounds

These are trimmed, optimised copies of 11 sound files the owner supplied (Final Sound Effects pass, December 2026).
They are bundled with the game so it works offline. The original downloads are kept on the developer's machine in
`audio/source-originals/` and are never published (that folder is in `.gitignore`).

**Licences are not yet confirmed.** Before the app is released, the owner must check each library's terms for use in
a commercial iOS app and for bundling. Zapsplat's standard licence asks free members to credit Zapsplat; the credit
line is under "Credits needed" below. The ESM, PM and GMA files are still to be matched against the owner's ZapSplat
Premium download records (APP_STORE.md, section 9).

Their embedded tags show the publishers:
- ESM is Epic Stock Media (the "Phantom Magic" and "Ancient Game" packs, 2016);
- PM is Phil Michalski, PMSFX ("Rocky Impacts", 2019, and "Rainy Day", 2020);
- GMA is Gamemaster Audio.

These tags show who made each sound. They do not show what licence it was downloaded under.

| Game file | Used for | Made from (original download) | Library |
|---|---|---|---|
| `flap.mp3` | Each accepted tap-to-flap | `zapsplat_animals_bird_flap_wings_short_on_ground_004_15038` | Zapsplat |
| `laurel.mp3` | Laurel wreath collected | `esm_magic_game_time_chime_ding_2_…` | ESM (to confirm) |
| `pillar-hit.mp3` | Crash into a pillar | `pm_ri_source_89_rocks_impact_hit_single_stone` | PM (library name to confirm) |
| `stone-gate.mp3` | Each moving gate as it approaches (from 200) | `zapsplat_foley_stone_slab_movement_slide_scrape_…_111135` (−5 semitones, softened, thud added from the rocks impact) | Zapsplat + PM |
| `meteor-whoosh.mp3` | An ordinary meteor passing (from 250) | `zapsplat_sound_design_whoosh_meteorite_fireball_…_86753` (whoosh part) | Zapsplat |
| `meteor-whoosh-final.mp3` | The Final Meteor at 299 (played slightly slower and lower) | same file, fuller whoosh with more low end | Zapsplat |
| `meteor-impact.mp3` | Only when a meteor hits Pegasus | same file, impact part | Zapsplat |
| `choir-immortality.mp3` | Once, on reaching 300 | `zapsplat_sound_design_cinematic_choir_ahh_warm_positive_angelic_114253` | Zapsplat |
| `thunder-distant-a.mp3`, `thunder-distant-b.mp3` | Far-off rumbles from 150, and most lightning strikes | `PM_4_Thunder_Isolated_Distant_Low_Rumble_ORTF_PCMD100` | PM (to confirm) |
| `thunder-close.mp3` | An occasional stronger strike (never twice within 25 s, never over a meteor warning) | `zapsplat_nature_thunder_crack_loud_close_002_79720` (peak softened) | Zapsplat |
| `rain-loop.mp3` | Rain from 150, fading out at Olympus (300) | `gma_rain_light_hard_surface_loop_01_748` (crossfaded for a seamless loop) | GMA (to confirm) |
| `wind-gust.mp3` | Divine Winds at 50 | `zapsplat_nature_wind_cold_high_altitude_gusty_mountains_97992` | Zapsplat |
| `artefact.mp3` | Artefact unlocked (one cue for several; held until the game-over summary) | `esm_ancient_game_magic_heal_spell_…` | ESM |

## Music

| Game file | Used for | Made from (original download) | Source |
|---|---|---|---|
| `music-hestias-shrine.mp3` | The home screen and the screens opened from it (Stables, Treasury, Records, Settings). Fades out when a flight starts and carries on from the same place afterwards. Its own Music slider in Settings. | `Town - Hestias Shrine.m4a` (2:00, AAC), re-encoded to 128 kbit/s stereo MP3 with the tags removed | "Hestia's Shrine", Joel Steudler, Gods Of Yore Music Pack (2023), from the file's own tags |

Supplied by the owner on 19 December 2026. **Its licence is not yet confirmed**: before release, the owner must check
the pack's terms for use in a commercial iOS app, for the copy served with the web version, and for the credit wording.
The game currently credits it in Settings as "Music: Hestia's Shrine by Joel Steudler (Gods Of Yore Music Pack)".

Everything else (menu taps, wind and air beds, the bells and gong under the milestone announcements) is generated in
code by `js/audio.js` and needs no licence. If a recording fails to load, the game uses the built-in sound instead.

## Credits needed (draft, to confirm against each licence)

- Sound effects from Zapsplat (https://www.zapsplat.com)
- Music: "Hestia's Shrine" by Joel Steudler, Gods Of Yore Music Pack (wording to confirm against the pack's licence)
- Further sound effects from Epic Stock Media, PMSFX (Phil Michalski) and Gamemaster Audio (wording to confirm
  against each licence)

## Rebuilding

The clips were cut with ffmpeg (libmp3lame, 44.1 kHz; 96 kbit/s mono, 128 kbit/s stereo). The game also strips the
encoder's silent padding at load, so the rain loops cleanly and the flap starts at once.
