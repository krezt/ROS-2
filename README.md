# Stage 25AS — Fantasy audio & ranged kiting

Approved combat audio and music from the December auditions, plus targeted ranged movement changes.

- **Combat SFX:** C1/C2/C3 physical contact, C5 shield block, C7 critical shock (the selected vocal reaction; no C6/C8), C9 the previously approved A9 magical impact. All D1–D11 effects retained: subtle general cast, personal/team blessing, personal/team heal, hostile debuff, control, utility, dispel, major revival. **D8, D9 and D10 are provisional** and scheduled for future sound design. No old class humming voices, old impact bank, Nightfall, or rejected C4/C6/C8 in the active bank. Routine miss/dodge/pre-hit/KO animations no longer trigger old sound effects; the existing interface selection sound is retained. Critical feedback replaces normal contact. Mass cues retain replay deduplication, and audio is presentation-only.
- **Music:** menus/draft alternate Lanterns of the Vale (M1) and Moonlit Sanctuary (M3); combat alternates Ashen Citadel (M2) and Embers of Resolve (M4). All four original audition MP3s are included byte-for-byte. Music starts on a user gesture, rotates independently of replay, and uses the existing independent music volume/mute. End-of-match returns to menu music. The original sources and MIDI files are in the separate audio audition pack. Attribution notices: `docs/audio/`.
- **Archer:** ordinary Attack retreats one legal square before a cadence-eligible shot when possible, keeping the target inside Range 6. Uses the existing movement and attack resources; Snipe's three pre-shot retreat steps and Cover Fire are unchanged.
- **Mystic:** direct-away kite remains the first choice. If trapped near his selected melee threat without a legal outward step, a deterministic orthogonal search finds a reachable farther destination, permitting an inward step to create an exit. The committed route survives subsequent ordinary/counter opportunities within the round, so Mystic does not immediately reverse the escape setup. It cannot pass through occupied cells, gain free movement, ignore root/stun, or guarantee escape from a faster pursuer. The same planner is shared by throwing-dagger ordinary attacks and counters.
- No direct changes to damage, health, Quickness, attacks, weapon ranges, cast timings, team VFX, previous English/French UI, draft profiles or disabled-mode restrictions. Ranged movement is an intentional tactical balance change. Ruleset version now `ros2-direct-stats-2.3`; update both multiplayer coordinator and client together so mixed rulesets do not desynchronize.
- Baseline vs fixed in seeded attack-only internal simulations: Mystic (0,0) vs Warrior (1,1) previously made no ordinary retreat moves (held enemy); now distance follows 2 → 1 → 2 → 3 → 4 and continues to 10. Against actively attacking Warrior, Mystic follows the route and establishes distance 5 during the round. Archer (4,4) vs Warrior (4,5) previously stayed put; now reaches distance 6. Public 1v1 remains disabled.
- Validation: 736/736 automated tests passed, including active pursuit/counter reproduction, deterministic escape, resource and range restrictions, unchanged Snipe/Cover Fire, all approved audio mappings, and soundtrack rotation. Real-device sound mixing and playtesting remain necessary.

**Installation:** extract the full build into a new directory, or overlay the Stage 25AS patch on Stage 25AR. For the patch, replace `client/assets/sfx/` with the folder in the patch (it contains the entire new approved bank including the interface sound). Previous unused SFX otherwise remain inert but waste space. Do not run the historical 25AP/25AQ SFX generation scripts over the new assets. The full game archive omits only the old root-level test132/testbig and Barbarian validation preview images to fit the download size; no runtime sprites or source sprite sheets are omitted. Keep your prior project archive for those optional previews. Run `npm test`, `npm run client`, and deploy the updated coordinator as applicable.

# Stage 25AR — Streamlined draft profiles

Small client-only follow-up to Stage 25AQ. The default Simple draft view is now designed for quick comparison instead of per-ability inspection.

- Each compact card shows the existing champion portrait, localized name, a two-word playstyle, HP, Quickness and available starting swings, plus one larger pie chart. No ability names, proc percentages, proc badges, secondary-effect dots or per-ability rows.
- The shared bilingual legend identifies six categories: **Attacks** (standard/basic attacks and direct non-spell offensive abilities), **Damage spells** (offensive spells), **Buffs & heals** (including protection and cleanse), **Control**, **Debuffs**, and **Utility**. Every playable ability is assigned to one category by its existing primary tactical purpose. Hybrids are not double-counted. For example, Plague is an offensive spell and Plague Detonation retains its utility classification. Each colour forms a single contiguous sector; no per-ability gaps or proc shading. This is kit composition, not damage output, proc strength, or an assessment of a champion's power.
- All twelve classes have hand-authored EN/FR two-word playstyles. Pie category counts are available in a localized hover tooltip and accessible summary without adding clutter to the visible cards. Stats are unchanged; the layout continues to adapt from four columns to three, two and one according to viewport width.
- Classic draft descriptions, local and network pick/ban behaviour, combat ability cards, all audio/VFX, rules, balance, server files and game data remain unchanged.
- Validation: 730/730 tests passed, including draft classification for all 72 playable abilities, exact sector weights, order independence, role translations, three base roster stats, compact card structure, and existing pick/ban wiring. Real-device layout checks on iPad/Chromebook remain recommended.

# Stage 25AQ — Eerie soundscape

Presentation-only follow-up to Stage 25AP: a more visceral and atmospheric audio update.

- Replaced the ringing blade hits and shield clangs with three damped slash variants, deeper blunt/body thuds and a muted shield block. Three distinct critical-hit clips combine weight, cutting friction and a short breathy gasp; a critical still replaces the ordinary hit. Knockouts have a restrained breath/exertion tail.
- Twelve distinct champion casting voices are original synthesized, non-verbal OH/AH/MM timbres: deep ritual vocals for Warrior, Barbarian, Monk and Paladin; stealthy breath for Rogue, Archer and Shinobi; spectral voices for Cleric, Mage, Necromancer, Mystic and Electromancer. Warhorn, Arcane Ward, Mental Breakdown and Plague retain dedicated signature cues, now with eerie layered vocals. Generic cast/buff/debuff/control, healing and revival are also refreshed. These are procedural formant-synthesized voices, not recordings of voice actors.
- **Nightfall** is an original 16-bar, 48-second looping lo-fi instrumental at 80 BPM: warm electric-piano chords, quiet bass, brushed percussion, distant pad and light record texture. No licensed music, samples or services are required. It starts after the first user gesture, loops in menus/drafts/combat and is not tied to replay speed or combat resets.
- The bilingual Audio menu now has a separate **Music volume / Volume de la musique** slider (25% default). Existing audio preferences migrate automatically; music can be set to zero without muting combat or interface sounds. Global mute/master affect all channels. The music source is independent of the eight combat/UI voices and cannot make replay wait.
- 42 compressed original SFX plus one stereo music file; the full sound bank can be rebuilt with `python tools/generate-stage25ap-sfx.py`, followed by `python tools/generate-stage25aq-soundscape.py` (NumPy, SciPy and FFmpeg are development-only). The optional `--audition PATH.mp3` produces the listening reel. Audition order: 2 slashes, blunt thud, shield block, 3 critical gasps, Monk, Barbarian, Cleric, Necromancer, Mystic, Electromancer, Warhorn, Arcane Ward, Plague, then 24 seconds of Nightfall.
- No changes to authoritative src/ or server/ files, combat rules, hit/critical calculations, initiative, targeting, balance, draft UI, VFX timing, network protocol or English/French gameplay content.
- Validation: 730/730 automated tests pass; all audio assets decode successfully with FFmpeg. Tests cover all playable champion cast routing, music preference migration, gesture gate, independent music gain, looping source and reset behaviour, plus previous replay regressions. Real-device listening and in-match mixing remain recommended.

Run `npm run client` and open `http://localhost:8080`. Tap/click once to enable audio, then use Audio → Music volume or Test combat sound. Run `npm test` for regression checks.

# Stage 25AP — Core combat audio

Presentation-only follow-up to Stage 25AO. This is the first audio implementation, using the approved original synthesized SFX direction; previous draft, bilingual and VFX improvements remain intact.

- 28 compressed original mono SFX (MP3, 44.1 kHz), including the eight approved audition samples: sword, shield block, critical, fireball, Warhorn, Arcane Ward, Spellbreak and Plague. The bank adds alternative sword/swing samples, arrow, blunt, miss, dodge, magic, poison tick, heal, cast, buff, debuff, control, interruption, KO, revival, electricity and interface selection.
- Presentation-only mapping from existing replay commands. Hits sound on actual damage (critical replaces normal hit); no hit sound on a miss. Fireball sounds exactly at the visual ground impact, even if the zone is empty. Cast resolutions sound once, not on declaration; echo resolutions are separate and broken ones use interruption. Individual team buffs do not each play another sound. Simultaneous damage/heal/status groups choose one representative cue, with additional same-family deduplication for mass resolutions.
- Web Audio mixer is non-blocking and uses user-gesture unlock (browser autoplay policy). Sounds are fetched in advance and decoded after the first gesture; playback never delays replay, and unsupported/blocked audio or missing sounds fail silently. The master output has compression, a maximum of eight concurrent voices, per-family throttles and priority (major effects and criticals can preempt routine hits). Modest left/right positioning and pitch/gain variability are presentation-only and do not consume gameplay RNG. Sound pitch/duration is not tied to initiative cycles or replay rate.
- Audio controls beside the language switch: saved mute, master (65% default), combat (85% default) and interface (45% default) levels, and a combat sound test. Labels are bilingual EN/FR. Sound stops on match reset. Interface selection click is a minimal early UI cue; full draft/result audio and individually authored sound design for every champion spell remain future stages.
- No authoritative src/ or server/ files, combat rules, RNG, balance, draft rules or network protocol changed. The local client dev server serves MP3 with the correct MIME type.
- SFX can be regenerated with `python tools/generate-stage25ap-sfx.py` (requires NumPy, SciPy and FFmpeg, only for development; game clients need no extra dependencies).
- Validation: 727/727 automated tests passed. Tests cover the assets, cue routing, mass ability deduplication, 4v4 replay, voice cap, volume persistence, audio errors, and unchanged command order. Actual browser audio and in-match mixing still need real-device playtesting.

Run `npm run client` and open `http://localhost:8080`. Use Audio → Test combat sound to audition, then play a round. Run `npm test` for regression checks.

# Stage 25AO — Competitive draft overview

Presentation-only follow-up to Stage 25AN. It includes the hybrid ability cards and longer major spell VFX from Stage 25AN.

- Draft has a **Simple / Classic** toggle beside Available Champions, with Simple the default on each page load. The player's selection persists for later drafts while the page is open.
- Simple presents each champion's six playable abilities in a six-slice pie; each slice is the same size and its main colour is the primary effect (damage/attack, control, buff/protection, healing, debuff or utility). Experimental, non-playable abilities are excluded. Lighter shades and a PROC label (with the trigger percentage where applicable) distinguish specific activation chances and on-hit effects, including guaranteed on-hit effects; generic crit/dodge and random damage amounts don't count. Small coloured dots indicate secondary effects without double-counting an ability.
- Champion portrait, name, base max HP, Quickness (initiative priority) and SW (starting basic attack/counter swing pool per round) are shown. Details and exact specific proc probabilities are available in the ability row's tooltip/accessibility text. Base stats are from the authoritative roster.
- The grid uses four columns on wide displays, three on typical landscape tablets, two on narrower tablets, and one on small phones; the pool scrolls independently. Classic retains the original portraits and class descriptions.
- Both modes work in local drafts, multiplayer picks and ban phases. Changing view or language does not change the draft state or send a draft pick/ban. All new labels and details support English and Canadian French. Search accepts English and French class names.
- No combat rules, balancing, RNG, initiative, draft pick order, AI decisions, network protocol or server files changed.
- Validation: 720/720 automated tests passed. New tests cover all 72 playable abilities, authoritative base stats, proc classification, equal pie slice weighting, bilingual cards and draft-handler wiring. Browser layout and multiplayer visual playtesting remain recommended.

Run `npm run client` and open `http://localhost:8080`. For automated tests, run `npm test`.

# Stage 25AN — Hybrid ability cards and major spell VFX

Presentation-only follow-up to Stage 25AM. No changes to authoritative combat, balance, RNG, initiative, server behaviour or targeting.

- Plague is classified as damage (solid red; Poison remains a secondary effect icon). Plague Detonation is primarily utility (blue), with a secondary damage tint (red).
- Genuine hybrid abilities use a subtle two- or three-colour gradient. Primary purpose stays on the left, secondary purpose(s) blend across the card. For example: Poison Bolt red/amber; Life Drain red/green; Meteor red/purple; Electrical Storm red/green/purple. Buffs, heals and cleanses share green. Standard Attack remains neutral; drawbacks and passive proc icons remain visible.
- Existing scope, friendly-fire, uses-remaining, availability, selection/focus and English/French labels are retained. The blend stays visible when hovered, selected or disabled.
- All successful team-wide abilities and spells, plus non-basic abilities with a base completion time of 4+ cycles, receive a distinct post-resolution focus beat. The actual affected champions receive lingering coloured rings, and a localized spell/effect banner below the grid summarizes the changes. No HP/status change is explicitly indicated when applicable.
- Team signature art lingers longer; the focus beat waits once per completed resolution, not per status or target. Normal attacks, movement and counterattack animations retain their previous speed; the existing VFX speed cap and replay setting are respected. Echoed resolutions are individually highlighted, while failed/interrupted resolutions do not receive a success pulse.
- At the default 0.50× movement replay setting (0.33× VFX cap), the minimum added focus is about 1.1 s for ordinary team effects, 1.4 s for team effects with 4+ base cycles, and 0.8 s for other 4+ cycle abilities. A minimum total visual window can extend unusually quick resolutions. These are presentation times only, never combat-cycle delays.
- Validation: 715/715 automated tests passed. Includes new regression coverage for hybrid palettes, real multi-cast team opening, target/status accuracy, bilingual focus, echo/fizzle handling, unmodified replay command order, and focus tween cleanup. Live browser and multiplayer visual playtesting are still recommended.

Run `npm run client` and open `http://localhost:8080`. For automated tests, run `npm test`.

# Stage 25AM — Tactical ability cards

A presentation-only update based on the playable Stage 25AL archive. The 72 playable abilities have been reviewed individually. The deterministic combat engine, roster, RNG, server protocol and balance values are unchanged.

- Subtle primary colours: neutral standard attacks, red damage, purple crowd control, green buff/heal/cleanse, amber debuffs and blue utility.
- Secondary effects have independently coloured line icons and text labels, including passive procs, conditional control, poison, dispel, protection and movement.
- Distinct scope badges: self, one ally/enemy/any unit, KO'd ally, all allies/enemies, mixed teams, aimed area (with dimensions and enemy-only distinction), distributed attacks and chain effects.
- Friendly-fire warnings appear on Fireball, Volley and Chain Lightning; Piercing Light is enemy-only. Electrical Storm damages enemies and heals allies; Cover Fire distributes shots over living enemies.
- Limited-use badges read actual remaining uses; depleted abilities remain disabled. Selected and keyboard-focused states are distinct from colour coding.
- All new card labels, descriptions, scope badges, warnings, use counts and accessibility labels support English and Canadian French. Existing Stage 25AL localization remains a preview outside the new cards.
- No game modes, combat values or server behaviour were changed in this UI patch.
- Validation: 710/710 tests passing, including six new tactical card tests for roster coverage, classification, scope, warning, charge and DOM/language-switch integration. Live browser layout and multiplayer playtesting remain outstanding (a browser executable was unavailable in the build environment).

Run `npm run client` and open `http://localhost:8080`. For automated tests, run `npm test`.

# Stage 25AL — English / Canadian French localization preview

Based on the playable Stage 25AK proc-log-completeness archive. The separate 3D conversion package was not merged. No authoritative src/ or server/ files were changed.

- English / Français control in the upper-right header; local language preference is saved in browser storage. Language can be changed without restarting the match.
- French catalogue covers champion names, playable ability labels, ability notes and roster identities, major menus, draft, rankings, combat log phrases, status labels/tooltips, and Phaser overhead callouts (including miss, dodge, resist, block, interrupt and fizzle).
- Existing identifiers, numeric values, event digests, networking and chat text remain canonical; chat messages are not machine translated.
- This is a localization preview, not a certified complete translation: rare dynamic errors, diagnostic log strings, some runtime sentences, grammar and French layout still require a native-browser QA pass. The current translation layer uses a phrase catalogue and dynamic phrase matching.
- `npm test` passed 704/704 tests, including three localization tests. No interactive multiplayer/browser QA was performed.
- Run `npm run client`, then open `http://localhost:8080`.

## Stage 25AK — Complete Proc Narration Polish

Stage 25AK is a combat-log/presentation-only follow-up to Stage 25AJ. Gameplay mechanics, balance values, RNG, networking, VFX timing, AI, spectator mode and authoritative combat rules are unchanged.

- **Every current passive/basic proc is explicitly represented in the concise player log:** Cleric **Prayer Mend**, Mage **Arc Shock**, Monk **Opening**, Necromancer **Life Drip**, Mystic **Guard Falter**, Paladin **Resolve**, and Electromancer **Lightning Bolt**.
- **Zero-effective heal procs no longer disappear:** if Prayer Mend fires while Cleric is already at full HP, the log still tells the player that Prayer Mend proc'd.
- **Bleed-blocked healing procs remain visible:** the proc is named even when Bleed prevents the healing portion.
- **Arc Shock proc identity is recovered presentation-side from the basic-attack context**, including when a Ward blocks the Stun. This does not add presentation metadata to authoritative combat events or alter deterministic hashes.
- **Guard Falter is summarized as one proc line** communicating both DEF Down and RES Down instead of exposing two separate internal status applications.
- **Proc criticals are associated with the exact passive damage event**, including proc systems whose CRIT event is emitted after the DAMAGE event; yellow critical damage-number presentation remains correct.
- **Detailed mode remains authoritative/diagnostic** and unchanged in purpose.
- Full automated suite: **701/701 passing**.

## Stage 25AJ — Resolution-Timed Player Combat Log Polish

Stage 25AJ is presentation-only. It preserves Stage 25AI gameplay, balance, VFX, spectator mode, replay timing and deterministic networking while further simplifying the default player-facing combat log.

- **Resolution-timed narration:** simple mode no longer prints round-start action declarations. Spells/abilities appear when they actually resolve, so the log follows what the replay is showing rather than announcing future outcomes.
- **Compound actions summarized:** multi-effect setup abilities use one human-readable line instead of exposing each internal status application. For example, Rampage reads: `Barbarian uses Rampage. Barbarian becomes more aggressive and vulnerable to attacks.`
- **Control outcomes combined:** control spells resolve as concise outcome lines such as `Mystic casts Stun on Mage — Mage resists!` or a successful application with its duration.
- **Individual attacks preserved:** every hit, miss, dodge, counter, proc and KO remains separately visible in authoritative order.
- **Exact Chain Lightning crits:** a CRIT is now associated with the exact matching damage event, so one critical bounce no longer makes the entire chain appear critical (and normal opening bounces no longer hide later crits).
- **Crit overhead cleanup:** the separate overhead `CRIT!` word is removed. The actual damage number turns **gold/yellow** on the exact critical hit. The authoritative CRIT event is still retained for the Detailed log.
- **Detailed mode unchanged in purpose:** cycle ids, unit ids, declarations, CRIT events, mitigation, status bookkeeping, network messages and hashes remain available through **DETAILED**.
- **No mechanics changed.**
- Full automated suite: **696/696 passing**.


## Stage 25AI — Per-Attack Player Combat Log

Stage 25AI keeps the concise player-facing combat log from Stage 25AH, but restores one visible log line for every individual attack result. Every landed hit, crit, miss, dodge and counter result is shown in authoritative event order so priority-cycle interleaving remains readable. Network/debug bookkeeping, redundant cast-complete messages, routine buff spam, and other low-value diagnostic noise remain hidden unless **DETAILED** is checked.

# Realm of Shinobi 2.0 — Stage 25AH

Stage 25AH preserves the complete Stage 25AG gameplay, spectator mode, replay timing split, VFX, balance and deterministic multiplayer behavior while replacing the debug-heavy default Combat Log with a concise player-facing presentation.

- **Concise by default:** cycle coordinates, internal unit ids, network handshakes, package seeds/hashes, `action completes`, spell-resolution bookkeeping, routine buff spam, routine expirations and Poison-decay bookkeeping are hidden from the normal player log.
- **Action-first language:** important declarations read naturally (for example `Mystic casts Stun on Mage.`), followed by meaningful outcomes such as `Mage resists Stun!`.
- **Multi-hit aggregation:** repeated weapon swings are summarized into one result showing hits, total damage, crits, dodges and misses instead of one line per swing. Counters are similarly condensed.
- **Useful status reporting:** control/debuff applications, Poison added, cleanses/dispels, wards, interrupts, KOs, healing and status-tick damage remain visible; predictable internal buff/status bookkeeping is suppressed.
- **Optional `DETAILED` checkbox:** instantly switches the whole retained log history back to the original diagnostic format with cycle numbers, unit ids, mitigation, network messages, hashes and full status bookkeeping. Switching back restores the concise view.
- **No simulation/network rule changes:** the upgrade is presentation-only and does not alter authoritative events, hashes, replay order, AI, balance, VFX timing or multiplayer behavior.
- Full automated suite: **693/693 passing**.

# Realm of Shinobi 2.0 — Stage 25AG

Stage 25AG preserves Stage 25AF spectator/replay timing and the Stage 25AE balance overhaul while fixing Shieldwall interception for ranged physical weapon hits and adding the requested Snipe/Shift/War Cry refinements.

- **Shieldwall:** its five redirects now intercept physical weapon hits regardless of melee/ranged weapon mode, so Mystic throwing daggers are correctly intercepted. The 10% team Physical Shield remains unchanged.
- **Shift reactions:** Shift now reacts to ordinary melee hits, Mystic throwing-dagger hits, and Archer Snipe hits. Other ranged attacks do not automatically trigger it.
- **Snipe:** Range **8→10**; base multiplier **225%→210%** so max-range scaling remains exactly equivalent (315% weapon scalar at the old/new maximum); before the first shot Archer attempts to retreat up to **3 squares** while staying within Range 10.
- **Arcane Surge:** Mage now receives Shift for a deterministic **1–2 rounds, 50/50**, in addition to DEF Up and SDM Up.
- **War Cry:** Barbarian additionally heals itself for a random **10–15% max HP** while retaining 75–100 magical team pressure and DEF Down.
- **Spectator discovery:** ongoing spectatable Casual and Ranked matches are exposed with **SPECTATE** buttons from either 2P lobby; the Stage 25AF late-join reconstruction and spectator chat/read-only rules remain intact.
- Full automated suite: **690/690 passing**.

# Realm of Shinobi 2.0 — Stage 25AF

Stage 25AF preserves the complete Stage 25AE balance overhaul and Stage 25AD Rogue VFX while fixing RES Down presentation, separating movement/melee replay timing from slower cast/VFX timing, and adding read-only live spectator mode with room chat.

- **RES Down UI fix:** `res_down` is classified and displayed as a negative/red debuff in champion inspection instead of a positive/green status.
- **Replay timing split:** default replay is now **0.50× for movement/melee/basic-attack presentation**, while **casts and ability VFX use an effective 0.33×** when 0.50× is selected. Selecting 0.25× or 0.33× slows both categories naturally. Combat simulation timing remains unchanged.
- **Spectator mode:** ongoing rooms expose **SPECTATE**; spectators can join mid-match, reconstruct confirmed rounds deterministically, receive subsequent round packages/confirmations live, inspect the battlefield/log, and participate in room chat. Spectators cannot submit actions, timeouts, draw/rematch commands, draft actions, or any other gameplay authority.
- Spectator disconnects do not affect the two-player match; player disconnect behavior remains authoritative and unchanged.
- Full automated suite: **684/684 passing**.

Stage 25AE preserves the Stage 25AD Rogue VFX update, Stage 25Z Tactical AI, Stage 25AA counter safeguards, and the existing multiplayer/ranked architecture while applying the latest roster-wide balance pass.

- New base HP: Warrior **2450**, Barbarian **2250**, Rogue **1850**, Cleric **1900**, Mage **1750**, Paladin **1900**, Archer **1800**, Monk **1800**, Necromancer **1800**, Mystic **1700**, Shinobi **1750**, Electromancer **1750**.
- Physical dodge now rounds **up to the nearest whole percentage point**. Blind physical whiff chance is **40%** globally.
- Warrior: Shieldwall physical shield **10%**; Dig In physical shield **15% for 2 rounds**, stackable to two layers, while retaining its 20% max-HP heal/DEF Up.
- Barbarian: weapon **80–110**; Bloodlust suppresses counters so SW stays committed to the chosen target; Smashing Blows = **5 swings at 125%**, **10% Stun/hit**; Rend = **4 swings at 125%** with 25% multiplicative DEF shred/hit; War Cry **75–100**; Rampage self DEF Down lasts **4 rounds**.
- Rogue: total basic crit **15%**; Shadowstep lasts **4 rounds**; Smoke Bomb heals **15–25% max HP** and blinds enemies at the global 40% whiff rate.
- Cleric: Prayer Mend **85–215** at 15%/successful hit; Defensive Aura heals **35–55% max HP** and grants DEF Up + RES Up for **3 rounds**; Guardian Angel Divine Shield **50%**.
- Mage: Arcane Ward Magic Shield **30%**; Fireball **200–400** magical in its 5×5 true-friendly-fire area.
- Paladin: Resolve lasts **3 rounds**; Shield Bash is one **400% proactive bash** with a **10% physical shield** and two counter resources; Divine Shield **50%**. Judgment remains **350% total damage against afflicted targets** from Stage 25AD.
- Archer: **6 SW**, weapon **80–150**, normal Attack = **100% weapon damage**; Ranger's Focus takes **2 cycles** and initially heals **10% max HP**; Cover Fire = **4 shots**; Volley = **150–350** at **4 cycles**; Snipe = **225% base weapon damage**, Range 8, +5% damage per square.
- Monk: Second Wind restores **20% max HP per round for 3 rounds** and grants DEF Up for 3 rounds in addition to its cleanse/hard-control bypass.
- Necromancer: Poison Bolt gets **+25% ability crit** and adds Poison equal to **100% of actual damage dealt**; Plague applies **100–180 Poison** per enemy.
- Mystic: Guard Falter is **15% per successful basic hit** and now applies both DEF Down and RES Down for **3 rounds**; Premonition additionally grants the whole team **+5 percentage points physical dodge for 3 rounds**.
- Electromancer: weapon **20–40**; Lightning Bolt proc retains 30% proc chance and now has **25% RES penetration** with **15% total crit**; Chain Lightning is **200–300**, and a champion may be hit up to **twice per chain** but never on two consecutive links.
- Basic passive proc rolls remain **uncapped per round**.
- Stage 25AD Rogue ability VFX remain integrated and cleanly cut; all earlier presentation/network functionality is preserved.

Stage 25V preserves the Stage 25U durable Ranked/Supabase persistence system and Stage 25T portrait draft polish, while adding startup/lifecycle and Monk quality-of-life changes.

- No match auto-starts when the client loads; players explicitly choose a mode from the top bar.
- Match state/timers/action UI/combat log are cleaned before every new match or rematch.
- 2P chat can be collapsed/expanded without removing the chat tab or unread indicator.
- Monk Counterstance uses the free-counter + 2-square pursuit hybrid profile and grants +5 Movement for its 3-round duration.
- Second Wind explicitly reports its 10% max-HP Regen and current Monk per-round amount in the ability details.
- Ranked persistence behavior remains Stage 25U.


Stage 25U preserves all Stage 25T gameplay/visual content and fixes the hosted Ranked persistence path: modern Supabase secret-key authentication, verified read-after-write persistence, fail-closed Ranked on hosted ephemeral storage, and an in-game Ranked storage health indicator. See `server/README.md` for deployment details.

This build extends the Stage 25P 2P Ranked ladder with **independent ratings and ranks for every team size** plus persistent **champion win-rate analytics by format**. Ranked rooms continue to use the same synchronized draft, deterministic round confirmation, replay synchronization, chat, disconnect handling, and verified match-result agreement.

## Stage 25Q additions

- Independent **Elo rating and ladder rank** for 1v1, 2v2, 3v3, 4v4, and 5v5.
- Rating pools do not bleed across formats: a 3v3 result changes only 3v3 ratings.
- Elo settings are exposed in the ladder snapshot: **1500 initial rating, K=32**.
- **VIEW RANKINGS** now has battle-format tabs and two views:
  - **PLAYER LADDER** — format rank, rating, W/L, games, and win percentage.
  - **CHAMPION WIN RATES** — format rank, W/L, games, and win percentage for every drafted champion.
- Every verified Ranked result records the exact drafted teams and updates champion W/L for the selected format.
- Champion totals are also retained across all formats for future balance analysis/API use.
- Existing Stage 25P ladder files migrate to schema v2 automatically. Historical player W/L is preserved and format ratings are reconstructed from stored match history.
- Historical Stage 25P matches cannot retroactively populate champion stats because those older records did not store draft compositions; champion tracking begins with matches recorded by Stage 25Q or later.
- Public coordinator endpoint remains `/rankings`, now returning `players`, `champions`, per-format ranks/ratings, and rating-system metadata.

## Run locally

Client:

```bash
npm run client
```

Coordinator:

```bash
npm run server
```

The default local ladder file is `server/data/ranked-ladder.json`.

## Hosted persistence

For a public deployment, point `ROS2_LADDER_FILE` at persistent storage, for example:

```text
ROS2_LADDER_FILE=/var/data/ros2-ranked-ladder.json
```

On Render, mount a Persistent Disk at `/var/data` on the coordinator Web Service. Without persistent storage, ratings and champion analytics can reset when the coordinator instance is replaced or redeployed.

## Validation

```bash
npm test
```

Current result: **628 / 628 tests passing**, including live two-WebSocket Ranked result verification, separate format ratings, champion analytics, schema migration, and the existing deterministic multiplayer regression suite.
## Stage 25W — Monk ability VFX + Second Wind
- Added approved Monk 4x4 source VFX sheet and deterministic isolated runtime cuts:
  - A1 Palm Hits -> Monk
  - C1 Flurry Style -> Monk
  - D1 Chi Wave -> all living allies simultaneously
  - B2 Counterstance -> Monk
  - D2 Second Wind -> Monk
- Runtime crops are alpha-cleaned, individually trimmed, and padded with transparent borders to prevent clipping/neighbor bleed.
- Second Wind Regen increased from 10% to 15% max HP per round for 3 rounds (242 HP/round at base Monk max HP).


## Stage 25X — Warrior ability VFX + Monk basic proc
- Added the approved Warrior 4x4 VFX source sheet and deterministic isolated runtime cuts:
  - A1 Power Strikes: Warrior's first actual non-counter attack priority for the action.
  - A2 Insult: over Warrior on cast; mirrors when facing West while the existing projectile-to-target remains.
  - B1 Shieldwall redirect: over the intended ally whenever a melee strike is intercepted and redirected to Warrior.
  - B2 Warhorn: over Warrior on cast, followed by B4 over every living affected ally.
  - B3 Shieldwall: over Warrior on cast; mirrors when facing West.
  - B4 Warhorn ally rally: over all living allies after the B2 cast beat.
  - D2 Dig In: over Warrior on cast.
- Added Monk B1 as the successful `MONK_ATTACK` Opening-proc VFX.
- Warrior directional VFX use image mirroring rather than separate duplicated art.
- Runtime VFX are cut from inspected transparent gutters, alpha-cleaned, tightly trimmed, and padded by 10 transparent pixels so no neighboring effect can bleed into a runtime asset and no true effect edge is clipped.
- No combat mechanics or balance values changed.
