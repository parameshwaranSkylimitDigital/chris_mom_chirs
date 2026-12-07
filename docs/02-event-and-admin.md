# Module 2: Event Configuration & Admin Controls

## Purpose
Allow the Admin to configure the **3-location, 20-member** Christmas event, manage the roster, and trigger the **blind one-time draw** without ever seeing who is paired with whom.

---

## 1. Event Schema (`events` table)
| Field | Type | Notes |
| :--- | :--- | :--- |
| `title` | `string` | e.g., `"Office Chris Mom 2026"` |
| `locations` | `string[]` | Exactly 3 office location names |
| `startDate` | `string` | ISO date string (`YYYY-MM-DD`) |
| `endDate` | `string` | ISO date string (`YYYY-MM-DD`) — Reveal unlocks on/after this date |
| `phase` | `"setup" \| "drawn" \| "ended"` | Controlled state machine |
| `drawCompleted` | `boolean` | Permanently `true` after the one-time draw |
| `revealUnlocked` | `boolean` | Admin can unlock Reveal Board once `endDate` is reached |

---

## 2. Admin Capabilities (`/admin`)
1. **Event Settings:** Set Title, Start Date, End Date, and 3 Location names.
2. **Roster Management:**
   - Add up to 20 members (`name`, `locationIndex: 0 | 1 | 2`).
   - View **aggregate readiness** (`onboardedCount / totalMembers`, per-location counts).
   - Copy each member's one-time invite link + backup PIN (visible only until onboarded).
   - **Invite / PIN Reset:** If a teammate loses their link or forgets their PIN, Admin can regenerate a fresh single-use invite link & PIN for that member (invalidating their old session, while keeping zero visibility into pairings or `taskPassword`).
3. **One-Time Blind Draw:**
   - Button: **"Run Final Draw (One-Time Only)"**.
   - Guarded by `if (event.drawCompleted) throw new Error("Draw already completed")`.
   - **Zero-Knowledge Guarantee:** Admin UI only receives `{ drawCompleted: true, drawnAt }`—never any pairing rows.
4. **End Event & Reveal:**
   - Once current date `>= endDate` (or Admin explicitly ends event on party day), Admin transitions `phase` to `"ended"` and unlocks the Final Reveal Board.
