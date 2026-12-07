# Module 4: Tasks, Task Password & Common Daily Dashboard

## Purpose
Drive daily fun across all 3 locations with Mom-to-Child tasks, **5-Credit Anonymous Elf Tasks**, **4–7 letter `taskPassword`** protection, strict anti-dogpile daily caps, and a shared **Daily Tasks Dashboard** that never leaks who any sender is.

---

## 1. Two Types of Tasks & Daily Caps
| Task Type | Who Can Send | Sender Daily Limit | Receiver Daily Cap |
| :--- | :--- | :--- | :--- |
| **Mom Task** | Assigned Chris Mom (`A → B`) | **Max 2 / day** | **Max 2 Mom tasks / day** |
| **Anonymous Elf Task** | Any member (`C → B`, `C ≠ B`) using **1 Credit** (each member starts with **5 credits** total) | **Max 1 credit / day** | **Max 1 Anonymous task / day** (prevents everyone targeting one player) |

- **Task Password Confirmation:** Both Mom tasks and Anonymous Credit tasks require the sender's **4–7 letter `taskPassword`**, verified against `member.taskPasswordHash` on the server.
- **No Wasted Credits:** If target `B` already has `1` Anonymous Elf task today, the server rejects the request with *"This teammate already has an anonymous task today—pick someone else!"* and does **not** deduct `C`'s credit.
- **Random Task Idea Generator:** Client-side curated list of fun office-safe tasks (e.g., *"Wear something red today"*, *"Send a festive emoji to 3 teammates"*, *"Draw a snowman on a sticky note"*).

---

## 2. Completing a Task (Receiver)
- Receiver sees incoming tasks on their private **"Tasks For Me"** card, labeled either *"From Your Secret Chris Mom"* or *"From a Secret Office Elf (Anonymous)"*.
- Receiver can mark any task **Done** and optionally attach a **Task Proof Photo** (compressed client-side before uploading to Convex File Storage).

---

## 3. Common Daily Tasks Dashboard (Shared View)
- Visible to **all 20 members** across the 3 locations.
- **Per-Member Daily Badge:** Shows each member's daily task count & completion status (e.g., `3 Tasks Today · 2 Done`, reflecting up to `2 Mom + 1 Elf`).
- **Task Cards:** Show `Receiver Name + Location`, `Task Type Badge (Secret Mom / Secret Elf)`, `Task Title`, `Status (Pending / Done)`, `Proof Photo` (if uploaded), and `Emoji Reactions` (`🎄 🎅 🎁 😂 ❤️`).
- **Strict Privacy Rules:**
  - **Zero sender info:** `senderId` (`momId` / `creditSenderId`) is never projected or returned in the public daily feed query.
  - **Identical view for everyone:** No *"Sent by you"* badge or highlight on the sender's screen, so shoulder-surfers cannot tell which tasks anyone created.
