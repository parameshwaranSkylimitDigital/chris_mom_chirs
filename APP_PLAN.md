# App Design, Security & User Journeys — Chris Mom / Chris

**Scope:** 20 members across 3 office locations  
**Vibe:** Christmas & Festive (snowflakes, ornaments, warm holiday reds/greens/golds, gift-box unwrap animation, confetti)

---

## 1. Core Privacy & Anti-Leak Rules
1. **Strict Zero-Overfetching (Server-Enforced):**
   - Every Convex query/mutation authenticates via an opaque `sessionToken` (never trusting a raw `memberId` from the client).
   - Queries return **only** the minimal fields needed for the current view—never full member records, PINs, `taskPassword` hashes, or pairing tables.
2. **One-Time Real Name Reveal + Per-Screen Codename:**
   - When Mom **A** unwraps their gift for the first time, the server returns Child **B**'s real name + location **once**.
   - As soon as A acknowledges/views it (`hasViewedRealName = true`), the server **permanently stops returning B's real name** to A until the event ends.
   - Thereafter, A only sees a randomly generated **codename** for B (e.g., `FrostyPenguin42`).
   - Meanwhile, on **B's own screen**, B has a **completely different codename** (e.g., `JingleStar88`). Even if someone peeks at A's screen, they cannot match the codename to B's screen.
3. **4–7 Letter Task Password:**
   - During onboarding, each member sets a **4–7 letter word** (`taskPassword`, stored hashed on the server).
   - Whenever Mom **A** sends a fun **task** to Child **B**, A must enter their `taskPassword` to confirm—preventing anyone from misusing an unlocked phone/session.
4. **Blind One-Time Admin Draw:**
   - Admin sets **Event Start Date** and **Event End Date**.
   - The draw can be executed **only once** (`drawCompleted = true`).
   - **No one—not even the Admin—can view any pairings** until the Event End Date is reached and the event ends.

---

## 2. Event Lifecycle
1. **`setup`** — Admin sets Start Date, End Date, 3 Location names, and pre-adds the 20 members (generating unique invite links). Members onboard and set their **4–7 letter Task Password**.
2. **`drawn`** — Admin triggers the **one-time cross-location draw**.
   - Mom unwraps once to see Child's real name → transitions to isolated codename.
   - Mom can send **Tasks** to their Child (protected by `taskPassword`).
   - Child sees incoming Tasks from their secret Mom and marks them complete.
3. **`ended` / `reveal`** (on or after **Event End Date**) — Guess Who & Final Reveal Board unlocks for everyone.

---

## 3. User Journeys

### A. Admin Journey (`/admin`)
1. **Login:** Enters Admin Passcode (verified server-side, returns admin `sessionToken`).
2. **Event Configuration:** Sets Event Title, **Start Date**, **End Date**, and the **3 Office Locations**.
3. **Roster (20 Members):**
   - Adds each member (Name + Location).
   - Generates a unique single-use **invite link** (`/join/<token>`) + backup PIN.
   - **Invite / PIN Reset:** Can regenerate a fresh invite link & PIN if a teammate forgets theirs (zero visibility into pairings).
   - Sees only aggregate status (e.g., `17 / 20 onboarded`)—never member secrets.
4. **One-Time Draw:**
   - Clicks **"Run Final Draw (One-Time Only)"**.
   - Server runs a cross-location derangement (no self-pairing) and locks the draw permanently.
   - Admin sees `"Draw Complete"` confirmation, with **zero visibility** into who got whom until the Event End Date.

### B. Member Journey (`/join/:token` or `/`)
1. **Onboarding:**
   - Opens personal invite link (or signs in with Name + PIN).
   - Creates a **4–7 letter Task Password** (letters only, e.g., `ginger`, `holly`) to protect task actions.
   - Receives their own **screen codename** (different from what their Mom sees!).
2. **Waiting Lobby (`setup`):**
   - Christmas-themed waiting screen showing Event Start/End dates and joined count (`X / 20`).
3. **One-Time Unwrap (`drawn`):**
   - Interactive wrapped Christmas gift box.
   - Tapping **"Unwrap Once"** triggers confetti + reveal of Child's **Real Name & Location** with a clear warning: *"Memorize this! For privacy, it will switch to a secret codename once you close this."*
   - Clicking **"Got it, Hide Real Name"** permanently marks `hasViewedRealName = true` on the server; from then on, only the isolated codename is shown.
4. **Tasks, 5 Credits & Photo Proof (`drawn`):**
   - **As Mom (Max 2 Tasks / Day):** Enter your **4–7 letter Task Password** to assign a fun office task to your Child (with a *"🎲 Random Fun Task Idea"* button).
   - **Anonymous Elf Credits (5 Credits Total, Max 1 / Day):** Any member can spend **1 credit** (confirmed with their `taskPassword`, max 1 credit/day) to send an anonymous task to any teammate.
   - **Anti-Dogpile Receiver Cap:** Each member can receive at most **2 Mom tasks + 1 Anonymous Elf task per day**.
   - **As Receiver:** View tasks from your *"Secret Chris Mom"* or *"Secret Office Elf"*, mark them **Done**, and optionally attach a **Task Proof Photo** (compressed client-side & stored in Convex File Storage).
5. **Common Daily Tasks Dashboard & Christmas Moments Wall (`drawn` & `ended`):**
   - **Daily Tasks Dashboard:** A shared view for all 20 members across the 3 locations showing each person's **daily task count badge** (e.g., `2 Tasks Today · 1 Done`), today's tasks, proof photos, and emoji reactions (`🎄 🎅 🎁 😂 ❤️`). Strictly identical for all viewers—no sender info and no *"sent by you"* highlight.
   - **Christmas Moments Wall:** A shared photo feed across all 3 office locations to post festive moments without revealing any pairings.
6. **Secret Clues, Event End & Final Reveal (`ended`):**
   - **Secret Clues:** During `drawn`, Mom can drop **1–2 short anonymous clues** (confirmed with `taskPassword`) so Child can play detective.
   - **Party Day (`ended`):** Available once **Event End Date** is reached: **Guess Who**, **Full Reveal Board** showing all pairings, **Santa's Nice List & Party-Day Awards** (*Most Tasks Completed*, *Best Photo Proof*, *Sharpest Detective*), and the **Christmas Memory Reel**.

---

## 4. Screen Map
| Route | Audience | Purpose |
| :--- | :--- | :--- |
| `/` | Everyone | Christmas Welcome & Sign-In (Name + PIN) |
| `/join/:token` | Member | Personal invite onboarding + set 4–7 letter Task Password |
| `/dashboard` | Member | Lobby, One-Time Unwrap, Codename View, Send/Complete Tasks, Reveal |
| `/admin` | Admin | Event dates, 3 locations, 20-member roster, One-Time Blind Draw |
