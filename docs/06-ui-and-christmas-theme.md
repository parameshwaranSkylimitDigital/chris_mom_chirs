# Module 6: Christmas UI Theme & Screen Map

## Purpose
Deliver a warm, playful Christmas experience across mobile and desktop—without an always-visible top event banner.

---

## 1. Visual Theme & Elements
- **Palette:** Warm snow-cream background (`#FFFDF8`), Cranberry Red (`#B91C1C`), Pine Green (`#14532D`), and Festive Gold (`#D97706`).
- **Christmas Elements:**
  - Subtle falling snowflakes background layer (respecting `prefers-reduced-motion`).
  - Ornament-styled **Location Badges** (3 distinct colors for the 3 offices).
  - Interactive **3D-style Wrapped Gift Box** for the one-time unwrap + **Confetti burst**.
  - Festive countdown to **Event End Date** inside the dashboard header card (no sticky/always-visible top banner).

---

## 2. Screen Map
| Route | Who | Key Sections |
| :--- | :--- | :--- |
| `/` | Everyone | Christmas Welcome & Sign-In (Pick Name + 4-digit PIN) |
| `/join/:token` | Member | Personal Invite Onboarding + Set 4–7 Letter `taskPassword` |
| `/dashboard` | Member | Tabbed view: **My Secret Child** (Unwrap / Codename / Send Task), **Tasks For Me**, **Daily Tasks Board** (20-member badges), **Moments Wall**, and **Reveal** (when ended) |
| `/admin` | Admin | Passcode login, Event Dates & 3 Locations, 20-Member Roster & Invite Links, One-Time Blind Draw, End Event / Unlock Reveal |
