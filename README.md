# Sancak

**Version: 2.5.0**

Browser-based medieval strategy and battle game: gather troops on the world map, upgrade them, fight battles and lay sieges. Can be played with a friend as online 2-player co-op (Firebase + Google sign-in). Goal: an ordinary villager's rise to soldier, lord and king.

**Play:** https://ysfplvc.github.io/sancak/

## Folders and files
- `src/` — the game's source, split into parts: `src/css/stil.css` (layout) and `src/css/tema.css` (the leather, iron and tile look, dark and light), `src/sayfa/` (page head, body markup, tail), `src/js/NN-*.js` (23 code parts, joined in number order).
- `build.js` — joins `src/` into `index.html` (`node build.js`; `node build.js --kontrol` checks they match). **Edit `src/`, never `index.html` directly.**
- `index.html` — the built game (single file, generated from `src/`; this is what GitHub Pages serves).
- `arayuz/` — sources of the interface art. `node arayuz/uret.js simge` builds the icon font, `node arayuz/uret.js doku` bakes the frames and leather (needs Chrome) into `assets/ui/`.
- `manifest.webmanifest`, `sw.js`, `icon-192.png`, `icon-512.png` — let the game be installed on the phone home screen and opened offline.
- `firebase-kurallari.json` — security rules to paste into Firebase Realtime Database.
- `sunucu.js` — local test server (`node sunucu.js`).
- `eski/` — old versions (before Git; newer history is in Git).
- `.nojekyll` — tells GitHub Pages to serve the files as they are.

## Publishing (GitHub Pages)
- Repository: https://github.com/ysfplvc/sancak (public). The game is served from the `main` branch, root folder.
- **After every update:** commit the changes and push them to `main`. The site updates by itself in 1–2 minutes. There is nothing to upload by hand.
- One-time setup:
  - In the repository, **Settings → Pages → Source: Deploy from a branch → `main` / `(root)` → Save**.
  - In the Firebase console, add `ysfplvc.github.io` under **Authentication → Settings → Authorized domains**. Without it, Google sign-in and co-op don't work.
- If the phone still shows the old version after an update, refresh the page once. The title shows the version number.
- Solo saves are stored in the browser for each site address. Solo campaigns from the old Netlify address do not carry over; cloud (co-op) saves do.
- The `onizleme-*.png` preview images are not committed (see `.gitignore`).

## Firebase setup (one time, ~10 minutes)
1. Create a new project at console.firebase.google.com (you can turn Google Analytics off).
2. **Authentication** → Get started → Sign-in method → turn on **Google** → Save.
3. **Authentication → Settings → Authorized domains** → add the game's address (`ysfplvc.github.io`). Testing on your own computer also needs `localhost` (it is there by default).
4. **Realtime Database** → Create database → pick the nearest region (europe-west1) → start in "locked mode".
5. Realtime Database → **Rules** tab → paste the contents of `firebase-kurallari.json` → Publish.
6. Project settings (gear icon) → "Your apps" → add a Web app (</>) → copy the `firebaseConfig` values.
7. Paste them into the `FIREBASE_CONFIG` block in `index.html` (`apiKey`, `authDomain`, `databaseURL`, `projectId`, `appId`). (Or send them to Claude and it will add them.)
8. Commit the change and push it to GitHub; the site updates by itself.

These config values aren't secret; the data is protected by the database rules: only users signed in with Google can read rooms, and only the host can write the game state.

## Playing
1. Both players tap "Google ile Giriş Yap" (sign in with Google).
2. The host taps "Oda Kur" (create room) → sends the invite link.
3. The friend opens the link → "Katıl" (join).
4. The corner indicator shows the connection status and latency (ms).

## Saving and continuing (0.7+)
- There is a single campaign save. Co-op saves go to the cloud (Firebase `saves/`); they save automatically every 30 seconds, when returning to the map, and when the app is minimized.
- Whoever opens the save continues from the latest state: after creating a room, tap one of the "📜 Devam: …" buttons; "Yeni Sefer Başlat" starts a new campaign.
- Solo play saves in the browser: "📜 Tek Kişilik Seferi Sürdür".
- **Note:** cloud saves need the new `saves` and `users` rules in `firebase-kurallari.json` to be published in the Firebase console.

## Free quota (Firebase Spark plan)
- Realtime Database: 10 GB download/month, 100 simultaneous connections.
- One co-op hour uses roughly 100–200 MB (measured: map state ~1.8 KB, battle state ~1.5 KB, about 10–15 times per second). Several hours of play a week stays well within the free quota.

## Changes

### 2.5.0
- **Full-screen windows:** every opened window now fills the screen and keeps its size between tabs. Exceptions: the settlement panel, the main menu, story scenes and the small yes/no box. On wide screens the content stays centred.
- **Settlement panel:** Buildings, Hall and Feast moved to the left "settlement and relations" column. On phones the activities column has two button columns and the panel shrinks by 10% at most (it used to shrink by up to 45%), so the text is larger; longer panels scroll. The header is thinner: the details stand beside the settlement's name, behind a vertical frame line.
- **Conversations:** on phones the answer buttons are laid out in two columns.
- **Test save:** "Sürdür" (continue) is now the highlighted button.
- **Siege test** (Saved campaigns → Kuşatma testi): an endless 36 vs 36 infantry fight in front of a closed castle gate, with the same troop mix, positions and rules as the Unity trial, clear weather, "Yüksek" quality, 60 FPS and no sound. The measurement starts by itself and ends with ÇEKİL. It writes no campaign save and does not change the settings.

### 2.4.0
- **Performance measurement:** Settings → Performance has a "start measurement" button. While it runs, a small line in battle shows the time and the CPU and GPU milliseconds; it never blocks touches.
- **Result box:** average FPS, slowest 5% of frames, CPU and GPU time, draw calls, triangles, real drawing resolution, quality, FPS limit, battery percentage at start and end, and total, on-screen and measured battle time, with a copy button. Only battle frames count; menus, the map, walks, deployment and pauses do not.
- The measurement and the last result are stored on the device, so a reload or a switch to another app does not lose them. Browsers cannot read battery temperature or mAh, so these are not shown; GPU time shows "okunamıyor" (cannot be read) where the browser does not offer it.

### 2.3.1
- **Recorded battle sounds:** swords, arrows, shields, armour, horses, cries, the ram and the battle crowd now use real recordings instead of generated tones. A war horn sounds once when a battle starts.
- **Battle sound volume:** a separate slider in Settings, next to the music volume.
- All sounds ship in one small file (`assets/ses/savas.mp3`, about 0.5 MB). If it cannot be loaded, the old generated sounds play.
- **Sound sources (all CC0 or public domain):** from OpenGameArt: 20 Sword Sound Effects (StarNinjas), 50 RPG sound effects (Kenney), Battle Sound Effects, Thwack Sounds (Jordan Irwin), grunts of male death and pain, 15 vocal male strain/hurt/pain/jump sounds, Crowd Shouting/Speaking Ambience, War Horns, Horse Trotting. From Wikimedia Commons: Wiehern.ogg.

### 2.3.0
- **Difficulty:** Easy, Normal or Hard. Pick it when you create your character and change it later in Settings. It affects the damage you and your soldiers take, wages, loot, how many fallen soldiers survive wounded and how bold enemies are. Normal keeps the old numbers. In co-op the host chooses.
- **Campaign journal:** one page with battles won and lost, places taken and lost, soldiers lost, tasks, companions and captures, followed by dated entries grouped by season. Open it from the Quests screen. Older saves start their journal now.
- **Side stories:** six optional stories with 23 endings: a missing son, two villages sharing water, a master's stolen sword, a runaway couple, a healer's medicine and false coins. A rumour appears on the Quests screen; go there and talk. Your choices decide the ending.

### 2.2.0
- **Rebel state:** the first city or castle you take from the claimant's kingdom founds a new state, for example "Kayra Asileri", ruled by the claimant. It has its own purple banner, treasury and lords. Rebels only want places held by their own kingdom; what you take from other kingdoms is yours.
- **Your share:** one of every three places taken for the rebels is given to you. The capital is never the share; the next place is.
- **The claimant's own unit:** the claimant leads troops, stays near you and joins your battles. You can order them to follow, recruit or call the rebel lords. The rebel treasury pays.
- **Rebel lords:** lords who leave their king join the rebels and fight on their own. Calling them to your army costs no influence. Every captured place and won battle can bring more.
- **Ceasefire and recognition:** a tired or losing king asks for a ceasefire and the claimant lets you decide. If you accept, the war stops for 21 days and every kingdom recognises the rebels; then it resumes. If you refuse, the next offer comes after at least 14 days.
- **Winning:** hold the capital and 75% of the cities and castles, or have 75% of the lords. The rest of the kingdom then follows the new ruler. You become chief commander, marry, or part as friends without an oath.
- **Losing:** if the rebels lose every place the claim ends. You can support it again after 42 days.
- **Walking away:** you lose 30 renown and lords trust you less. A recognised rebel state survives as your enemy; an unrecognised one falls apart. Your share stays yours.
- Saves with a running 2.1.0 claim are converted.

### 2.1.0
- **Claimants to the throne:** each of the five kingdoms has someone who says the throne is theirs (three women, two men). Each lives at the court of another kingdom and sits near the throne in its hall. The settlement note, tavern rumours, the steward and the encyclopedia tell you where.
- **Supporting a claim:** talk to them, hear their story and win their trust. With 70 renown and 25 relation you can take up their cause. They join you as a companion who takes no wage and does not count towards the limit.
- **The war for the throne:** it starts at once and cannot end in peace. Lords who dislike their king come over with their land and troops, and more follow as you gain ground. The rest are easier to persuade.
- **When the throne is ready:** you need the capital and most of the kingdom's cities and castles. Progress is shown on the quest and realm screens.
- **Ending 1, chief commander:** the claimant is crowned, you swear an oath, get a large fief and are always offered command of campaigns. If you already rule a kingdom, you become allies instead.
- **Ending 2, marriage:** if you are of the opposite sex, unmarried and on good terms (50), you marry and share the throne; the kingdom's lands and lords become yours.
- **Ending 3, walking away:** possible at any time. The claimant becomes your enemy, lords trust you less and the war goes on. The king may send a letter of pardon.
- New files: `12t-taht-iddiacilari.js`, `17e-taht-ekrani.js`.

### 2.0.0
- **The great hall:** every city and castle has a hall inside its keep. Walk to the keep door, or press the hall button on the settlement screen. The banners take the owner's colour.
- **People in the hall:** the king or the lord of the place sits on the throne, visiting lords sit at the tables, and a steward tells you who is there. You meet kings by walking up to them; if the gates are closed to you, the old request for an audience remains. No fighting or tribute talk indoors. In your own place you can sit on the throne.
- **The divan meets in the hall:** lords stand before the throne, and those who are far away send a deputy. Voting in person counts as one extra vote; you can still vote by messenger.
- **Feasts:** kings and city lords of kingdoms at peace invite their lords. Guests arrive within 6–10 days, the feast lasts 5 days and a tournament is held in the city. A war or a siege breaks it up.
- **Your own feast:** give one in your own city for 200 gold and food from your stores. More kinds of food make a better table, which gives more relation and renown. Once every 42 days.
- **At a feast:** talk to a lord to learn who they are faster, raise a cup (three a day), reconcile two feuding lords by persuading both, and marry with 10 less relation.
- **Feuds:** lords can fall out, for example over land given at a divan, and then vote against each other.
- New files: `11h-salon-ici.js`, `12s-ziyafet.js`, `17d-ziyafet-ekrani.js`, `assets/Salon_Ici.glb` (source: `blender/salon-ici.py`).

### 1.99.1
- The divan now meets twice a year, in spring and in autumn, instead of every 60 days. Each kingdom has its own day in the season. You hear of it 8 days ahead and have 8 days to vote.
- Pay for a landless lord is now shown per season (63 gold); the daily cost is unchanged.

### 1.99.0
- **The divan.** Every 60 days each king calls his lords to council, with up to three matters: war, peace, tax, who gets a place, where the next campaign goes, or pay for a landless lord. Lords speak and vote by interest, character and friendship. As a vassal you bring the king one request beforehand and spend influence to make your vote heavier. As king you pick the agenda from your lords' requests and have the last word, but overruling the majority, or skipping twice in a row, costs you their goodwill.
- **Pay for landless lords.** Lords without land in your kingdom slowly turn cold. 90 gold a month stops that without mending it; stopping the pay makes them furious.
- A king's tax now changes what your fiefs earn (15% more or less).
- The guide has two new entries.

### 1.98.0
- **Skill branches.** At 4, 7 and 10 points of each of the six skills you pick one of two talents: 18 permanent choices, 36 talents. Many change how you play: a heavy arm breaks an enemy guard on the second blocked hit, a whistle calls your horse, a scout sees the make-up of armies on the map. Older saves are offered their choices when opened.
- **30 companions with their own temper.** Fifteen new people wander the taverns. Each companion likes one kind of behaviour and dislikes another: raiding villages, selling prisoners, retreating, late wages, helping the weak, rich loot. A pleased companion does their job 25% better. One who has been upset three times wants to talk: give your word, make it up with a gift, or let them go. Seven pairs do not get along. Kutay never leaves.
- Buying goods and selling them straight back in the same market can no longer make a profit.
- The guide has two new entries.

### 1.97.0
- **Five new kinds of task.** Defend a village from raiders, escort a caravan, collect taxes, find the spy, rescue a kidnapped person. Each can be handled in more than one way: train the villagers first, pay part of the tax yourself, compare what three suspects say, or bargain with the kidnappers instead of fighting.
- **Battles inside a village.** If you wait for the raiders in the village, the battle takes place among its houses and the villagers fight beside you.
- **Rebuilding Yeşilova.** After the opening story the elder asks for help. It is optional and has three stages: timber and stone, a master builder, and the first raid. Ruined houses are restored stage by stage when you walk through the village. Finishing gives +50 relation, 10 renown and more, cheaper volunteers. If you say no, the village slowly recovers by itself; you can still accept later.
- The quest screen shows the current step of each new task with a "show on map" button, and the guide has two new entries.

### 1.96.0
- **Buildings.** Every place you run has three buildings with three levels: villages get a watchtower, mill and school; castles a granary, drill yard and strong walls; cities a grand market, craft quarter and bathhouse. One project at a time per place. Raids and sieges delay the work, and a place taken in war loses one level of its best building. Lords and kings develop their own places too. For now buildings only give effects; their models come later.
- **Captain (subaşı).** Hire one from the inn, or appoint a companion with the soldier trade, in a castle or city you run. They gather volunteers from nearby villages, bring them to the garrison and train them. You set the target number and the daily spending limit; the wage is 5–12 gold a day.
- **Village cases.** Every 15–25 days people bring you one of 14 disputes with three possible rulings: honourable, harsh or cunning. Rulings change gold, relations, morale and more, and count towards your path. Ignore a case for 10 days and the people turn away from you.
- The quest screen now says when a finished task's reward is waiting: go to the giver or send a messenger, with a button for it.
- On upright phones the settlement header no longer runs off the screen.

### 1.95.0
- **Getting to know people.** The character of lords and kings is hidden at first. Talking, fighting side by side and doing their tasks reveals it in three steps: met, known (a hint), well known (character and how to win them over). A new "Known characters" tab in the encyclopedia lists lords, kings and companions with relation, character and where they were last seen. In old saves everyone you have a relation with counts as met.
- **Three ways to persuade.** Appeal to honour, show the profit, or threaten. The right one depends on character. No odds are shown; the other side's words tell you. Used when parleying before a battle, asking a lord to join, asking a castle to surrender, and when a king is almost convinced.
- **Appearance.** Good gear gives your words weight. After a battle you are covered in blood: nobles turn cold, bandits get nervous. Wash at an inn or wait 2 days.
- **Messengers.** Send one to anyone you have met: greeting, gift, invitation, peace offer or a finished task. 1–4 days and 10–40 gold by distance, three at once. Taking tasks, marriage, oaths and changing sides stay face to face.
- Combat tasks given by a lord or king are now paid when you report back, in person or by messenger.

### 1.94.0
- **Reasons for war.** Tension builds up between kingdoms from border disputes, raided villages and caravans, captive lords and an overgrown neighbour. When it is full, the king goes to war or asks for blood money, depending on his character. The news and the kingdom page name the reason. The old rule that kept at least two wars running is gone; long peaceful spells happen.
- **War weariness.** Losses, fallen castles, raids and time wear both sides down. A weary king asks for peace; an exhausted one pays gold or hands over a village. A 40-day truce follows.
- **King's campaign.** A king at war calls a campaign every 30–40 days: 3–6 lords gather, march behind one commander and storm one target with their combined strength. Sworn players are summoned: turning up earns influence, gold and the king's favour; staying away offends him. With 100 renown and a king who likes you (+30), you are the commander and pick the target.
- **Raiding.** You can raid foreign villages. Attacking a caravan or a village in peacetime no longer starts a war at once; it raises the tension.
- Lords on campaign fight together when you meet them in the field.

### 1.93.0
- **Hit zones.** Head ×1.5 (×1.25 through a helmet), body ×1, leg ×0.7. A leg hit slows the target for 3 seconds. Arrows count where they land; an overhead swing goes to the head, side swings to the body, a low thrust to the leg. Armour works fully on the body and half on the legs. The hit number names the zone.
- **Counter-block.** Swing from the direction of the incoming blow just as it lands and the swords clash: no damage, a little stamina back, the attacker staggers. Lords and arena champions do it now and then. New step in the arena lesson.
- **Prisoners.** About a fifth of the enemies who fall in a battle you win are captured, up to half your party size. Release them (better relations), sell them at an inn (2–12 gold) or take them into your ranks (morale drops, some desert in the first five days). Prisoners eat and slow the army down, and are lost in a defeat.

### 1.91.0
- **25 new lords**, five per kingdom (55 in all). Old saves get them too; nobody loses a seat.
- **Land is granted one place at a time.** Every city, castle and village has its own lord, and a village no longer comes with its castle. Kings may keep places for themselves. Village income goes to the village's lord, with 20% to the ruler.
- **How a king decides:** who holds least, who took the place, who fought lately and who is loyal, weighted by the king's character. After a conquest he settles one place a day. Lords passed over or left landless resent him and are easier to win over (relation 30 instead of 50; 40 for lords who hold only villages).
- **You:** a sworn vassal is a candidate for new land. In your own realm you grant villages from the village panel; lords without land resent being skipped.
- Army size follows land: lords with only villages keep small armies.

### 1.90.0
- **Fishing villages** stand on the river bank; the pier and boats reach into the water. Roads join them from the land side and bridges keep clear of the pier. Walking through a fishing village now shows a river, not a pond.
- **Forests:** trees grow only in forests, which are denser and have a clear edge; open country is open (palms along desert rivers stay). The same rule decides where a party slows down, so wooded hillsides slow it too. A small "Forest: slow" or "Ford: slow" tag appears above the date while it applies.
- **Battle stream** runs from one end of the field to the other through a shallow valley, waist deep, with two more fords on the flanks.
- **Spear:** new thrust: coil, lunge from the back leg, quick withdraw. The front hand slides on the shaft when used with two hands, the body turns with the blow, and riders hold the lance under the arm.

### 1.89.0
- **Bag:** holds 20 items and grows by one with every level (up to 60); it scrolls. Items no longer count as load. The item box is smaller, opens only when an item is tapped, and closes when the same item or an empty spot is tapped.
- **Load window:** the load box on the equipment screen opens its own window with a slot for each food and trade good, the load bar, and how much food is eaten per day.
- **Conversations:** buttons carry only what you say. The price, condition or refusal comes from the other side after you press; then you accept or step back. Needed power and chances are no longer shown, nor is another lord's power.
- **Village elder and garrison commander:** a conversation window. Tasks are described first with their reward and deadline; you accept or decline. Lords, kings, the guild and the village walk work the same way.
- **Spy:** the first report comes by itself after 2 days, then every 5 days. A revolt can be ordered from the report.
- **Siege:** a lord behind walls can be asked to surrender the place. It depends on your strength against the defenders, hunger inside, his character, and whether it is a city or the king's seat. If he agrees, he and the garrison leave and the place is yours without a battle.
- Lords inside a place that falls now withdraw to their nearest seat.

### 1.88.0
- **Fixed close button (✕)** at the top right of every window; it stays in place while the content scrolls, and Esc does the same. The "Close" buttons at the bottom are gone. There is no ✕ where a decision is required (being attacked, a captured lord, story conversations).
- **Commander, Equipment and Party** are separate windows without tabs. Commander: details on the left, story path on the right, traits and weapon skills in two columns.
- **Equipment:** the commander uses the same screen as the companions (bag, slots, portrait, comparison). Weapon type, load, food and goods are here too.
- **Clan:** the tier shows its bonus next to it; order is members, companions, fiefs, income, achievements.
- **Kingdoms:** a "My kingdom" window with your own realm, its laws, and what is needed to found one.
- **Encyclopedia:** troop tree with full values, clan tiers, seasons, laws, and what each button does. Buttons in settlements and sieges now carry only their names (prices stay).
- **Resource bar:** iron frame on all sides; the toggle is a separate framed button like the one at the bottom.

### 1.87.1
- **Resource bar:** a single row without names (money, soldiers, food, morale, health). The button at its right end opens a second row with power, speed, renown and influence; the choice is remembered.
- "İtibar" is "Nüfuz" again everywhere. The value with kingdoms stays "ilişki".

### 1.87.0
- **Map labels:** every city, castle and village is framed in its kingdom's colour; places you are at war with get a red background. Your own label shows only your name, which can be changed on the commander screen. The + and − buttons are gone (pinch or wheel still zoom).
- **Resource bar:** money, soldiers, food, morale, health, power, speed, renown and influence, each with a short name under its icon. Level and clan tier left the bar; unspent commander points show as a badge on the commander button. New wheat icon.
- **Lasting wounds:** the commander's health carries over after a battle and heals every day (8% on the road, 20% while staying in a settlement, more with a healer). A badly wounded commander enters battle with at least a quarter of his health.
- **Own confirmation window** instead of the browser's box, everywhere.
- **Battle result:** the two buttons stay at the bottom while the content scrolls.
- **Settlements:** staying and walking around are separate buttons; walking or visiting the inn no longer requires staying first.
- **Quests:** "Korint Kalesi'ne malları götür" with a tappable place name that centres the map; remaining times are in days.
- The old "itibar" with kingdoms is now "ilişki". Several long labels shortened, notification box slightly transparent.

### 1.86.0
- **Village walks:** you can now walk around villages. Five cultures each have their own Blender-built village, and fishing, milling, lumber, mining and livestock villages have a work area. Talk to the elder, the trader and the volunteers face to face. Village models load only when you enter one.

### 1.85.2
- **Slow connections:** models no longer give up after 12 seconds. The loading screen waits while data keeps coming and retries a file once if the network goes silent for 15 seconds, so the new people no longer fall back to the old models.

### 1.85.1
- **Own typefaces:** Alegreya for headings and Alegreya Sans for text now ship with the game (`assets/yazi/`, SIL Open Font License), so the text looks the same on every device and offline. The game no longer loads fonts from Google.

### 1.85.0
- **New interface look:** leather windows with iron frames and Seljuk tile bands, brass-framed main buttons, arched portraits, and one hand-drawn icon set in place of emoji.
- **Dark and light mode:** Settings → Görünüm. Dark leather or parchment leather with the same layout. The choice is kept on each device; co-op players choose separately.
- **Map screen:** resources at the top left, date and speed at the bottom centre, map buttons beside the minimap.
- **Companion gear window rebuilt:** pictures of items in bag squares, slots around the companion, health, damage and armour bars, and a before/after comparison before giving an item.
- Frames are ready-made small images (about 180 KB in all) and the live glass blur is gone, so windows draw faster than before.

### 1.84.0
- **Companion parties in co-op:** each player has a separate limit. The guest gives orders, soldiers, gold and gear to their own companions; the other player's companions are only greeted.

### 1.83.0
- **Companions lead their own parties:** from clan tier 2 one companion, and one more with every tier (15 / 20 / 25 / 30 soldiers). Start one by talking to the companion or from the clan screen.
- Orders: come with me, gather soldiers (buys village volunteers from the party's own purse), hunt bandits, wait here. A party avoids stronger enemy armies, and a party close to you joins your battles, also automatic ones.
- The party pays its soldiers and its leader; when the purse is empty you pay. Professions work inside the companion's own party, and their support to your party stops meanwhile.
- After a defeat the soldiers scatter and the companion returns after 3 days with all gear. Disbanding brings soldiers and gold back. A companion made bey takes the party along.

### 1.82.0
- **Kutay stays in your party** from the start as a warrior: tougher and stronger than other companions, but he has only a plain sword and clothes until you equip him. He no longer walks on the map as a separate party.
- **Companion gear:** weapon, shield, armour, horse and bow slots. Tap an item in your bag to give it, tap theirs to take it back. Gear is visible and works in battle: with a horse they ride, with a bow they shoot. In sieges they fight on foot.
- Companions from inns bring modest gear of their own. When one leaves, everything you gave returns to your bag.

### 1.81.0
- Garrison screen: add or take soldiers of any type one by one or all at once, with infantry / archer / cavalry filters, powers and wages. You take soldiers only from your own places without a bey; other friendly garrisons only receive them.
- Garrisons no longer refill by themselves anywhere. A captured place holds only the soldiers its conqueror leaves. Garrison soldiers get half wage, slowly gain experience (drill up to tier 3) and are promoted for gold.
- Lords have a purse: income of their places, raid and battle loot. They buy volunteers in villages at the player's prices, pay wages and return from a defeat with 5 guards. Kings keep a treasury.
- A place with a bey pays 80% to the bey and 20% to the ruler; villages count with the place they belong to. Village income 10 → 20 a day. The clan page lists income and expenses item by item.
- Appointing a bey is free: lords who joined your kingdom, or companions of any profession (each has its own effects). Invented vassal lords are gone; ones in old saves stay as lords.
- A companion bey can be dismissed and returns to your side (a noble resents it, relation −10). A resident lord's land comes back only by expelling him: he takes his army, garrison and money (relation −50, −5 with your other lords).
- Independent lords: expelled, offended or landless lords, and lords of a fallen kingdom, wander on their own and later join a kingdom; you can invite them.
- Donate to a lord with 🎁 Bağış yap: 100 gold once a day (relation +2) and soldiers twice a day (relation +0 to +3 by number). They go into his purse and army, and he thanks you in his own manner.
- Arms are visible in talk portraits; hired mercenaries wear dark leather.

### 1.80.0
- **New people everywhere:** soldiers, commanders, townsfolk, innkeeper, smith and nobles use one mid-poly style with real human proportions. Nine male and three female faces combine with separate hair, beards, helmets and clothes
- **Five clothing tiers:** wool tunic, padded coat, mail, plate and gilded plate with a cape and plume. Helmets are open, so faces stay visible
- **Shields at real size:** round, heater and kite shields are smaller, slightly curved and carry the banner
- **Weapon stances:** battles start with a one-handed weapon and shield. The Shield button (Z on desktop) slings the shield on your back and grips the sword or spear with both hands: heavier hits, no protection. The Bow button (X) switches to the bow. Works for both players in co-op
- **Spearmen carry kite shields:** they block arrows and hits like other shielded infantry, join the shield wall, thrust over or under the shield and kneel against cavalry
- **New archery motion:** archers turn sideways, draw to the jaw, then take the next arrow from the quiver and nock it. Crossbowmen shoulder the crossbow and span it after each shot
- **Lighter to draw:** each person's body is a single mesh with a simpler version for distance. Based on the CC0 Human Base Meshes by Blender Studio

### 1.79.0
- **New horses everywhere:** battles, world map and stables use one skinned Blender model with a realistic head, neck, head and tail movement, and a simpler version for distance
- **Horse armour in three levels:** face and chest plates, then neck and rump plates, then gold trim with a plume
- **Test save:** a row in the saved campaigns window starts a realm with one city, one castle and 30 elite soldiers. It saves separately and never touches the player's own campaign

### 1.78.0
- **Siege field rebuilt in Blender:** siege tower, ram, catapult, ladders, mantlets, trenches, gabions, tents, campfire and stone piles are new models that carry the attacker's colour
- **Two ladders in the siege tower:** soldiers use both, wait their turn and no longer climb through each other
- **Tower shelter:** stones thrown from the wall no longer hit people inside the covered tower
- The tower bridge now lands in a broken gap of the battlement instead of passing through the stone
- **Mouse cursor:** it appears by itself whenever a menu opens on desktop, and the game takes it back when the menu closes

### 1.77.0
- **Talk to bandits:** meeting a band now starts a conversation. If you attacked, you demand tribute; if they caught you, they demand it. Pay, haggle, ask who they work for, or refuse. Fight options open only after the tribute talk fails
- **Kara Sancak** has its own lines, which change as the story goes on. They never pay tribute and ask for more
- **Kara Sancak disperses:** the camp disappears once you storm it, and the last four bands break up when Duke Palas is defeated. Other bandits appear elsewhere in their place. Old saves are corrected on loading
- Only storming the marked camp now completes the camp quest

### 1.76.0
- **Humble start:** a new campaign begins with a simple sword, plain clothes and an unarmoured horse. Shields and bows drop as loot or are sold by smiths. Two-handed swords and spears are bought once at a smith. Old saves keep their shield, bow and weapon types
- **What you wear is what you see:** armour, helmet, weapon, shield, quiver and horse armour follow your equipment, on foot, in portraits and on the map
- **Shield slot:** three shields; better ones make blocking less tiring. Only a shield stops arrows
- **Your banner on shields** of you, your companions and your soldiers
- **Directional block:** hold, swipe towards the incoming blow, release (right mouse button and mouse movement on a computer). The right direction costs half the stamina, the wrong one half as much again; both still hold. A red arrow shows where the blow comes from
- **Arms training:** a step-by-step sword and shield lesson in the arena, now part of the story before the first bandit fight

### 1.75.0
- **Five foods:** bread, vegetables, meat, grain and beer. Prices differ between villages and cities. The more kinds you carry, the higher morale rises on its own (80% with one kind, 100% with five). Provisions in old saves become bread
- **Market screen** on the settlement panel (villages, castles and cities) with foods and, in cities, trade goods. The trade good "Grain" is now "Grain sack"
- **Inn button** on the settlement panel takes you straight inside the inn. Villages keep the feast
- **Buy a round** at the inn once a day: 30 gold, +2 relation, +3 morale
- **City walk:** the name of the building you look at appears when you are near. The new pin button (H key) shows all places you can enter, on the screen with distance and on the small map

### 1.74.0
- **Story:** conversations no longer show a page counter or icons. Only quests given by someone pay a reward (Duke Niketas and the king); battle loot is unchanged
- **Yeşilova** is really burnt at the start: smoke over the village, no volunteers, empty stores until the Black Banner camp is stormed
- **Quest marks:** looters, caravans, the Black Banner camp, bounty hunters and bandit contracts are marked turquoise on the map and minimap, even beyond sight range. The goal names the nearest one with distance and direction
- **Inn:** no minimap inside, one scroll area in the innkeeper window, a fade when leaving, and story talks start only when you speak to the innkeeper
- **Bard Korkut** teaches each topic right before you need it (first settlement, first encounter, first smithy, first siege, first lord)
- **Party button** shows how many soldiers can be promoted now
- **Fix:** bandit bands face the direction they walk

### 1.73.1
- **Fix:** in the "ask the bounty hunters" story step, the goal now names the nearest hunters with place, distance and direction. They stay visible on the map and minimap (gold ring), and the quest screen has a "show on map" button

### 1.73.0
- **Arena spectators:** about 26 people in normal bouts and 68 in tournaments, seated in the stands and standing along the fence. They follow the fight, cheer on hits and at the end, then leave (fewer on phones)
- **New trees** from Blender (oak, birch, pine, apple, bushes) in cities, castles and around the walls
- **Outside the walls:** farmhouses, a windmill, crop fields, paddocks, haystacks, tree clusters and roads (scenery only)
- **Natural ground** in cities, castles and sieges: muted grass with dry and bare patches
- **Seasons in towns:** green crops in spring, golden in summer, yellow trees in autumn, snow on roofs, roads and fields in winter

### 1.72.0
- **New Blender towers:** wall towers now match the wall model and turn to fit the angle between the walls (straight, 150°, 120° and 90° versions, plus a front bastion). Used in cities and castles
- **Iron portcullis** on the wall-walk doors of the front towers and where the inner wall meets the main wall: open in peace (only the tips show), closed in sieges. Defenders pass, attackers have to break it (320 HP)
- **Fixes:** the player no longer slides along buildings or sinks into the battlements; townspeople walk around obstacles instead of getting stuck; the arena no longer blocks the wall stairs
- **City keep** is four times larger (24 × 30 m), three tiers with one tall tower, joined to the back wall
- **Stairs on every wall** of the city; the courtyard editor can add, move and flip them
- **Houses:** roof gaps fixed, eaves flush so houses can stand in rows; two new house models; attached rows in the city
- **New buildings:** large stable, open stable with two horses, second barracks, large training yard you can walk into

### 1.71.0
- **City resized:** back wall 128 m, side walls 45 m, front wall still 140 m (about 27,700 m²). Buildings, arena, inner court and trees rearranged to fit
- **Natural roads:** dirt roads curve, vary in width and fade into the grass with tufts; paved roads and the ground in front of the gate have uneven edges
- Courtyard editor: no fog while editing

### 1.70.0
- **New city plan:** octagonal city with a 140 m front wall and three times the former area (about 40,000 m²). Inner court with the keep, barracks, training yard and stable at the back; trade square with fountain, market, inn and guildhall in the middle; craftsmen on the west side, arena on the east side, 42 houses. All cities share this layout
- City ground: paved square and main roads, dirt side streets, grass elsewhere; trees inside the walls. More townsfolk, who also follow the drawn streets
- Battle map: shows the whole city or castle with walls and buildings during a walk, and follows the player into the courtyard during a siege
- Buildings are merged by district to keep draw calls down. The battlefield limit grows with the city
- Courtyard editor: tree, pine, firewood rack and hitching post added

### 1.69.0
- **Inner wall as free pieces (courtyard editor, city):** inner wall sections, inner gate, inner towers and inner stairs can each be added, deleted and moved; wall sections can also be split and turned. The inner wall no longer has to reach the side walls. Older saved layouts are converted automatically
- Collision, wall-walk, arrows, archer posts and soldier pathfinding follow the actual inner wall pieces. In a siege the inner gate only has to be broken when the walls really close off the area behind it; otherwise soldiers walk around the wall
- The editor warns about a closed area without a gate and about inner stairs that touch no inner wall

### 1.68.0
- **New story:** a 4-page intro and 19 main steps with full dialogues, from the burning of Yeşilova to uniting the realm. Conversations open in one window: the other person on the left, you on the right
- **Choices:** in 7 steps you answer in an Honourable, Harsh or Cunning way. Fear makes bandits pay tribute more easily, caravan friendship makes caravan food cheaper, hunter friendship brings nearby bounty hunters to your bandit fights. The Commander page shows your path
- **Kutay:** in single player your childhood friend walks with you and fights beside you. He is free, does not count toward the 3-companion limit, and can become a lord. In co-op the guest plays this role and advances those lines
- The old tutorial and tip boxes are gone. Ozan Korkut tells 8 short chapters when you first reach each topic; the Encyclopedia has a new **Guide** tab with these and 14 how-to topics
- You can talk to bounty hunters on the map
- **Duke Palas** becomes a personal enemy after step 12; fighting him never starts a war with Arion
- You start with no soldiers; bandits leave you alone until your band is ready. The main quest can be dropped from the Quests screen (free play)
- Saves from older versions are removed; every campaign starts from the beginning

### 1.67.0
- Courtyard editor: the arrow keys move the selected piece (0.5 m, 5 m with Shift, following the camera view); WASD still pans. The selected piece shows x / z (and direction) boxes: type a number and press Enter or "Move to position" to place it exactly; a wall shows the coordinates of both ends

### 1.66.0
- Courtyard editor: undo and redo. Every change (move, rotate, add, delete, wall split, wall sizes, reset to default) can be taken back with ↶ Undo or Ctrl+Z and done again with ↷ Redo or Ctrl+Y / Ctrl+Shift+Z; up to 100 steps

### 1.65.0
- Courtyard editor: walls are separate pieces. Add a wall anywhere, delete any wall (including the back wall), drag a whole wall or stretch it from its pink ends, rotate it in 15° steps, or split it in two to make a corner
- Wall ends snap to nearby wall ends and to the front wall corners; joined ends move together
- Adding a tower while a wall is selected puts it in the middle of that wall
- Only the front wall stays fixed: straight, gate in the middle, adjustable length
- The courtyard ground covers the walls and buildings; walkers never pass through walls

### 1.64.0
- Courtyard editor: walls are free. The front wall stays straight with the gate in the middle, but its length is adjustable; every other wall corner can be dragged, added or deleted, so a city can be widened, deepened or built as a hexagon or any other shape
- Towers can be added, moved, rotated and deleted anywhere; front wall towers and stairs slide along the front wall; inner wall stairs can be added, moved, flipped and deleted
- Every building, venue and prop can be rotated (the market and the arena turn in half turns)
- Overlaps no longer block a move: overlapping pieces are outlined in red and listed in the editor panel
- Walls, wall-walks, the ground and the trees around follow the new shape; sieges and walks work on angled walls

### 1.63.0
- Developer-only tools: the world map editor, the new courtyard editor and test mode are hidden unless the browser is unlocked with a private developer link
- Courtyard editor (desktop only): from a city or castle walk, move, rotate, add and delete buildings, venues and props, and change wall sizes; layouts are saved on that computer and can be exported
- In an edited courtyard the townsfolk walking network is built automatically

### 1.62.0
- Cities and castles are bigger so the new large arena (about 36 x 44 m) fits; the arena fight area leaves out the spectator stands and fighters start closer together
- New buildings: barracks, stable and training yard (castle), guildhall (the guild now has its own building), barracks and stable (city)
- New wall pieces: updated wall stairs (also on the inner city wall) and short towers with an arch at the inner city gate
- New courtyard props: fountain, lantern posts, banners, braziers, hay bales, supply wagon, armory display and barricades

### 1.61.1
- Music was too loud: the default volume is now half of before, and Settings has a new music volume slider (0–100%) that is remembered

### 1.61.0
- New music: three real tracks (Castle Breeze, Medieval Theme, Medieval Echoes) play one after another in a loop, on the menu, the world map and in settlement walks. The music fades out during battles and sieges and comes back on the map where it left off. The Music button in the menu still turns it on and off. The old generated music was removed

### 1.60.1
- New loading screen: the menu used to show while the game was still loading, with buttons that did nothing. Now a "Loading…" screen with a progress bar covers it, and the menu opens only when everything is ready. If loading takes very long, it suggests refreshing the page

### 1.60.0
- No more sloped settlement look: every city and castle sits on flattened ground, without the dark base wall around it
- The battle report now lists your companions: how many enemies each one brought down and whether they were wounded
- Talk before battle: frightened bandits may offer you tribute, or you can pay bandits to leave you alone. With an enemy lord you can try to negotiate (the chance depends on strength, relations and his personality) or offer gold not to fight (honourable lords refuse). A battle cry when you attack
- The battle no longer starts by itself: set up your troops, then press ⚔️ ATTACK
- Battle plan screen: order buttons moved up, smaller mini map, the info box on the left can be folded away. The camera is now tilted and can be turned (two fingers, or right mouse button) and zoomed, so hills are easy to see. Hills are a little higher and slopes are shaded

### 1.59.0
- Fixed: the "Enter and stay" button had disappeared from settlement panels since 1.53.0, so you could not enter cities or castles or walk around them. It is back, and so are city and castle walks (villages have no walk)
- Businesses can only be built in cities now. Old businesses in villages and castles close at the next payout and their building cost is refunded. Businesses pay every 21 days
- New look for armies on the world map: a properly shaped horse that steps its legs while moving and stands still when stopped, ridden by a helmeted horseman in mail with a cloak, holding the banner

### 1.58.0
- Longer days: one campaign day now lasts 15 seconds instead of 6. A trip from Kayıbalık to Yeşilova and back takes about 2½ days instead of 6. Food and wages per day stay the same, so trips and bandit hunts cost much less. Passive income (fiefs, cities, castles, businesses, mercenary pay) is doubled per day
- Day and night on the world map: evenings get gently darker and nights are dim but never pitch black. The date shows ☀️ or 🌙. Walking through a town happens by day or by night according to the hour on the map
- Army speed on the map depends on the slowest soldier: foot 12, all-cavalry 16, heavy armoured infantry 10.8. Hover the speed number to see why
- Carrying limit: food (2 per load), trade goods (1 per load) and items (2 load each) share one limit. The commander and pack animals carry 30, every foot soldier +2, every rider +4. An overloaded army is 25% slower. The Equipment tab shows load, food, goods and loot separately
- Bandits now leave some food and sometimes a low-tier sword or gambeson besides the usual gold. Food that does not fit is left behind
- Wages: when gold runs out, the debt builds up for 3 days with a warning before soldiers start to desert; the debt is paid automatically once you have gold. The clan window shows food use and wage debt
- Fix: the food number on the bottom bar was stuck at 45; it now shows the real amount

### 1.57.0
- Companions fight beside you: every hired companion now enters battle next to you, with their name above their head. They stay at your side and attack enemies that come near you. Their arms depend on profession and skill (a master veteran fights like a royal guard). A fallen companion is only wounded and is back with you after the battle. Companions do not count as troops
- Seasons: the calendar's seasons now matter. Spring: volunteers come 20% faster. Summer: dry roads, 5% faster travel. Autumn: harvest, food 20% cheaper, leaves turn orange. Winter: snow covers the map and battlefields, roads are 20% slower, food is 40% dearer, fewer volunteers. The date shows the season's icon; each new season is announced in the news; the clan window shows the current effect
- Achievements: 14 small goals with small rewards (first victory, 30 troops, a companion, a tournament win, 25 victories, your first fief, taking a castle by siege, capturing a lord, 5 friendly lords, marriage, a revolt, 5000 gold, 500 renown, your own kingdom). They are listed in the clan window
- Story-style tutorial: in a new campaign an old bard tells your story in 8 short chapters, each with one small goal (walk, enter a settlement, gather 10 men, buy food, win a fight, promote a soldier, hire a companion, reach 50 renown). You can switch it off on the first page or any later page, and turn it back on from the menu ("📖 Tutorial: On/Off"). Turning it off also silences the tips

### 1.56.0
- Bigger battlefield: in open-field battles the armies now start about 90 m apart instead of 60 m
- Bird's-eye deployment (15 seconds): before a field battle the camera rises above your army. Drag the screen to look around, pick a group (all / infantry / archers / cavalry), tap the ground or the map to place it, then give it a tactic (charge, flank, shield wall…). A placed group starts from its spot even if you then order it to charge or flank. The battle map now shows hills, hollows, water and woods
- Sloped battlefields: every field battle has its own gentle hills, hollows and tilt. High ground matters: blows from above hit harder, archers on high ground shoot further, and an enemy that holds the high ground likes to wait for you there
- Fewer trees: forest battlefields have about half as many trees, the armies' starting areas are clear, and there are no stray trees inside the field
- Smarter soldiers: they spread out over enemies instead of crowding one man; cavalry avoids braced spearmen and hunts archers and fleeing men; infantry advances together instead of running ahead alone and raises shields when arrows hit them; archers pick targets not tangled with their own men, step back from approaching infantry for a few seconds, and wounded soldiers defend more

### 1.55.0
- Lord personalities: every lord is honourable, ambitious or greedy (shown in the talk window and the encyclopedia). Greedy lords love gifts and cost 25% less to win over; ambitious lords join a stronger realm more easily; honourable lords reward tasks and mercy 1.5 times more. New "Give a gift (150 gold)" option when talking to a lord
- Kingdom laws (once you rule your own kingdom, in the clan window): tax (low / normal / heavy: 70% / 100% / 135% income, lords and towns like or resent it) and recruitment (normal / town militia: faster volunteers / feudal service: lords raise troops faster). Changing a law costs 25 influence and holds for 20 days
- Marriage: marry into a lord's family (relation 40+, 300 gold dowry) or a royal house (king's opinion 30+, 600 gold dowry; if you rule your own kingdom it also brings a 90-day pact and an alliance). Your spouse adds a little influence each day
- Espionage: send a spy (150 gold) to a foreign castle or city; after 2 days meet them for a report on the garrison, lords inside and the kingdom's campaigns, and pay 400 gold to stir up a revolt that scatters about half the garrison. A caught spy angers that kingdom
- Random world events now come every 30–45 days

### 1.54.0
- Random world events every 30–45 days: famine (food 60% dearer in one kingdom for 25 days, fewer volunteers), plague (a city's garrison shrinks; armies that stay near it lose men), harvest festival (food cheaper, villages full), refugees (take them as recruits or settle them in your village) and bandit uprisings (nearby gangs grow and a village is raided)
- Some events send a messenger who asks you to choose (open your granaries for 200 gold, donate at the festival, take in the refugees); active events show under the settlement name
- Tournaments: every 30–45 days a friendly city holds a 15-day tournament. Walk the city and enter its arena: 60 gold entry, three rounds against stronger fighters; the champion wins 450 gold, 10 renown and favour with that kingdom's lords. A defeat knocks you out until the next tournament
- Freeing a captured lord now gives +12 relation with him and +2 with his king (+10 / +2 from the dungeon)

### 1.53.0
- Captive lords: a lord whose army you beat in the field is usually taken prisoner (Kara Bey always escapes). You choose: ask for a ransom (his kingdom pays at once), set him free for nothing (+12 relation with him, +2 with his king), or throw him into the dungeon of your nearest castle or city (he and his king resent it)
- Dungeon: an imprisoned lord cannot raise a new army; his ransom grows 2% a day (up to 1.6x). Visit him from the settlement panel to talk, ransom him, free him, or, once you have your own kingdom, persuade him to join you (the chance grows with days in the cell and his opinion of you)
- Prisoners escape now and then (about 1% a day), and all go free if the castle changes hands; they show in the encyclopedia and are kept in saves and co-op

### 1.52.0
- Every conversation now uses the portrait window: lords (in their kingdom's colours), kings (open helmet and a gold crown), caravan masters, bandit leaders, the smith, the market trader, the innkeeper, mercenaries, the guild steward and the arena master each appear as a moving 3D figure with a line of speech
- Action prompts read "Talk to …" (for example "💬 Genç Bey Orhan ile konuş", "💬 Demirci Usta ile konuş")
- Encyclopedia: new Characters tab lists every tavern character by profession, with skill, effect, wage, where they are now and their story; tabs are ordered Kingdoms, Lords, Settlements, Characters, Troops

### 1.51.0
- Settlement panel: the line under the name shows who rules the place (its lord, the king in his seat, or "held directly by the king"); the "become a lord" hint is replaced by "Request a meeting" with the local lord or the king, greyed out while they are away
- Donations no longer raise settlement relations (the Donate button is gone); the mercenary contract moved to the left column
- Garrison card shows infantry / archer / cavalry counts and a Details button with the full troop list; the volunteer counts now head the recruit buttons
- Trade, Caravans and Businesses are separate buttons, each opening only its own page
- Caravans: up to 4 per player; no destination to pick. Each caravan trades on its own among the 10 cities nearest to where it was founded, picking the most profitable stop each time, and skips cities of kingdoms at war with its home kingdom or hostile to you. Old saves keep their caravan
- Businesses: up to 3 per settlement, unlocked by relation +20 / +35 / +50 (1 / 2 / 3); no relation needed in your own settlements; one of each type per place
- Siege: when preparations are done, the minimised settlement panel also shows an Attack button
- Tavern talk: the conversation window shows the person you talk to as a 3D model on the left, their words on the right and your choices below

### 1.50.0
- Tavern interior: walk up to the tavern door in a city or castle and press Action to go inside. The room has a hearth with a cooking pot, a bar, three tables, wall torches and a staircase, and it matches the outside of the building
- People inside: the innkeeper (feast, rumours), two mercenaries for hire, a cook, a server who walks around, a few guests, and the named NPCs who are in that tavern that day; walk up to someone and press Action to talk
- You can sit on any free bench or stool (a separate Sit button, F on desktop; press it again or walk to stand up); an NPC you hire leaves the table
- Leave through the door or with the retreat button; retreat inside the tavern only takes you back to the street
- Works in co-op (each player can be inside or outside). The model is downloaded only when you come near a tavern, and the city is not drawn while you are inside
- Long name labels are no longer cut off

### 1.49.0
- Win lords over (stage 6, part 2): once you have your own kingdom and a relation of +50 with a lord (+30 if he is unhappy with his king; a noble companion lowers it further), you can ask him to join your kingdom from the lord conversation window
- Two choices: he comes alone with his army (500 gold + 20 influence), or he brings his castle or city with him (1500-2500 gold + 50-80 influence); bringing land angers his old kingdom and may start a war
- His old kingdom appoints a new lord in his place, so the lord pool never empties
- Noble companions can be appointed as the lord of a castle or city of your kingdom; they leave your companions and become a loyal lord with a stronger army
- Fixed: relation values could show decimals when a noble companion was with you

### 1.48.0
- Companions (stage 6, part 1): 15 named NPCs with a profession (veteran soldier, merchant, physician, engineer, noble) and a skill level of 1–3 sit in city and castle taverns and move to another tavern every 10 days
- Talk to them in the tavern in a pop-up conversation (ask about their past and their skills, then offer them a place under your banner); up to 3 companions, each with a hiring fee and a small daily wage
- Effects: soldiers gain more experience (veteran), cheaper prices and better sales (merchant), part of the fallen soldiers survive wounded (physician), faster siege engines (engineer), more renown and better lord relations (noble)
- The innkeeper tells you where other NPCs were seen; your companions and their wages are listed in the clan panel
- Castles are bigger (112 x 58 m courtyard) and use the same arena, tavern, smithy and market buildings as cities

### 1.47.16
- Siege ballistas use the new ballista model: the turret turns and the arms tilt as before, the bolt disappears while reloading and the winch handle still spins
- The boiling oil cauldron uses the new model: the pot tips over the battlements when oil is poured and the oil glows while it is hot
- Corner towers and side towers use the new tower models outside, while the rooms inside stay as before (plank floor, ladder, roof hatch), so soldiers walk the same paths. The side towers' unused outer doorway is bricked up

### 1.47.15
- Wall walk no longer flickers: the walkway paving and trim stones of the wall model sat exactly on the wall body; paving is lifted and trim drawn in front
- Old houses replaced: the old stone house, the city barracks and the castle houses now use the new house models at full size
- The Merchants' and Warriors' Guild uses the tavern building model, with its notice board by the door

### 1.47.14
- Wall stairs no longer flicker against the wall (stair back sits inside the wall), and their rail is always on the courtyard side, so the top step opens straight onto the wall walk
- Wall pieces stop at the towers: no more battlements cutting through tower rooms; projecting towers keep a clear walkway to their door
- Castle walls are 8 m wider and city towers moved, so side towers no longer crowd the corner towers
- Arena: when a fight ends you stay for 4 seconds and a big WIN / LOSS / DRAW banner shows before you are walked out
- Desktop: E is now the Action key (ladders, gates, venues); bow/melee swap moved to X
- World map: WASD or arrow keys pan the map
- New music: chord-based tune with oud-like plucks, soft pads and frame drum; faster with drums in battle
- City crowd hum removed

### 1.47.13
- Arena fights start again (solo duel, group training and co-op); they were blocked since arena gold was turned off
- City and castle walls, gatehouse, gate doors and wall stairs now use the new Blender models
- Arena floor is packed earth instead of the flat sand slab
- Houses, keep, tavern, smithy and arena take their size from the updated models, so nothing overlaps

### 1.47.12
- City walk scene enlarged (128 x 88 m, inner wall moved back) so every new building fits
- Houses arranged in neighbourhoods (single, L-shaped and row houses), more houses in both courtyards
- Arena on the right after the gate, tavern, blacksmith, market (four stalls) and guild on the left, using the new Blender models
- New street network for guards, townsfolk and porters

### 1.47.11
- Settlement gates follow the model rotation: parties walk to the real gate of rotated cities and castles
- Tapping empty ground no longer sends the party to a far-away settlement (picks the model, its ground area or its visible label)
- Bandit hideouts use the new Blender models (forest camp, cave, palisade by region)
- City and castle walks use the new Blender keep, houses, well, market stalls, notice board, torch stands, barrels, crates and carts

### 1.47.10
- Villages auto-assigned to nearest city/castle: every city has 2 villages, every castle 1 (11 villages per kingdom)
- Removed the grey outline around settlements; lift reduced to 0.3 m
- Saved layouts older than the final map are replaced by the new default map

### 1.47.9
- Final map layout baked in as the default (15 cities, 25 castles, 55 villages)
- All settlements now sit 0.4 m above the ground with a foundation skirt so they no longer sink into the terrain

### 1.47.8
- Refreshed four village models (Kayra, Severia, Valen styles and livestock village)

### 1.47.7
- Updated all ten village models (kingdom styles and fishing, grain mill, livestock, lumber, mining villages)

### 1.47.6
- Natural-ground cities and castles now follow the terrain: walls and battlements slope with the ground, towers and gatehouse move up or down as whole pieces, flag poles follow their towers, with 1 m foundations
- Plaza, houses and courtyard stay on one level platform; flat settlements are unchanged

### 1.47.5
- Edit mode: natural-ground checkbox shows as on (locked) for sloped city styles

### 1.47.4
- Settlement edit mode: per-settlement option to keep natural ground (no terrain flattening) with a foundation skirt that reaches down the slope, for cities, castles and villages

### 1.47.3
- Settlement edit mode: rotate settlements (slider, 15 degree steps, or automatic facing the road); rotation is saved and exported with the layout

### 1.47.2
- Settlement edit mode: sloped city models can be chosen (loaded on demand; kept on natural terrain), isohips (contour lines with height tint) toggle, clouds hidden while editing

### 1.47.1
- Edit mode can export the settlement layout as a file; a built-in default layout slot lets a finished layout become the game's final map

### 1.47.0
- Added a settlement edit mode (menu: Edit settlements): bird's-eye camera up to the full map, no fog of war, add, remove, move settlements, choose kingdom, look and name
- Saved layouts apply on next start (roads, clearings and flat ground follow the new places); reset to default is available

### 1.46.1
- World map cities use the new Flat city models and castles use the updated castle models (all five kingdoms)
- Sloped city models are used only if the ground under a city is steep (not loaded otherwise, saving download size)

### 1.46.0
- World map: all 85 settlements are drawn with the Blender models (5 kingdom styles for villages, cities and castles, plus fishing, grain mill, livestock, lumber and mining village types by terrain)
- Settlement banners and accent stripes are painted in the owner's colour and change when a settlement is captured; building style stays with the original kingdom
- Models are merged by material (7-18 draw calls each) and share geometry; the old coded buildings remain as a fallback when a model cannot load
- Gates face the longest road; model files are added to the offline cache

### 1.45.0
- Settings: Power saving frame cap (60 / 30 / unlimited, default 60) and idle drawing (menu 24 fps, paused 8 fps)
- Settings: Quality Low / Medium / High / Ultra (resolution cap, shadow type and size, shadows refreshed every 2nd frame); defaults High on phones, Ultra on desktop
- Settings: High performance mode toggle (applies on next launch; off by default on phones)
- Arena gold prize turned off for now (weapon mastery only); arena rework comes later
- Heavy Crossbow equipped on the commander is now shown as a crossbow instead of a bow
- Siege preparation (owner, method, progress, joiners) is now stored in saves

### 1.44.0
- Short stone arch bridges with humped cobble deck, parapets, piers and cutwaters; units walk the hump
- River tributary mouths blend into the main river without seams (opaque water, colour blend)
- Settlement panel: minimize (−/+) button; siege progress (method, %, days) stays in the header and the panel minimizes when a siege starts
- City trade page: goods on the left, caravan and business on the right, Back button
- Co-op: players count as together only within 20 units (battles, sieges, encounters)
- Co-op: a guest attacked alone fights a real battle on the host's device; the host watches from a high spectator camera (and vice versa)
- Co-op city walk: the player outside stays frozen on the world map; both walk with full control when both lodge in the city; the guest can start a walk too
- One siege per settlement: the partner joins instead of starting a second siege; owner's cancel ends it for everyone; a won battle keeps siege progress, a lost one breaks it; joiners fight in the assault

### 1.43.0
- New terrain read from the grayscale height map (black = valley, white = peak): valleys, hills and peaks follow the drawing; hills are gentle but mountains rise steeply above ~560 m and only the summits (above 1000 m) are impassable; passes between peaks stay open
- Rivers follow the map's valleys; roads avoid summits; rocky peaks, snowy northeast and kingdom-colored ground (green Valen, olive Arion, steppe Kayra, sand Safarid, frost Severia)
- Cities sit in low valleys near rivers, castles on hills, villages on plains and hill feet; Aetolya is in the central valley and Kastron on the castle hill
- Ground color follows height: green valleys, dry grass on hills, earth and rock on peaks; hill slopes have pine and oak woods and rocks
- The minimap shows the relief with contour lines

### 1.42.0
- Businesses: build a mill, smithy, weaving workshop or inn in your own settlement or one with relation 30+ (one per settlement, at most 4)
- Every 30 days a business sells its goods at the nearest city's market price and pays its upkeep; the inn earns from relation and visiting caravans
- Three loss months in a row close a business; raided settlements earn nothing; capture by a hostile kingdom closes it; selling returns half the cost
- Businesses are saved and shown to the co-op partner

### 1.41.1
- World map overhaul: each of the 5 kingdoms has its own ground look (grassland, forest, steppe, desert)
- Slopes and heights are shaded, and the ground has a soft noise texture
- Trees and rocks change with the region; deserts have no forests
- Smoother, more natural hills and mountains
- Forests are now clear regions; travel through them is slower

### 1.41.0
- Own trade caravan: found it in a friendly city for 800 gold (200 of it is its capital) and pick the destination city
- The caravan buys the most profitable good, sells it at the other city at market prices and shifts those prices; you get 80% of the profit, 20% grows its capital; losses come out of its capital
- Enemy lords and bandits can stop it: you have 20 seconds to reach it and fight, otherwise the fight is resolved; a robbed caravan loses goods and capital
- Disband it in a city for 300 gold plus its capital; the caravan is kept in saves and shown to the co-op partner

### 1.40.0
- Tap any settlement to walk to its entrance: castles and cities through the south gate, villages from any side; the window opens on arrival
- New settlement window with three columns, relation and garrison bars, and a live picture of the settlement as its header

### 1.39.0
- Trade goods: grain 12, iron 50, cloth 120; bought and sold in the 15 cities with regional prices that shift with trade; cargo limit is twice the troop count

### 1.38.9
- Alliance: offered at trust 70 with a pact; allied kingdoms do not declare war; breaking it costs 60 trust there and 15 elsewhere
- Allied lords within 300 m may come to help in your sieges and defenses

### 1.38.8
- Non-aggression pact: 30/60/90 days for 200/350/500 gold, needs trust 40; breaking it costs 40 trust there and 10 elsewhere
- Starting a war by besieging a neutral castle or city now lowers trust too

### 1.38.7
- Kingdom trust (0-100, starts 50): breaking a truce -20 there and -5 elsewhere, other war starts -10, gifts +3, +5 every 30 days at peace
- King personalities: warlike, merchant and cautious; they change war declarations, peace terms and gifts
- Trust and personality shown on the kingdoms and diplomacy screens

### 1.38.6
- Settlement relation tiers: -20 or lower is hostile (no entry or dealings, only asking a lord or king for talks); -10 to -19 suspicious (no volunteers); -1 to -9 one volunteer
- Your own places stay open whatever the relation

### 1.38.5
- World map shows a small siege camp next to a besieged castle or city.
- Settlement relation (-100..100): below 0 no volunteers, below 30 only half; raised by donations (100 gold), village tasks and clearing bandits nearby; lowered by raids on your places and battles lost nearby.

### 1.38.4
- Wall stones: three piles of five on the front wall; defenders throw with the Action button (AI throws every 8 s), knocking down attackers and climbers below.

### 1.38.3
- Defeat ending: if every city and castle belongs to one AI kingdom, a defeat story is shown once; you can keep watching.

### 1.38.2
- Closed gates (hostile relation or war) now also block food, feast, volunteer recruiting and new quests; the panel says why. Quest delivery, mercenary contract, garrison and siege buttons are unchanged.

### 1.38.1
- Every non-hostile settlement can be entered; a kingdom with relation -20 or lower counts as hostile even without war, and its castles, cities and villages keep the gates closed
- Walking around is now possible in every castle and city you can enter, not only your own; foreign guards wear their kingdom's colors

### 1.38.0
- World edge 50% longer (2880 x 2880 m); terrain, river and pathfinding grids, camera and minimap scaled to match
- Kingdoms redrawn by region: Kayra east, Safarid south, Arion west, Severia northeast, Valen northwest; each has exactly 3 cities, 5 castles and 9 villages (85 settlements); villages follow their parent castle or city
- Three new river lines; the tributary ends on the main river's centerline with matching water level, so no overflow at the junction
- Bridges are short and perpendicular to the banks, one per 120 m on the same river; roads route to the bridge mouths and around river bends (no road through water)
- Minimap shows only cities, castles, rivers, white bridge dots, caravans and discovered camps (no roads or villages)
- Five regional bandit camps start hidden, are discovered within 180 m, and respawn hidden at a new spot in their own region; trees are cleared at the camp
- Old saves keep player progress, diplomacy and owned castles/cities; positions, lords and bandits come from the new world

### 1.37.0
- World map is twice as large (1920 m square); 3 rivers extend to the edges and a new river, Buzçay, runs in the north; 77 settlements, road network rebuilt
- Two new kingdoms: Severia Principality (Knez Yaropolk, Severgrad) and Valen Kingdom (King Lothar, Valenburg); every AI kingdom has 4 cities, 5 castles and 6 lords (30 lords in total)
- Diplomacy, Kingdoms screen, Encyclopedia and saves support 5 kingdoms; old 3-kingdom saves are padded with safe defaults
- Trade caravans: 10 caravans travel between cities along roads; buy food from friendly caravans, ambush and loot them (relation -20, war); enemy lords and strong bandits also loot them
- Bandit hideouts: 7 forest camps with stake fence, tents and campfire; raid gives 95-160 loot, +5 renown, 55% chance to free 2-5 captive soldiers; rebuilt elsewhere after 6 minutes

### 1.36.12
- First Blender model in the game: a detailed stone-and-timber house (stone ground floor with arched door and windows, jettied half-timbered upper floor, mossy shingle roof with cross gable, chimney, side awning, barrels, crates, wall wheel) in the city outer courtyard walk/siege scene; collision matches its footprint.
- GLB loader (GLTFLoader via importmap addons); assets/tasev.glb (479 KB, ~4,700 triangles, 9 draw calls); game waits up to 8 s for models and falls back to the old code-built house if the file is missing.
- Source split into src/ parts with build.js (index.html is generated; edit src/ then run node build.js).

### 1.36.11
- Smith's hammer and anvil sound now only plays within a few metres of the anvil and fades out smoothly by about 9 m; a soft crowd murmur plays while walking in a settlement (a little louder near crowds) and fades out when you leave or a battle starts
- Arena: fighters use wooden training swords/staves and wooden shields (your real gear stays put and is hidden during the match); hits raise dust with a wooden knock instead of blood; the HUD shows "Arena Dövüşü", your health bar and the fight buttons (it no longer stays in passive Walk mode)
- Arena: a fighter whose health runs out faints, lies on the ground for a few seconds, then gets up and walks out through the arena gate (AI fighters leave the arena, a player gets control back outside and cannot walk back in until the match ends)
- Arena ÇEKİL now only ends the match: you stay in the settlement, are placed right in front of the arena entrance in Walk mode with your normal gear, no prize
- Touch buttons on the right use one layout everywhere: Eylem, İT, AT, YAY on the top row and BLOK and SALDIR right below them (AT and YAY are dimmed in the arena)

### 1.36.10
- Walk mode venues placed in free courtyard corners (clear of paths, stair exits, wells and houses): city has market, smithy, tavern, guild and arena; castle has smithy, market, tavern and training arena; solid to walk into, only shown while walking
- Eylem opens each venue's window: smithy upgrades the equipped weapon/armour/horse/bow up to +3 (bonus stored per item and saved) and sells crafted gear including the heavy crossbow; market buys/sells food and hires a rider; tavern feast (+15 morale), two veteran mercenaries and war rumours; city guild gives a contract and takes donations (+5 renown)
- Arena: solo duel against a champion, group drill (you + 2 guards vs 3 gladiators), 2P co-op duel (1v1) and co-op tournament (2 players vs 4 champions); nobody dies — a fighter whose health runs out yields and drops; only arena fighters can hit each other; the winner gets gold and weapon skill and everyone returns to the walk
- Living city: torch flames with embers, chimney smoke from the smithy and tavern, a smith hammering the anvil with sparks, merchants and customers at the stalls, people chatting at the tavern door and porters carrying sacks
- Co-op: guest venue actions run on the host (gold and save update there); arena and porter state synced to the guest
- Fix: dark wood beams are back on houses, wells, the anvil stump and siege engines (the material had been swallowed by a comment in 1.36.8 and rendered white)
- Fix: in catapult sieges wall defenders flee the breach section along the wall walk once the catapult starts hitting, archers are no longer posted there, and nobody is left standing in the air after the breach opens
- Blacksmith: apron and a 3D smithing hammer instead of sword swings; rhythmic anvil strikes with sparks and a quiet clang; standing next to the smith also opens the smithy with Eylem
- Test mode: a ☠️ Düşmanı öldür button in the battle HUD (only while test mode is on) defeats every enemy at once to skip battles quickly; works for the co-op guest too

### 1.36.9
- Defense ballistas on the front corner tower roofs of castles and cities: AI crew aims at ram/tower pushers first; a defending player takes over with Eylem ("Balistayı kullan"), aims with the crosshair, fires with attack, releases with Eylem; bolts break shields (75% through), knock soldiers down and splinter the ram or siege tower
- Boiling oil cauldron above the main gate replaces the old invisible oil: 12 s heating, tipping pot, falling stream, burning ground with flames and smoke, area damage 70→35 plus burn; AI pours when 3+ attackers or the ram is at the gate; a defending player pours with Eylem ("Kızgın yağı dök")
- New troop 3. Sv. Ağır Arbaletçi (hxb), an alternative upgrade from 2. Sv. Kıdemli Okçu; about 45% of tier-3 crossbowmen in lord armies and garrisons are heavy; longest reload, fastest bolt, pierces armour and often shields
- New item Ağır Arbalet (b4): no draw, fires at once, 1.9 s reload, pierces armour and shields; rare top-tier loot
- Ballista and oil state synced to the co-op guest; shield backs are wood with a thin iron rim instead of a bright disc

### 1.36.8
- Metal armour, helmets and blades now reflect a small sky/horizon environment map (only metal materials; terrain and walls keep their lighting). Reflection is dimmer in rain, fog and at night.
- Stone walls, roof tiles, thatch, plaster, planks, cobbles and yard dirt get subtle bump relief from their own textures.
- Soft contact shadows under soldiers and horses near the camera, drawn in a single instanced call; works for the co-op guest too.
- Soldier detail: belt pouch, skirt hem trim, and for heavy armour a breastplate ridge, hip plates (tassets) and shoulder rivets.
- More detailed heavy crossbow model: shoulder stock, steel prod, spanning stirrup, loaded bolt and trigger.

### 1.36.7
- World map vision radius is 50% larger (70 → 105), on the map and the minimap.
- 50% more roaming bandit gangs (16 → 24); camps are placed on valid dry land away from rivers, settlements and the map edge. Old saves get the new gangs automatically.
- Co-op: the guest's character is tied to their Firebase account in the save. Rejoining the same saved campaign skips the character screen; a new account creates its own character.
- Battle report shows a separate "Müttefik Birlikler" section (co-op partner, army lords, castle garrison) with XP, kills, dead, wounded and remaining; hidden when fighting alone.
- Connection (ms) indicator moved from the bottom-left to the top-left, next to a new live FPS counter; it never covers the order bar, menus or the minimap.
- Fleeing bandits no longer jitter at riverbanks and bridges: flee decisions have hysteresis, flee direction is chosen among dry routes and turns smoothly, and they wait at a safe distance instead of walking back to a camp the player is guarding.

### 1.36.6
- World map: the events box moves above the open settlement panel and returns when it closes.
- New trebuchet: winch, counterweight, sling; swing, release, rewind and reload animation; the stone leaves from the sling.
- New battering ram: roofed shed with hides, chains, iron head; pull-back, hit and recoil animation, wheels roll, the gate shakes.
- Siege field trenches, sandbags, barricades, stakes and the trebuchet block the player and soldiers; AI walks around them.
- Breach: no floating stone strip or archers; a stepped rubble ramp is walked up and down; breach sides are solid.
- Courtyard props keep clear of stairs and the breach; soldiers slide around carts and crates instead of getting stuck.
- Climbing ladders and in walk mode, the sword goes to the belt (spear/two-hander on the back), shield and bow on the back; restored afterwards.
- Courtyard cobbles and mud roads no longer flicker (no overlapping ground layers).
- Kingdoms screen shows who your own house is at war with (including your liege's or employer's wars).
- Defenders no longer stall at stair landings; tower sieges finish reliably.

### 1.36.5
- - No more soldier floating above the city's inner gate: inner wall archers stand only on real wall walk, and the inner gate towers and gap are not walkable.
- - Brighter, clearer lighting: soft fill light from the far side of the sun, lighter sky/ground bounce, gentler fog; shaded courtyards, alleys and tower rooms no longer go murky.
- - The stone stairs from the wall walk lean against the inner face of the wall (parallel to it) instead of sticking out into the courtyard; each has a full-height landing level with the wall walk. The catapult breach moved a little outward so the stair beside the gate stays clear.
- - Courtyard props are checked against walls, towers, stairs and buildings; nothing sits inside a wall any more.
- - House roofs have a natural ~30° pitch with wide eaves; the well has a low wooden gable roof.
- - The keep's corner turrets have stone battlements instead of tall red cones.
- - Merlons no longer run through tower rooms, and the wooden ladder inside a tower has a body you cannot walk into.
- - The inner-wall stair's top landing rises from the ground and joins the last step and the wall walk.

### 1.36.4
- - Wall walk: you can no longer walk into merlons, wall bodies or closed tower walls; door openings match the doors.
- - New context "Eylem" button left of İT (desktop: C): use a ladder, climb down, board the siege tower, push or let go of the ram. Ladders no longer climb by themselves.
- - On a tower top, İT/AT/YAY and Eylem move above BLOK/SALDIR and return when you climb down.
- - Tower-top stair hole is open and visible with a railing; you cannot walk into it, you climb down with "İn".
- - The camera comes close inside every tower room (small towers too) and stays inside, so you see yourself and the ladder.
- - City inner-wall stairs now stand on the inner-courtyard side, against the wall face; attackers must take the inner gate first.
- - New siege tower: storeys, cross bracing, wheels on axles, inner ladder, plank bridge with side boards.
- - Climbing goes rung by rung at a real pace, and you can stop or go back down with the stick. From the siege tower top you walk across the bridge onto the wall and can walk back and climb down again.
- - Defending allies no longer stand idle: they keep their place but meet threats on their level, go up to the wall above ladders, the tower bridge and the ram, and find paths through stairs, towers and courtyards.
- - Routed attackers on the siege tower climb down instead of getting stuck; soldiers on the bridge fight whoever holds the bridge end.

### 1.36.3
- World map: houses, the city hall, suburbs, windmills, village fields and haystacks no longer overlap each other, the walls, towers or roads
- Walking along the back wall no longer teleports you to the front wall stairs
- Enemy and allied soldiers find their way along the wall walk through tower rooms, up the tower ladders to the tower tops, and onto the side and back walls
- Tower roof hatch has a wooden frame so the ladder exit is easy to see
- City inner wall has two stone stairs from the outer courtyard; player and soldiers can climb up and come down
- Defenders who leave the wall forget their wall position, so a siege no longer stalls on a stuck archer

### 1.36.2
- - Realistic arrow physics: full-draw arrows fly at about 55 m/s under real gravity (about 2 m drop at 35 m); the camera can look further up. Fast arrows are stepped so they cannot pass through soldiers.
- - Hollow towers: the wall walk passes through the corner towers and continues along the side and back walls; every tower, including the front archer towers, has a wooden ladder inside up to a roof hatch.
- - Tower sentries face outward.
- - The keep entrance steps can be climbed; the wall plinth no longer blocks the gate passage.
- - The road to the gate fades into the grass; citizens spread out at their stops.

### 1.36.1
- - Arrows now leave along the crosshair direction (no automatic ballistic correction); draw time sets arrow speed. Holding a full draw too long makes the aim tremble and adds release spread.
- - Siege: floating field trees and rocks are hidden; the camera stops in front of walls, towers, stairs and houses instead of going inside.
- - Siege notice is a thin single line that fades after 4 seconds (a thin progress bar stays) and reappears when the situation changes.
- - Walk mode: citizens and patrols move along clear paths in the courtyard; citizens' arms hang naturally; guards stand at ease with sword lowered and shield at the side; touch combat buttons are hidden.

### 1.36.0
- Walk mode: the commander carries no weapon or shield and cannot attack; only the WITHDRAW button stays on screen (strength bar, siege bar, command buttons, help strip and HP panel hidden)
- Walk mode: on entry a notice "press WITHDRAW to leave" shows for 5 seconds
- Walk mode: townsfolk (men, women, straw hats, headscarves) walk between spots or stand chatting; garrison guards stand in front of and inside the gate (and at the city's inner gate)
- Siege trenches look real: dug pit with plank-lined edges and stakes, soft heaped spoil mounds, brush bundles, dropped shovels
- Routed attackers in the courtyard run out through the broken gate or breach instead of getting stuck on buildings
- Attacking archers take cover behind the mantlets while dueling wall archers (charge order, clear weather)
- Archer entry goals are correct when the scene is mirrored (defending)

### 1.35.0
- Siege collisions: carts, barrels, crates, hay and the fence are solid; the ram stays solid after the gate breaks and rolls back so it does not block the gate
- Gate towers no longer overlap the wall walk (walking along the wall no longer passes through them)
- Map cities: houses no longer clip into walls, towers or the keep
- Villages show which castle/city and kingdom they belong to (map label and settlement menu)
- Battle strength bar moved to the very top of the screen
- Courtyard ground: cobblestone in cities, packed earth with stone paths in castles; muddy approach road outside
- Houses: textured plaster in three tones, clay tile roofs, window frames, shutters, door frames, threshold stones, porch roofs, gable boards, chimney caps
- Siege surroundings: siege trenches with earth banks, wheeled mantlets, gabions in front of the catapult, attacker camp with tents and a campfire, trees and rocks (solid); siege works are hidden in walk mode
- Added YOL_PLANI.md (roadmap, in Turkish)

### 1.34.0
- Diplomacy screen (Kingdoms → Diplomacy): power balance, gifts, declare war with a war goal (land with a chosen target, tribute, or breaking their armies)
- War tracking: war score from battles won/lost, settlements taken/lost and raided villages; peace terms follow the score and the goal (victory peace with a ceded castle or tribute paid to you, white peace, or tribute you pay); losing kingdoms send envoys offering tribute for peace
- Inner city gate now blocks everyone while closed; inner wall archers stay on the wall until it breaks; corner and gate towers are solid; removed the odd slanted stair railings
- Detailed courtyard buildings: timber framing, windows, shutters, doors, chimneys, two storeys, a real stable; barrels, crates, carts and hay in the courtyards
- Every castle and city on the map looks different (shape, round or square towers, keep, houses); cities have suburbs and windmills; villages have fields, fences, haystacks, wells, windmills or barns
- Walk around your own castle or city from the settlement menu (co-op partner in the same place joins); guards on the walls and patrols in the courtyard

### 1.33.0
- Three save slots: 1 autosave + 2 manual slots, in solo and in co-op (cloud)
- Map camera: no more shaking, two-finger twist turns the right way, two-finger up/down drag tilts the view down to the horizon, the map no longer slides while you travel
- Compass icon instead of the target icon; the minimap shows a direction arrow and a north marker
- Your own lords talk about the current wars and only besiege castles on your order (new siege-order buttons in their talk window)
- Lords no longer set up a siege where you are already besieging
- Warband-style castles: stone block texture, battlements, square towers, gatehouse, tall keep and timber houses, both on the world map and in sieges; siege walls are taller

### 1.32.0
- New character creation screen: the portrait is drawn live from the real 3D commander model (bare-headed), not a flat drawing.
- 5 faces (skin tone, head shape, nose, eye spacing, brows), 3 hair colours (black, brown, blond); men choose bearded or beardless, women short or long hair. Your commander looks like this in battle too (and your co-op friend sees it).
- 10 banner patterns (star, crescent, three crescents, cross, diagonal band, three dots, tower, sword, sun, chevrons) and 10 colours (blue, purple, green, navy, brown, black, silver, pink, olive, white), each chosen in its own popup. The pattern appears on your banners, castles and the map.

### 1.31.0
- Siege engines take time to build on the world map, and time flows by itself while they are built: ladder 1 day, ram 3 days, siege tower 8 days, catapult 8 days. The settlement panel shows the progress; when it is ready, "Attack" starts the assault. You can switch method or give up. Joining a lord's siege needs no building (his engines are ready).
- Castle and city courtyards have buildings: a keep, barracks, houses, a stable and a well. They block movement and arrows.
- Siege balance: an assault with an army equal to the garrison now usually fails; about 1.5x the garrison is needed. Defenders are protected by walls and stone, climbers are vulnerable, boiling oil is poured on those beating the gate, the gate is much tougher (swords barely hurt it), and a few townsfolk volunteer as archers on the walls (they are not counted as prisoners or loot).
- Attacking archers follow into the castle once the way is open.

### 1.30.0
- Bigger castles and cities in siege battles (castle 72 m wide, city 88 m), with side and back walls, corner towers and gate towers.
- Walkable wall walk: ladders and the siege tower now lead onto the top of the wall, not straight into the courtyard. Stone staircases lead down from the wall walk into the courtyard (and up again). Battlements on the outer edge shield those on the wall from arrows shot from outside.
- Ladder climbing has its own animation (hands and feet step by step).
- Siege tower: no more teleporting. Soldiers enter from the open back, climb the ladder inside and cross a drawbridge that lowers onto the wall walk.
- The ram, siege tower and catapult are solid; nobody walks through them.
- Catapult is now available against castles too.
- Defenders: archers are spread evenly along the whole wall (one no longer floats above the gate; the gate has a real walkway over it), and part of the garrison infantry guards the wall walk and meets climbers at the top. Soldiers on different levels (ground, wall) find the stairs to reach each other.
- Attacking archers follow the infantry into the castle once the way is open and the wall archers are gone or the enemy is inside.
- Fixed: soldiers could slip through the wall; movement across the wall is now blocked unless through the gate, breach, ladder or tower.

### 1.29.0
- Free map: drag with one finger to scroll the world map away from your party (two fingers zoom and rotate; on a computer the right mouse button rotates and tilts). The 🎯 button lights up while you look elsewhere and brings the camera back to your party.
- Fog of war: settlements are always visible, but lords, bandits and bounty hunters are only shown on the map and minimap within sight of your own party. In co-op each player sees around their own party. The minimap draws your sight circle.

### 1.28.0
- Fixed: battle order buttons (Charge, Follow, Line…) did nothing once the fight started; the look area on the right covered the bottom order bar.
- The battle order bar now fits on phone screens (smaller text, key numbers hidden on touch, icons hidden on narrow screens).
- Settlement panel: Exit button at the top right; other actions in order, then food and tavern; recruit buttons stay fixed in a bottom row and grey out when no volunteers are left.
- Battle result screen: morale, commander XP and loot on top, then a table per troop type with XP earned, kills, dead, wounded and remaining.
- Wounded soldiers: some fallen soldiers survive wounded after a won battle or a retreat, and rejoin the party one by one (faster inside a settlement).
- Lord window: kingdom, troops, power and relation shown as large bold boxes; "your power" and the side line removed.
- Encyclopedia: tapping a settlement centres the map on it; the target button returns the camera to your party.

### 1.27.0
- Fixed: an AI lord chasing another lord no longer waits forever at the gate when the target takes shelter in a castle or city; the chase is dropped.
- Fixed: lords no longer get stuck on a thin tongue of water at the river bank; path finding now goes around it.

### 1.26.0
- New four-page opening story (the realm, the home, the ashes, the oath) shown over the game world with its own camera per page, a burning village on the third page, and a Skip button. Names, dynasty and Bey/Hatun are filled in.
- After the first quest (10 soldiers) the player chooses: continue the story, or skip it and play freely (main quests and their rewards close; village, castle and lord tasks remain).
- The world is paused while a story window is open. In co-op only the host sees the story and makes the choice; the guest sees a short waiting notice.
- Later story texts now use the character's name, title and dynasty.

### 1.25.0
- Character creation before a new campaign: gender, first name, surname, dynasty name (defaults to the surname), banner colour (blue, purple, green, navy), a Random button and a live portrait. The name box was removed from the title screen.
- Gender changes looks and title only (Bey / Hatun): female commanders have no beard or moustache and wear braids. Stats are the same.
- The dynasty name replaces "Sancak": the clan is "<Dynasty> Hanesi", the founded kingdom "<Dynasty> Krallığı". The banner colour paints your troops, roofs, banners and map labels; the companion takes another colour.
- Co-op: the host creates the character and dynasty for a new campaign; the guest creates a character before joining, saved in the co-op save. Names are cleaned to letters, spaces and hyphens.
- Old saves keep their names and the "Sancak" dynasty in blue.

### 1.24.0
- New kingdoms: Kayra Beyliği (turquoise, Göktürk-style golden wolf banner; Turak Han; Batur, Mengü, Konur Bey), Safarid Sultanlığı (yellow-orange, Mamluk-style crescent banner; Sultan Kalav; Emir Sungur, Aybek, Kutuz), Arion Krallığı (dark red, Byzantine-style double-headed eagle; Kral Andron; Dük Niketas, Laskaris, Palas).
- Each kingdom has a capital, a second city and three castles (new castle: Mermerhisar). Villages renamed to fit their kingdom. Army mix differs per kingdom (Kayra horse archers, Safarid heavy cavalry, Arion spear infantry).
- Banners wave on every castle and city in the owner's colours and change when it is captured; lords carry their banner on the map; the Kingdoms screen shows each banner.
- Bandits are now near-black on the map and minimap.
- Three white bounty-hunter bands (Ak Kurtlar, Ak Şahinler, Ak Yeminliler): no kingdom, they hunt bandits near their camps and fight them on the map. They only fight the player if the player locks on and attacks them; they leave the story bandits alone.
- Story villain is now Dük Palas of Arion. The companion party is purple.
- Old saves: the player's own places and fiefs are kept, other places go to the new kingdoms; bounty hunters are added.

### 1.23.0
- New title screen over the rotating landscape: single-player continue / new, Co-op, Settings.
- Settings screen (battle tempo, battle camera, mobile controls, new look sensitivity slider, music, tips), opened from the title screen and from the in-game menu.
- Separate co-op screen: Google sign-in, host a new co-op campaign or pick a saved one, or join with a code. Co-op saves belong to the host only.
- Co-op is played only with both players: the campaign starts automatically when the friend joins. If either player drops, the game pauses for both; after 15 s the host saves and both may exit. If the player returns, the game resumes. A player leaving via the menu saves the campaign immediately.
- Autosave every 15 s and right before each battle (the middle of a battle is never saved).
### 1.22.0 — Battle pace setting and smarter sword swings
- **Battle pace setting** (menu → Settings): Fast (the old pace, soldiers fall in a few blows), **Normal** (new default, soldiers take about 1.6 times as many blows) and Long (about 2.2 times). It applies to everyone, horses included. In co-op the host's setting is used.
- **Armour stops arrows better:** bows lose up to 35% more damage against armoured soldiers (crossbows still pierce armour).
- **The swing follows your view:** look up and the sword comes down from higher, look down and you swing low with your body bent forward (for fallen or kneeling enemies, or infantry seen from the saddle).
- **The type of swing follows the enemy** when you tap or click without a swipe: an enemy on your left gets a right-to-left cut, one on your right a left-to-right cut, one in front and a little away a thrust, a fallen or kneeling enemy an overhead blow, and close enemies get a mix of cuts and overhead blows. Enemy soldiers mostly choose their swings the same way.
- **New mounted cuts:** on horseback the rider chops from above on the left side when the enemy is on the horse's left or you look left, and on the right side otherwise; riders coming head-on get a horizontal cut. Enemy riders use them too.
- Swiping or moving the mouse before attacking still picks the swing yourself.

### 1.21.0 — A wider world and real rivers
- **The world map is 1.5 times larger** (1350 x 1350). Every town, castle, village and bandit camp keeps its place relative to the others, so travel takes longer; armies on the map march a little faster (about 15%) to make up for it. Edge mountains, forests and terrain cover the new area.
- **Three real rivers replace the old scattered streams:** the Ulu Irmak crosses the whole south, the Gümüşdere comes down from the western mountains and joins it, and the Akçay winds from the north to the east edge. They start narrow in the mountains, widen downstream, meander, and cut valleys with grassy banks into the land.
- **No random crossing:** nobody can walk into a river. Rivers can only be crossed on stone bridges (wherever a road meets a river) or at a few shallow fords (light water with stepping stones, slow to cross). Players, lords and bandits find their own way to the nearest bridge or ford; clicking on the water sends you to the nearest bank.
- Rivers, bridges and fords are shown on the minimap. A battle fought near a river gets a stream on the battlefield.
- Old saves are moved onto the bigger map automatically.

### 1.20.0 — Bracing spears, wounded and fleeing soldiers
- **Spearmen brace against cavalry:** when a horse comes galloping at them (between 2.6 and 10 m away), foot spearmen turn to face it, kneel on one knee, plant the butt of the spear by their hip and point the head up at the horse's chest. Once the rider is on top of them they get up and fight.
- **The wounded limp:** a soldier below 35% health cannot bend his right leg, drops on that step and sways as he walks.
- **Fleeing soldiers throw away their shields:** the shield falls to the ground and stays there; they run pumping their arms and look back over their shoulder now and then.
- **Archers widen their stance** while aiming.
- **Blood marks follow the slope** of the ground instead of sinking into hillsides.
- Fix: after switching from the bow back to the sword, the forearm and wrist could stay twisted.

### 1.19.0 — Fluid hit feel
- **The game never slows down for a hit any more.** The old random screen shake and the whole-game slow motion on heavy hits are gone.
- **Your own arm catches:** when your blade lands, only your swing pauses for a split second (0.05 s, 0.07 s on heavy hits), as if it bit into the target. Everyone else keeps moving.
- **The camera is nudged in the direction of the blow:** a cut from the right pushes the view left, an overhead blow dips it; it settles back at once. Being hit jolts the view up and flashes the screen edges red.
- **Hit marker:** a red cross on the crosshair when you hit, a bigger one when you kill, a grey one when your blow is blocked, with the damage number next to it.
- **Blocked blows bounce:** a sword that strikes a shield is thrown back up and to the side instead of snapping back to guard.
- **Speed bonus** (commander on foot): running into your blow hits up to 22% harder, backing away up to 12% softer; striking from too close (under 0.85 m) with a sword hits 25% softer.
- **Moving while swinging** is faster (3.3 instead of 2.5), so attacks no longer stall you.

### 1.18.0 — Attack button also aims (touch screens)
- On phones the **SALDIR** button now also works as the look area: while you hold it, sliding your finger turns the camera and the aim, just like the right side of the screen.
- So one thumb can hold the attack, aim and release: hold to raise the weapon or draw the bow, slide to aim, lift to strike or shoot.
- The direction of a sword blow is picked from the first slide after pressing (like the last mouse movement on a computer); with no slide the blows alternate. A quick tap still strikes at once.
- The button label and the battle tip explain the new control.

### 1.17.0 — Hold to attack, real bow drawing
- **Hold the attack button:** the weapon stays raised for as long as you hold it and comes down when you let go. A blow held for a moment hits up to 35% harder. Pressing block while the weapon is raised cancels the blow (feint). Holding drains a little stamina; after 3 seconds the blow falls by itself.
- **On touch screens:** press and hold the attack button; slide your finger to choose the direction of the blow; lift to strike. A quick tap still strikes at once.
- **Drawing the bow:** hold attack to draw, release to shoot. The further you draw, the faster, further and harder the arrow flies; a quick tap only gives a weak arrow. While drawing the camera zooms in a little and the crosshair narrows; it turns orange at full draw. Holding at full draw for too long makes the aim shake. The crossbow still shoots at once.
- **New bow stance:** archers stand side-on, the left arm holds the bow upright towards the target, the right hand pulls the string back to the cheek. The string bends into a V and the arrow sits on the bow. When the arrow is loosed the string snaps and the hand flies back. Soldier archers lower the bow between shots and draw before each one (their rate of fire is unchanged).
- **Smooth aiming:** the aim angle no longer jumps when you look up at the sky, and a mounted archer's body turns smoothly instead of flipping.
- **Blood** marks are smaller and dark red instead of pink.

### 1.16.0 — Cavalry impact
- **Knocked down:** a soldier hit by a galloping horse (over 9 m/s) is thrown back, falls flat on his back, lies there for about a second and a half and gets back up. He cannot fight while down. Commanders, bosses and soldiers holding up their shield are not knocked down.
- **Horses flinch:** a wounded horse jerks its head up and sways to the side.
- **Arrows stick in horses:** an arrow that hits a horse stays in its flank (up to 4 per horse).
- **Softer dust:** the dust behind galloping horses is now a pale, see-through cloud instead of solid lumps.

### 1.15.0 — Sounds and battle effects
- **Armour sounds:** a hit on mail armour jingles, a hit on plate armour rings like metal.
- **Voices:** wounded soldiers sometimes groan, and a dying soldier cries out.
- **Hooves:** each hoof that strikes the ground makes a sound (only for horses near the camera); a galloping horse sounds louder.
- **Arrows:** an arrow that sticks in a shield makes a wooden knock, one that hits a body a dull thud.
- **Battle noise:** a low roar of the crowd that grows louder the more soldiers are fighting near you.
- **Blood stays on the ground** where soldiers are hit or fall (up to 140 marks, the oldest fades away first).
- **Dust:** galloping horses kick up dust behind them (not in rain or in water).
- At most 22 sounds can start within a tenth of a second, so big fights do not turn into noise.

### 1.14.0 — Shield wall and ranks
- **Shield wall stance:** soldiers in a shield wall crouch with legs wide, hold the shield at shoulder height so it overlaps the next man's, lean into it and point the sword over the top.
- **Ranks hold their places:** in Hold and Shield wall each soldier keeps his own place. When a man in front falls, the man behind him in the same file steps up; the rest of the line does not shuffle sideways. Gaps that nobody behind can fill are closed by the rearmost soldiers.
- The shield-wall state is now sent to the second player, so co-op shows the same stance.

### 1.13.0 — Horses, riders and arrows
- **Horses:** legs bend at the knee. Horses walk with a diagonal step and gallop at speed (front and hind legs in pairs, body rocking). A horse that is stopped suddenly (for example by a braced spear) rears up on its hind legs.
- **Riders:** the rider follows the horse's movement, rearing included. Mounted soldiers lean towards the side of their target when they strike and pick an overhead chop or a cut towards that side. Rider legs hang on both sides of the horse. A rider who dismounts or whose horse dies drops to the ground instead of popping down.
- **Arrows stick:** an arrow that hits a soldier stays in his body, and one stopped by a shield stays in the shield (up to 4 per soldier).
- **Heavy hits** throw the target back harder and make his knees give way for a moment.

### 1.12.0 — Duelling soldiers
- **Melee footwork:** while waiting to strike, a soldier keeps a sword's length from his opponent and circles around him, changing direction now and then. When ready he closes in and strikes, then usually steps back. Soldiers keep a little room between each other instead of piling up.
- **Steps follow the movement:** legs step sideways when a soldier circles and walk backwards when he backs off; slow steps are clearer.
- **Sword trails:** a faint trail follows the blade during the strike (only for soldiers near the camera).
- Battle balance is unchanged: in six test battles the average length and losses are the same as 1.11.0.

### 1.11.0 — Real combat animation
- **Jointed soldiers:** every soldier now has knees, elbows, wrists, a waist and a neck. Models are skinned meshes (one mesh per material), so a battle draws about 30% fewer objects than before.
- **Whole-body attacks:** each swing has a wind-up, a fast strike and a recovery. The waist twists, the soldier takes half a step forward and puts his weight on the front leg. Overhead chop, right and left slashes and the thrust each look different; spearmen thrust high or low, mounted lancers couch the lance, the two-handed sword is held in both hands.
- **Stance:** soldiers stand in a fighting stance (knees bent, front foot forward, sword raised), knees bend while walking, and the shield faces forward. Blocking raises the shield and crouches; the shield bash lunges.
- **Hit reactions:** a hit soldier recoils away from the side the blow came from (body, head and step). A blocked blow knocks the shield back with sparks.
- **Varied deaths:** soldiers fall away from the blow — backwards, forwards or to the side — some first drop to their knees, riders fall from the saddle, and the sword drops from the hand.
- **Forest camera:** trees between the camera and your commander turn see-through, so the fight stays visible.

### 1.10.1 — Faster commander
- The commander attacks faster from the start: one-handed sword 135%, two-handed sword 110%, spear and lance 120%, archery 80% (skills still add up to 40%, or 60% for archery).
- Enemy soldiers swing at a speed set by their tier: recruits 86%, veterans 94%, royal guards 102%.
- Being hit no longer cancels your swing (only heavy hits from behind do), and hits stagger you half as long. When an enemy blocks your swing, you recover twice as fast.
- An attack pressed while you are still swinging or staggered is remembered for 0.45 s and goes off as soon as you can move.
- Against two recruits over 20 s: 21 swings instead of 15, and 3 hits taken instead of 6.

### 1.10.0 — Test mode and weapon skills
- **Test mode** (game menu → 🧪 Test mode, per player): gold and food never run out (gold shows ∞), and your commander cannot die or lose health in battle. Stamina stays full.
- **Weapon skills** on the Commander page: one-handed sword, two-handed sword, spear, lance and archery. Each rises from 0 to 100 as you land hits with that weapon. Every point makes attacks 0.4% faster (0.6% for archery) and hits 0.2% harder.
- **Choose your melee weapon** on the Commander page (used from the next battle):
  - **Sword and shield:** balanced; shield bash works.
  - **Two-handed sword:** no shield, swings 20% slower at first, hits 35% harder, with a longer blade.
  - **Spear:** longer reach on foot and strong against cavalry. On horseback it becomes a **lance**, with even longer reach and a heavy charge hit that grows with the horse's speed.
- Bow draw speed now depends on archery skill: slower than before at skill 0, faster than before near 100.

### 1.9.0 — Battle feel
- Two touch control schemes, switched with the ✌️/☝️ button in battle (or from the game menu); the choice is remembered:
  - **Two-thumb:** the left stick moves, dragging on the right side of the screen turns the view. The attack, block, bash, weapon and mount buttons move to the upper right so the lower right is free for looking. The battle minimap moves to the upper left.
  - **One-thumb:** the left stick both moves and turns the soldier; the camera stays behind them. On horseback the stick steers the horse.
- Two battle cameras: close (over the shoulder) and a wider view. Switch with 🎥 on touch or V on the keyboard; the choice is remembered.
- Slower, weightier battles: longer sword swings, longer pauses between AI attacks, slower reloading for archers and crossbowmen, about one third less damage, and slower movement. Infantry far from the enemy now march in line instead of running, and charge in the last 20 m.
- New soldier models: rounded bodies, faces with eyes, brows, beards and moustaches, and armour that improves with tier (linen, gambeson, mail with a tabard, plate). Helmets by tier: felt cap, nasal helmet, conical helmet with a mail hood, and a closed great helm. Archers wear hoods. Tier 4+ troops carry heater shields. Swords, spears and bows are rebuilt too.
- New horse model with a rounded body, ears, hooves, saddle and a chest plate on armoured horses.

### 1.8.0 — Hane
- New Bannerlord-style bottom bar on the world map:
  - **Left:** management menus with hotkeys: Character (C), Inventory (I), Party (P), Clan (L), Kingdom (K), Quests (J) and Encyclopedia (N). The message box with map news sits just above them.
  - **Middle:** an in-game calendar (season, day, year; one day is 6 seconds), pause / normal / fast time buttons (Space, 1, 2, 3) and a camera focus button.
  - **Right:** gold with daily net change, renown, influence, level, clan tier, troops/capacity, power, morale, food with days left, map speed and the 🚩 army button.
  - The ▾ button collapses the bar to just the stats.
- Top right: zoom, a minimap toggle and a ☰ menu with Encyclopedia, Events (full news history), Save, Bot mode and Settings & exit.
- Shared clan: both players share one house. The clan's renown is that of its most renowned member. Clan tiers 0–5 each add +5 party capacity. Mercenary contracts (tier 1), oaths (tier 2), castle fiefs and founding a kingdom (tier 3) are now gated by clan tier; founding a kingdom now needs 70 renown instead of 60. The Clan screen lists tiers, members, fiefs and a daily income/expense breakdown.
- Troop wages: every soldier is paid a daily wage based on tier. If you cannot pay, morale drops and soldiers may desert.
- Influence: earned while sworn to a kingdom or ruling your own, from victories and fiefs.
- Armies: spend influence to call lords of your kingdom. They follow you on the map and fight in your battles with their own troops; survivors and unused reserves return to them afterwards. Army cohesion drops every day and can be refreshed with influence. At zero the army disbands.
- Encyclopedia with Lords, Settlements, Troop trees and Kingdoms tabs. Tap a row for details.
- The Quests screen now also lists completed main quests, lord tasks and answered summons.
- Narrow phone screens get a more compact bar.

### 1.7.1 — HUD and landscape
- Bannerlord-style bottom bar on the world map: menu buttons on the left, time controls (wait, speed, running/paused) in the middle, gold, level, food, morale, troop count and power on the right. It collapses to just the resources with the ▾ button.
- The minimap opens and closes with the 🗺️ button or the M key.
- The two-party info box in the top left is gone. In battle the top left now shows only the terrain, weather and reserves.
- New Görev (quest) button in the top right (J key). Its badge shows how many quests are active (main quest, summons, lord task, mercenary contract) and turns red and pulses when something changes.
- Phones: the game is landscape-only. In portrait a "turn your phone" screen appears, and a solo game pauses. On the first tap the game tries fullscreen and a landscape lock where the browser allows it. The installed app (manifest) is set to landscape.
- On phones the minimap and bottom bar start closed. Your choice is remembered.

### 1.7.0 — Meydan
- **The battlefield comes from the map:** the field is shaped by where the fight happens. The top bar in battle shows the terrain and the weather.
  - **🌾 Plain:** open, gentle ground (as before).
  - **⛰️ Hill:** a broad ridge on one side. The army that was chased gets the high ground; an enemy on the hill holds it with infantry on the slope and archers on the crest.
  - **🌲 Forest:** trees across the field. Soldiers move slower (horses much slower) and branches stop 40% of arrows at troops standing among the trees.
  - **🏞️ Stream:** a stream winds between the armies, with two shallow fords. Wading is slow, the fords are almost normal speed.
- **Height matters:** hits from higher ground deal up to +30% damage, hits from below up to −20%. Walking uphill is slower. Archers now aim correctly up and down slopes.
- **Weather:** clear, 🌧️ rain (archers miss more, rain falls), ☁️ fog (short sight, AI archers only shoot close) or 🌙 night (dark, shorter sight).
- **Streams on the world map:** blue streams cross the land and slow parties down; fighting near one brings the stream into the battle.
- **Big armies come in waves:** each army still puts at most 36 soldiers on the field. The rest wait in reserve: when fewer than 22 are left fighting, up to 12 more march in from their side's edge (every 8 s at most). The top bar shows the reserves left. Reserves that never fought return to your party.
- **Joint command (co-op):** with "🤝 ORTAK" on (default), the last order either commander gives to a group (infantry, archers, cavalry) is obeyed by both players' soldiers in that group. "🧭 AYRI" goes back to each commander leading only their own troops.

### 1.6.0 — Sur
- **Choose how to take a castle:** "🔥 Kuşat" now opens a siege menu.
  - **🐏 Ram:** push it to the gate and break it.
  - **🪜 Ladders:** four ladders against the wall. Walk into the wall at a ladder's foot to climb; one soldier per ladder at a time, defenceless while climbing.
  - **🗼 Siege tower:** push it slowly to the wall. It blocks arrows; once docked, soldiers cross three at a time from its front.
  - **🪨 Catapult (cities only):** hits the wall every few seconds until it opens a breach; your army waits behind and storms through.
  - **⏳ Starve:** no battle. Surround the castle and wait (⏳ Bekle). The garrison shrinks every 20% of hunger and surrenders at 100% (castle ~100 s, city ~150 s of world time). Walking away lifts the siege; you can storm the weakened garrison at any time.
- **Different fortress layouts:** cities have an inner wall with a second gate and archers on it. Some castles have two archer bastions beside the gate. Wall archers climb down when no defending infantry is left, so a siege can always be finished in melee.
- **Defend your castle on the walls:** when a lord besieges the place you're staying in, "🛡️ Surlarda savun" starts a real wall defense instead of the 1.4 fight in front of the gate. Your archers and the garrison's archers stand on the walls, your infantry waits in the courtyard, and the lord attacks with a ram, ladders, a siege tower or (at cities) a catapult. Win to break the siege.
- Co-op: the siege state (method, tower, breach, inner gate, defense mode) and the starvation progress are synced to the guest.

### 1.5.0 — Divan
- **Kings:** each kingdom now has a king (Kral Ertuğrul, Kral Demirhan, Kraliçe Sargun) who sits in the capital. The capital's map label shows the king and the minimap marks it with a gold frame. If the capital falls, the king moves to another city or castle of the kingdom.
- **Becoming a lord through the king:** "👑 Kralın huzuruna çık" in the king's seat opens a dialog: pay respects, swear the oath (40 renown and a non-negative king opinion, gives a village fief), ask for a castle fief (sworn, 70 renown, opinion +15), ask the king for a quest, renounce the oath. Other cities no longer take oaths; they point to the king.
- **Talking to lords:** tapping a lord on the map walks your party to him and opens a dialog when you arrive (lords staying in a settlement can be talked to from inside it). Friendly: chat (+relation), ask for a quest, ask for troops (your liege's lords at relation 20+, your own vassal lords always), march together (follow him). Hostile: demand tribute (needs 1.4× his power), threaten him off your path (1.15×), attack. Attacking a neutral lord declares war on his kingdom. If tribute or a threat fails, he attacks.
- **Quests from villages, castles/cities, lords and kings:** village headmen give bandit hunts and goods runs to the nearest market; castle/city commanders, lords and kings give bandit, enemy-lord, food and letter quests (king quests pay more). New quest type: carry a letter or goods to a settlement and deliver it there. Rewards and penalties go to the giver (lord, king or kingdom).
- **Clustered kingdoms:** at the start each kingdom holds one connected region: Akşehir the south and southwest (Ulukent joined it), Demir the east (Altınova joined it), Sargon the north and west (Kartal Yuvası joined it). Applies to new campaigns.
- **Starting gold** is back to 260 (the 1.4 test money is gone; new campaigns only).

### 1.4.0 — Konak
First step of the new roadmap (1.4 Konak, 1.5 Divan, 1.6 Sur, 1.7 Meydan; see the design document).
- **Time on the map:** time now passes only while your army is walking. When you stop, the world stops too: bandits and lords freeze, so an enemy can no longer catch you the moment a battle ends.
  - **⏳ Bekle** (button next to ⏩, or the Space key on desktop) makes you wait where you are while time runs. Press it again, or give a move order, to stop waiting.
  - In co-op, time runs while either player is walking or waiting.
- **Lock onto an army:** tap a bandit group or lord on the map and your army follows it until you reach it or tap somewhere else.
- **Staying in settlements:**
  - Walk into a village, castle or city (or tap "🏠 İçeri gir ve konakla") to stay inside. Leave with "🚪 Çık", the Esc key, or any move order.
  - Entry depends on relations: your own places, your fiefs, and friendly or neutral kingdoms let you in. Enemy kingdoms close their gates. A besieged place lets nobody in.
  - While inside, bandits and lords cannot attack you. The settlement's label shows who is staying there.
  - Lords now stay inside their own castle when idle instead of circling it. They come out to campaign. Lords staying in a castle help its garrison when it is besieged.
  - If the place you are in gets besieged, the siege lasts longer and you get a warning. Tap "🛡️ Kapıdan çık ve savun" to fight the besieging lord in front of the gate with the garrison at your side; garrison troops take your orders. Win and the lord's army is broken. Lose and the siege goes on. If you stay inside and the place falls, your army slips out with losses.
- **After a lost battle or a retreat:** your army runs at double speed on the map for a short while, and the enemy you just fought leaves you alone for about 30 seconds.
- **Archery and camera:**
  - The battle camera now looks over your left shoulder, so your commander stands slightly right of center and the crosshair is clear.
  - Arrows fly to the point under the crosshair. The game works out the aim angle (and the arc for distant targets) from your bow to that point, including enemies under the crosshair. You can look higher (and lower) than before.
  - Your bow arms tilt up and down with your aim, and on horseback you can turn your bow almost all the way around.
  - In co-op the guest now shoots with their own aim. Before, the guest's arrows used the host's camera angle.
- **Screen:** the "Haritada dokunarak ilerle…" hint at the bottom of the map is gone; the box now only appears with mercenary contract info. "Birlik & Ağaç" is now **"Komutan & Birlik"**.
- **Testing only (removed in 1.5.0):** new campaigns started with 260,000 gold (1000 times the normal 260).

### 1.3.0 — Moral
Third step of the battle roadmap: soldiers now have nerves. An army can break and run before it is wiped out.
- **Morale per soldier (0–100):**
  - Your troops start higher with better party morale and higher tier. Enemies start by army type: bandits lowest, lords higher, castle garrisons highest.
  - Morale drops when a friend falls nearby, when a soldier is hit from behind or the side, when he is surrounded, when his army has lost a large share of its men, or when the enemy clearly outnumbers his side.
  - Morale climbs back when no enemy is near, and faster near his own commander (you, or the enemy lord or bandit chief).
- **Rout:** at 0 morale a soldier routs: he stops fighting and runs to his own edge of the field. Panic spreads to the men around him.
  - A routing soldier rallies and rejoins the fight once he calms down (morale 35 and no enemy close). Riding near your routing troops helps them rally faster.
  - A soldier who gets clear of the field is out of the battle but **not dead**: he returns to your army afterward. Enemies who escape this way stay in the enemy army.
  - Castle defenders have nowhere to run and do not rout.
- **Enemy commander on the field:** in field battles the lord rides in person (strong armored horseman), and bandits have a **Çete Reisi** (chief) on foot. Each has a 👑 name tag and a gold-outlined square on the battle map.
  - The commander waits behind his army and joins when you get close, his army thins out, or the battle drags on.
  - If he falls, every enemy soldier loses a lot of morale. If his army is gone, he flees.
  - If you fall, your troops lose morale too.
- **Enemy battle plans (field battles):** the enemy now picks a plan from its army's makeup, and your scouts report it in the deployment box:
  - **Hat:** straight attack.
  - **Savunma:** the infantry line holds, archers behind, cavalry on a wing. They give up and attack after about 45 seconds, after heavy losses, or when their arrows run low.
  - **Kanat:** the enemy cavalry swings around your flank and goes for your archers.
- **🏃 Savaştan çekil (button 0, or key 0):** press twice within 3 seconds. All your troops run for your edge; after 6 seconds the battle ends. Everyone who survives stays with you, and you cannot be captured. Party morale drops by 5 (a defeat costs 12). The enemy can still cut down troops as they run. In co-op either player can call the retreat for the whole side.
- **Screen:** the top bar shows both sides' average morale (💪 high, 😐 shaken, 😨 breaking). The feed reports routs, rallies and the enemy's moves. Routing soldiers show faded on the battle map. Soldiers counted as alive no longer include routing ones.
- **Defeat:** when you escape after a lost battle, the troops who fled the field also come back.
- **Simulated results:**
  - Balance stays close to 1.2: with 8 battles per setup on even lord armies, adding morale, the commander and the plans together gives the same win rate as before.
  - Morale by itself favors the side that holds together. The enemy commander and the plans make the enemy harder.
  - Against a clearly weaker lord army, the enemy routs after about 15 seconds of fighting. Its lord then flees or is cut down.

### 1.2.1 — Görsel düzen
- **Order buttons:** during the 10-second deployment they stay at the top of the screen as before. Once the battle starts they move to a single strip at the very bottom; on narrow phones you can swipe the strip sideways. On phones the touch buttons and the health box move up to make room.
- **Deployment screen:** the battle map grows and sits in the middle above the deployment box. During deployment the touch buttons, health box and crosshair are hidden, since you cannot move then anyway.
- **Status bar:** the bar with gold, level, food, morale, Birlik & Ağaç, Bot, Krallıklar and ☰ moved from the top to the bottom of the map screen. The quest and hint boxes sit above it. It is hidden in battle. The top now shows only the army counts.
- **Minimap:** it was hidden behind the top bars on phones. It now always sits just below the top bar, whatever its height.
- **Graphics:**
  - Grass tufts and wildflowers on the battlefield; they are hidden in sieges.
  - Fuller trees: three-layer pines and leafy trees with several clumps.
  - Larger dry and lush patches on the ground, on both the battlefield and the world map.
  - A three-tone sky, slow-drifting clouds that you see when you look up, a warmer sun, and a slight dark edge around the battle screen.

### 1.2.0 — Saf
Second step of the battle roadmap: you now command your army in groups, not as one crowd.
- **Per-group orders:** Piyade, Okçu and Atlı each keep their own order. The group buttons show each group's current order (e.g. "PİYADE 🧱"). TÜMÜ gives the order to everyone. Keyboard: G cycles groups, 1–9 give orders.
- **New orders:**
  - 📍 **TUT:** hold the point 3 m in front of the commander, facing where you look. Troops only fight enemies that come close, then return to their place.
  - 🧱 **DUVAR (shield wall):** infantry only. Troops stand tight, shields up, and stay in place. They stop about 95% of arrows from the front and brace against charging horses. Those who are not attacking keep blocking.
  - ↪️ **KANAT (flank):** the group makes a wide loop to the enemy's side and rear, then goes for the enemy archers first. Cavalry and infantry flank from opposite sides.
  - 🏳️ **GERİ (retreat):** the group stops fighting and falls back behind your lines.
  - ↔️ **SIK / GEVŞEK:** tight or loose spacing for hold, wall and line formations. Loose spacing means stray arrows hit fewer men.
  - The existing HÜCUM, TAKİP, HAT KUR and ATEŞ SERBEST remain.
- **Battle map:** a small map in the top-right corner shows your groups (blue infantry, green archers, yellow cavalry), your ally's troops, enemies (red) and the points your groups hold. Tapping the map orders the selected group to go there and hold it, facing the enemy. With TÜMÜ selected, infantry take the front, archers form 6 m behind, and cavalry go to a wing.
- **Deployment (10 seconds):** field battles (not sieges) now start frozen. Pick a group and tap the enlarged map to place it in your half of the field; the group appears there immediately. Tap "SAVAŞA BAŞLA" (or Enter) to start early. In co-op both players must be ready, or the timer runs out.
- **Co-op:** the guest's orders, map taps and ready button work the same way. This was tested with two browser tabs.
- **Simulated results (5–10 battles each):**
  - Infantry and archers against an equal infantry and archer army: shield wall with archers behind leaves 11–14 survivors, a plain charge 0–9.
  - Shield wall against a cavalry army: wins 4/4.
  - Cavalry flanking against spear+archer or infantry+archer armies: about 8–10 survivors against 1–4 for a plain charge.

### 1.1.0 — Kılıç
First step of the battle roadmap (1.1–1.5, in the design document). Every troop type now has a role.
- **Spear branch:** 2. Sv. Yaya Er can now be promoted two ways: the usual sword-and-shield line, or 🔱 Mızrakçı → Ağır Mızrakçı → Kraliyet Teberdarı. Spearmen have no shield but longer reach. They hit riders ×1.6, also wound the horse, and a spearman facing a charging horse stops it. In close melee the spear is clumsy (×0.75). Lords now field spearmen too (Demir Hanedanı the most).
- **Bow and crossbow:** bow arrows lose more to armor; crossbow bolts pierce most of it.
- **Shields:** sword-and-shield infantry stop about 70% of arrows from the front even without blocking. Spearmen, archers and cavalry have no shield.
- **Side and back hits:** a hit from the side does +30%, from behind +60%. Blocking only stops hits from the front.
- **Limited arrows:** archers carry 20 arrows, the commander 30. When they run out, archers fight with swords. Archers on castle walls are not limited.
- **Horses can die:** horses have health (more for higher tiers). Arrows and spears can bring them down; the rider falls and fights on foot.
- **Cavalry charge:** riders no longer stall in the crowd. They hit, ride through, wheel round and charge again. They hit unshielded foot troops (archers, spearmen) harder.
- **Stamina (commander):** a yellow bar under the health bar. Attacks and blocked hits use it. If it runs out while blocking, your guard breaks and you stagger; attacks while exhausted are weaker.
- **Shield bash:** R key, the İT button on phones, or attack while holding block. It staggers the enemy and breaks their guard. Enemy shield troops also bash players who turtle behind their shield.
- **Hit feel:** screen shake when you are hit or land a heavy blow, heavier hit sounds, a brief slow-down on heavy hits (single player only), and separate sounds for guard breaks, bashes and falling horses.
- **Auto-resolve** also counts troop counters (spear > cavalry > archers > spear).
- **Balance (simulated, equal strength, 10 battles each):** spearmen beat cavalry 10/10; cavalry beat sword infantry 9/10 and archers 8/10; sword infantry beat spearmen 10/10; archers beat spearmen 10/10. An all-cavalry army loses to a spear+archer army 9 times out of 10.

### 1.0.0 — Kral
- **Founding a kingdom.** There are two ways to found it:
  - **Empty land:** while independent, own a castle or city, then 👑 Krallık ilan et there (60 renown, 500🪙).
  - **Rebellion:** as a vassal, at one of your castle fiefs choose 🚩 İsyan et. Your castle and city fiefs (and their garrisons) pass to the new kingdom. Your old liege declares war and your standing with its lords drops by 40.

  Sancak then becomes **Sancak Krallığı**. If the kingdom already exists, the other player who rebels brings their lands into it.
- **Vassal lords:** at each castle or city of the kingdom, 🛡️ Vasal lord ata (600🪙). The appointed lord recruits at home and fights the kingdom's enemies on their own: raids, sieges, field battles. One lord per castle or city. Shown on the Krallıklar screen.
- **Diplomacy:** on the 👑 Krallıklar screen you can declare war on each kingdom or offer peace.
  - **Free peace:** accepted only if your kingdom is stronger (by about 10%) or your standing with them is +25 or more.
  - **Peace for tribute (400🪙):** accepted if you are not too weak or your standing is not negative.
  - **After a refusal:** 60-second wait. **After peace:** 5-minute truce.
  - Kingdoms that don't like you can declare war on your kingdom themselves.
- **End of the campaign:** when every castle and city is united under Sancak Krallığı, the victory screen appears. You can keep playing afterwards.
- **Story:** Lord → Taç → Vasallar → Tek sancak → Zafer. The quest line shows how many castles and cities you hold.
- **🎵 Music:** generated in the game: a hicaz melody, a drone, and a drum in battle. Toggle it from the ☰ menu; the choice is remembered.
- **🎓 First-play tips:** short tips the first time you play (map controls, recruiting, troop tree, pre-battle dialog, battle controls and orders). Each tip appears once; the ☰ menu can show them again.
- **📲 Add to home screen:** "Ana ekrana ekle" button on the main menu. On Android it installs as an app; on iPhone it shows the Safari instructions. Adds `manifest.webmanifest`, `sw.js` and icons. The game files are updated from the network, and the last copy is used offline.
- Note: upload the whole `yayin/` folder to Netlify (index.html, manifest.webmanifest, sw.js, icon-192.png, icon-512.png).

### 0.9.0 — Lord
- **Oath:** once you have 40 renown, go to any city of a kingdom and swear to its ruler. Your standing with that kingdom must not be negative.
  - Your mercenary contract ends.
  - The ruler's enemies become your enemies.
  - You get a 🌾 village fief.
  - You can renounce the oath in your liege's city: your fiefs return to the king and your standing with that kingdom's lords drops by 30.
- **Fiefs:** each fief pays tax every 6 seconds: village 5🪙, castle 14🪙, city 24🪙. A raided village pays nothing.
  - A castle or city you take as a vassal goes to your liege and becomes your fief.
  - If you join a lord's siege and have no castle yet, the ruler gives you the place you helped take.
  - Enemy lords will try to retake your fief. You get a warning when it is besieged and another when it falls.
  - In your own castle (Sancak or fief) you can leave 3 troops in the garrison or take 3 out.
- **Lord relations (❤️):** each lord remembers you. Shown on the 👑 Krallıklar screen, along with your standing with each kingdom (the average).
  - **Goes up:** joining a lord's siege, completing quests, beating their enemies.
  - **Goes down:** defeating them, besieging their kingdom, ignoring a summons.
  - A lord at +30 or more will not chase you even if their kingdom is hostile.
- **Campaign summons (📯):** when one of your liege's lords starts a siege nearby, they summon you and wait about 110 seconds.
  - Answer and join the siege: +120🪙, +6 renown, +10 standing.
  - Ignore it: −8 standing, −2 renown.
- **Quests:** at any kingdom's castle or city, "Lorddan görev al" gives you a quest with a 7-minute limit:
  - wipe out a bandit group
  - beat an enemy lord in the field
  - take 20 food to a village (this also helps a raided village recover)

  Reward: gold, +4 renown, +12 standing. Running out of time or giving up costs −5 standing.
- **Commander:** level now makes a noticeable difference in battle.
  - Per level: +10 health, +3% damage, armor every two levels.
  - Your troops within 14 m of a living commander deal +2.5% damage per level (up to +30%).
- **Different kings:** the two players can serve different rulers. Neither can besiege the other's fief, even if their kingdoms are at war.
- **Story:** after Kara Bey come Yemin → Tımar → Sefer çağrısı → Lord. The story continues in 1.0: Kral.

### 0.8.2
- Raided villages have no actions: you cannot recruit, buy food or hold a feast there until the village recovers.
- While a lord is besieging a settlement, its gates are closed and you can no longer siege it on your own. The panel shows the situation and these options:
  - **Same side** (the lord is not your enemy and the besieged place is): ⚔️ Kuşatmaya katıl. The lord's army weakens the garrison and you lead the assault. If you win, the settlement goes to the lord's kingdom, and you still get the loot and renown.
  - **The lord is your enemy:** 🛡️ attack the lord's army (or break the siege of your own settlement).
  - **Always:** 🚶 Karışma (stay out). The panel stays closed until you move away or the siege ends.

### 0.8.1
- The map camera now turns in any direction: drag to rotate and tilt, Q/E to rotate, pinch to zoom. The 🧭 compass button resets the camera.
- ☰ menu: "Kaydet ve ana menüye dön" saves the campaign and returns to the main menu. In co-op the host's friend also returns to the menu.
- Pre-battle dialog:
  - When attacking: Saldır / Askerlerini gönder (auto-resolve) / Vazgeç.
  - When defending: Savaş / Askerlerini gönder / Kaç (escape chance based on tactics, cavalry share and numbers) / Geride asker bırak (about 30% of troops lost, guaranteed escape).
  - A failed escape costs morale and the battle starts anyway.
  - The world pauses while the decision is made.
- 👑 Krallıklar screen: each kingdom's relation to you, wars and peace, settlements, and its lords' strength and orders.

### 0.8.0 — Asker
- **4× larger map** (900 × 900, 30 settlements: 6 cities, 8 castles, 16 villages). The terrain is split into 8 × 8 chunks; only the ones near the camera are drawn.
- **Roads and forests:** roads are 45% faster, forests are slower. **⏩ time speed-up** (1× / 2× / 4×) next to the minimap.
- **3 kingdoms** (Akşehir Beyliği, Demir Hanedanı, Sargon Krallığı) and **9 lord armies** roaming the map. Lords recruit, raid villages and besiege castles; they only attack when power math says they can win, otherwise they wait for reinforcements. Settlements change hands; peace and war change every few minutes.
- **Map events box:** the world changes even without players.
- Players start independent: kingdoms are neutral; their castles are open for recruiting. Besieging a kingdom's castle means war with it; its lords then target you and your holdings.
- **Mercenary contract** (10 renown): wage every 6 s, 600 s contract. The employer's enemies become your enemies. The two players can serve different kings; they never fight each other.
- **Smarter bandits:** they raid villages, set ambushes by the road (hidden until you get close), merge against strong players, flee through forests and hills, recover at their camp, and avoid players for a while after being beaten.
- **Loot equipment:** weapons, armor, horses and bows (3 tiers) drop from battles. New "🎒 Teçhizat" tab: equip, unequip, sell.
- **Main quest 0.8:** Kılıç kirası → İlk sefer (3 wins) → Kara Bey → Kılıcın sesi (reward: Çelik Kılıç).
- Garrisons are now real: battles reduce them and they slowly recover.
- 0.7 saves open in 0.8: positions are scaled, holdings stay; kingdoms, lords and bandits come from the new map.

### 0.7.0 — Köylü
- **Single campaign save:** cloud (co-op) and browser (solo) save; whoever opens it continues from the latest state.
- **Personal resources:** each player has their own dinar, food, morale and XP. Settlement income is split equally.
- **Commander level and traits:** XP from your own battle actions (damage, kills) plus the battle-result XP. Each level gives 1 point: Güç, Binicilik, Okçuluk, Liderlik (+2 capacity), Ticaret (−3% price), Taktik (escape chance). New "👤 Komutan" tab.
- **Troop XP:** each troop type in the party earns XP; promotion costs dinar + troop XP.
- **Defeat:** the commander escapes (some troops come back), loses the party, or is captured. Captivity: 45 s if independent, 150 s if sworn; it ends by itself.
- **Main quest (Kül):** opening story → gather 10 soldiers → first blood → revenge on the Kara Sancak Kaçakları (north). Either player can advance a step, alone or together.
- **Victory condition:** the campaign is won when every castle and city is taken.
- Firebase rules: `saves` and `users` added.

### 0.6.1
- Connected to the Firebase project (warbandmobile): Google sign-in and online room system active.

### 0.6.0
- Online co-op moved to **Firebase Realtime Database**; PeerJS, TURN settings, manual connection code and same-browser channel removed. No TURN account needed anymore; it works on every network (mobile data included).
- **Google sign-in**: required for co-op; solo play still works without signing in. The name field fills from the Google name.
- **Lag reduction (client-side prediction):** the guest's own soldier/horse moves instantly with no wait for the server; when the host's data arrives, the position is corrected smoothly.
- Writes don't pile up: a new state isn't sent until the previous write finishes (latency doesn't grow on slow networks).
- Presence tracking: when either side drops, the other sees it; on reconnect the game continues from where it left off (map or battle).
- Menu: Google sign-in button, user name, sign-out.

### 0.5.0
- TURN support, automatic reconnection, connection indicator (PeerJS based, replaced in 0.6.0).

### 0.4.0
- Merged version (Claude + Gemini): world map, troop tree, sieges, co-op strategy.

### 0.1.0
- First playable battle prototype.
