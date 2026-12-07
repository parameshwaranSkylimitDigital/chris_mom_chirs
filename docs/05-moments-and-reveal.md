# Module 5: Christmas Moments Wall, Guess Who & Final Reveal

## Purpose
Collect shared holiday photo memories across the 3 offices within Convex's free tier, and deliver an unforgettable Party-Day finale once the **Event End Date** arrives.

---

## 1. Convex File Storage & Free-Tier Budget
- **Convex Free Tier:** `1 GB` file storage + `1 GB` file bandwidth/egress.
- **Client-Side Compression:** Before calling `generateUploadUrl()`, the browser resizes images via `<canvas>` to max `1080px` width and encodes as WebP/JPEG (~`150–250 KB` per photo).
- This lets 20 members upload hundreds of Task Proof Photos and Christmas Moments while staying comfortably within the 1 GB limit.

---

## 2. Christmas Moments Wall
- Any onboarded member can post a festive photo + short caption (office decor, team selfies, secret Santa clues) tagged with their **Location**.
- Everyone across all 3 locations can react with Christmas emojis (`🎄 🎅 🎁 😂 ❤️`).
- **Zero Pairing Leaks:** Moments are completely independent of `pairings`.

---

## 3. Secret Clues & Party-Day Finale (On/After Event End Date)
1. **Secret Clues from Chris Mom (During `drawn` phase):**
   - Each Mom can drop **1–2 short anonymous clues** about themselves (e.g., *"I'm in another office"*, *"I always carry a green bottle"*), confirmed with their `taskPassword`.
   - Child sees these clues on their private **"Tasks For Me"** card to help solve who their Mom is!
2. **Guess Who My Chris Mom Is:**
   - Once `phase === "ended"`, each member submits 1 guess from the list of the other 19 members using the clues they collected.
3. **Full Reveal Board:**
   - Unlocks all 20 `Mom → Child` pairings across the 3 locations, plus who guessed their Chris Mom correctly!
4. **Santa's Nice List & Party-Day Awards:**
   - Automatic fun badges awarded at the end: **Most Tasks Completed**, **Best Photo Proof** (most emoji reactions), and **Sharpest Detective** (correct Guess Who picks).
5. **Christmas Memory Reel:**
   - A festive gallery/slideshow of all Task Proof Photos and Christmas Moments collected during the event.
