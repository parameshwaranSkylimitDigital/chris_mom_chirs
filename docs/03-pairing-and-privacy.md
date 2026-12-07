# Module 3: Blind Pairing, One-Time Reveal & Isolated Codenames

## Purpose
Run a fair cross-location Secret Santa draw while enforcing **shoulder-surfing protection** and **zero-knowledge** until the Event End Date.

---

## 1. Cross-Location Derangement Algorithm
- Input: List of all `20` member IDs across the 3 locations.
- Shuffle with Fisher-Yates using `crypto.getRandomValues` (or a single-cycle permutation: shuffle `members`, then pair `members[i] -> members[(i + 1) % N]`).
- **Single-cycle permutation** guarantees:
  1. Zero self-pairings (`A -> A` impossible).
  2. Everyone gives to exactly 1 person and receives from exactly 1 person.
  3. Cross-location pairings naturally occur across all 3 offices.
- Stored in `pairings` table:
  - `momId`, `childId`
  - `hasViewedRealName: boolean` (starts `false`)
  - `childAliasForMom: string` (unique random Christmas codename, e.g., `"SnowyFox27"`, guaranteed `!== child.ownCodename`)

---

## 2. One-Time Real Name Reveal + Codename Switch
1. **Before First Unwrap (`hasViewedRealName === false`):**
   - Dashboard shows a wrapped Christmas Gift Box.
   - Mom clicks **"Unwrap Once"** → mutation returns `{ childRealName, childLocation }` **once** with confetti.
   - Mom clicks **"Got It, Switch to Secret Codename"** → mutation sets `hasViewedRealName = true`.
2. **After First Unwrap (`hasViewedRealName === true`):**
   - `getMyMatch` query **strictly omits** `childRealName` and `childLocation` on the server.
   - Only returns `{ childAliasForMom, hasViewedRealName: true }`.
3. **Anti-Shoulder-Surfing Guarantee:**
   - On **A**'s screen, **B** is called `childAliasForMom` (e.g., `"SnowyFox27"`).
   - On **B**'s own screen, **B** is called `ownCodename` (e.g., `"CandyCane84"`).
   - Even if someone looks at **A**'s phone and **B**'s phone side-by-side, the codenames do not match!
