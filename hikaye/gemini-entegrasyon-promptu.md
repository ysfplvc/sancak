You are integrating the new **Sancak** story, 8-chapter bard tutorial, 19-step quest chain with multi-turn NPC conversations, and optional **Onurlu / Sert / Kurnaz** dialogue choice moments into `index.html`.

### Mandatory Workflow
1. **Inspect first & plan before editing:** Thoroughly inspect `index.html` covering the existing intro screens, story/quest state variables, `storyModal`, `talkModal`, tutorial/bard logic, `dynName()`, `plTitle()`, `PL()`, `partyCap()`, relation/trust/renown/morale/gold helpers, tavern/smithy/caravan/bounty-hunter/lord/king/vassal interaction hooks, `saveCampaign` / `loadCampaign`, and 2P co-op sync messages.
2. **Present a concise implementation plan before modifying code**, mapping every new story trigger and every `effect` key to the exact existing functions/fields in `index.html`.
3. **Zero regressions:** Preserve existing gameplay, combat, sieges, walk venues, settlements, caravans, bandit camps, 2P co-op stability, and mobile-friendly UI layout. Do NOT leave dead code or mismatched old story text behind.
4. **Drop `export` keywords:** Because `index.html` is a single-file script, integrate `storyFmt`, `STORY_INTRO`, `BARD_TUTORIAL`, `STORY_STEPS` (merged with `STORY_STEP_CHOICES_PATCH`), and `STORY_ENDINGS` as plain `const`/functions inside the existing script scope (or cleanly loaded helper module matching the repo's exact setup).

---

### Exact Engineering Requirements

#### 1. Replace Old Story Data Completely
- Replace the existing 4-page intro with `STORY_INTRO` ("Yanan Gece").
- Replace the old 13-step quest chain with the new 19-step `STORY_STEPS`, merging `STORY_STEP_CHOICES_PATCH` into steps `4, 6, 7, 9, 12, 14, 18`.
- Replace victory and defeat endings with `STORY_ENDINGS` (`win` / `lose`), formatting `{hanedan}` with `dynName()` and `{unvan}` with `plTitle(slot)`.
- Wire `BARD_TUTORIAL` (Ozan Korkut, 8 chapters) into the existing bard/tutorial viewer without breaking players who skip or replay it.

#### 2. Multi-Turn Dialogue & 3-Tone Choice UI (`storyModal` / `talkModal`)
- Build a clean, mobile-friendly multi-turn conversation flow inside the existing `storyModal` / `talkModal` styling:
  - Display speaker name (`Yoldaş`, `Hancı`, `Demirci`, `Kervanbaşı`, `Avcı Başı`, `Dük Niketas`, `Kral`, etc.) and player lines clearly with visual distinction.
  - Let the player advance through turns cleanly (with a skip-to-end or fast-advance button so repeat players aren't blocked).
  - When a step has `choices`, display **3 distinctly styled tone buttons** right after the last dialog line:
    - **Onurlu** (warm gold/emerald accent)
    - **Sert** (crimson/amber accent)
    - **Kurnaz** (slate/teal accent)
  - **Gold requirement guard:** If `choice.reqGold` is set and the player lacks enough gold, disable that button clearly (showing e.g. `(${choice.reqGold}🪙 gerekir)`) so players cannot bypass costs or go into negative gold.
  - After a choice is picked, show `choice.reply`, apply `choice.effect` **exactly once** (record chosen tone per step so re-opening cannot farm gold/renown!), then display `questOffer` + `acceptText` button to confirm and continue.
- Never show raw `{hanedan}` or `{unvan}` placeholders; always run strings through `storyFmt`.

#### 3. Separate `startTrigger` (Open Conversation) from `trigger` (Complete Objective)
- Crucial: Do NOT conflate when a step's dialog *opens* vs when its quest *completes*.
  - Step 1: opens at campaign start on the Yeşilova–Kayıbalık road.
  - Step 2: opens when entering **Kayıbalık Hanı** (`onAccept: "addWoundedVillagers"` adds 2–3 wounded/starter Yeşilova volunteers safely clamped by `partyCap(slot)`).
  - Step 3: tracks collecting survivors until `partyCount >= 10` (dialog fires with surviving villager when recruiting, and directs player back to Kayıbalık Hanı at 10/10).
  - Step 4: dialog opens at **Kayıbalık Hanı** when `partyCount >= 10`; quest completes on winning 1 bandit battle near Kayıbalık (`banditWin`).
  - Step 5: window opens right after that bandit battle.
  - Step 6: dialog opens at **Kayıbalık Demircisi**; completes after talking to a friendly/neutral caravan.
  - Step 7: dialog opens when interacting with a caravan; completes after clearing the Kara Sancak camp between **Kastron** and **Sideron** (ensure the quest target camp stays accessible and doesn't get lost by regional respawn).
  - Step 8: window opens right after clearing that camp.
  - Step 9: dialog opens when interacting with white bounty hunters (`Ak Kurtlar` / `Ak Şahinler` / `Ak Yeminliler`) — also provide a tavern fallback clue if needed so the player can never get soft-locked hunting moving patrols; completes on winning 3 battles as a mercenary.
  - Step 10: window opens after the 3rd mercenary victory.
  - Step 11: dialog opens via **Han / Lonca** contact; completes upon running a spy mission on an Arion castle.
  - Step 12: dialog opens when speaking with **Dük Niketas** (`lordId: 7`); completes upon defeating **Dük Palas** (`lordId: 9`).
  - Step 13–19: wire seamlessly to existing `swearOath`, `ownCastle`, `answerCall`, `foundRealm`, `appointVassal`, and `uniteRealm` milestones.
- Add a clear current objective tracker/reminder line inside the quest journal / story panel showing `step.objective` and any earned `questHint`.

#### 4. Safe Mapping of Choice `effect` Keys
- Map every `effect` key cleanly to existing game state with clamping and toast feedback:
  - `gold`, `food`, `renown`, `morale` (clamped e.g. `10..100`)
  - `relSettlement` (target Kayıbalık or active settlement), `relKingdom` (Arion / active kingdom), `relLord` (`targetLordId`), `relKing` (oath king), `relVassal` (newly assigned vassal), `trust` (kingdom trust score)
  - `relCaravan`, `relHunters`, `fear`: store cleanly as lightweight numeric fields on the player/world state (e.g., `ps.fear = (ps.fear || 0) + val`, `ps.relHunters`, `ps.relCaravan`) and reflect them cleanly in character/journal stats or toast messages (no `NaN` or silently dropped errors).
  - `smithDiscount`: store a one-time upgrade discount multiplier (`ps.smithDisc = 0.15`), consume it on the next blacksmith upgrade, and notify the player.
  - `garrisonBonus`: add `+2` starter defenders to the assigned castle garrison immediately when Step 18 completes.
  - `questHint`: append to active journal note / toast so the player actually sees the clue they paid for.

#### 5. Backwards-Compatible Saves & 2P Co-op Sync
- Save/load: persist `storyStep`, `storyPhase` (`dialog` / `quest` / `done`), `storyChoices` (map of `step -> tone`), `storyHints`, and `ps.fear` / `ps.smithDisc`. When loading older saves from the 13-step story, map or clamp `storyStep` safely so loading never throws or soft-locks.
- Co-op: ensure only the **active/owning player or host** advances shared main-story flags without duplicating `addWoundedVillagers`, double-granting gold rewards, or trapping the partner in a frozen modal. Synchronize updated `storyStep` cleanly between host and client.

---

### Verification & Reporting
After editing, verify every test scenario below and report:
1. Implementation summary and exact functions/fields updated.
2. Any edge cases handled (e.g., full party during `addWoundedVillagers`, insufficient gold for `kurnaz` options, Dük Palas escaping).
3. Confirmation of each test step below.