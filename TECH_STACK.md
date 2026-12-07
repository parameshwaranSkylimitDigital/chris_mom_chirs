# Tech Stack — Chris Mom / Chris Office Event App

An application for managing a **Chris Mom / Chris** (Secret Santa) office event across **3 office locations** with **20 total members**.

---

## 1. Frontend
- **Framework:** React 19 + TypeScript
- **Build Tool:** Vite
- **Styling:** Tailwind CSS
- **Icons & UI Primitives:** Lucide React (and optional shadcn/ui components for modals, cards, and forms)
- **Routing:** React Router (or lightweight view state for Member / Admin flows)

**Why:** Fast local development, strict type safety shared with the backend, and a responsive UI that works well on both desktop and mobile during office events.

---

## 2. Backend & Database
- **Platform:** [Convex](https://www.convex.dev/)
- **Database:** Convex Document-Relational Database (with typed schemas and indexes)
- **File Storage:** Convex File Storage (1 GB storage & 1 GB bandwidth on Free Tier) for task proof photos and Christmas Moments, paired with client-side image compression (max 1080px, ~200 KB WebP/JPEG) to stay well within free-tier limits
- **API Layer:**
  - `query` — Real-time reactive reads (live participant list, pairing status, wishlists, and event updates)
  - `mutation` — Transactional writes (member registration, admin draw/pairing generation, wishlist updates, reveal actions)
- **Pairing Logic:** Deterministic/cryptographically-shuffled derangement algorithm in TypeScript (ensuring no self-pairing, with optional cross-location or same-location pairing rules)
- **Authentication / Access:** Lightweight invite-code / email + PIN or magic link tailored for 20 internal office members (plus an Admin role for event setup and draw triggers)

**Why:** Zero boilerplate backend setup, instant real-time updates when members join or update wishlists, and end-to-end TypeScript types from schema to React hooks.

---

## 3. Deployment & Hosting
- **Frontend Hosting:** [Vercel](https://vercel.com/)
  - Automatic Git-based deployments (Preview & Production)
  - `VITE_CONVEX_URL` configured in Vercel environment variables
  - SPA fallback routing via `vercel.json`
- **Backend Hosting:** Convex Cloud (`dev` and `prod` deployments)

---

## 4. Development Tooling & Testing
- **Language:** TypeScript (strict mode)
- **Package Manager:** `npm` (or `pnpm`)
- **Linting & Formatting:** ESLint + Prettier
- **Testing:** Vitest (especially for verifying pairing constraints across 20 members and 3 locations)

---

## 5. Planned Project Structure
```text
chris_mom_chris/
├── convex/
│   ├── schema.ts          # Tables: events, locations, members, pairings, wishlists
│   ├── members.ts         # Member CRUD & location assignment
│   ├── pairings.ts        # Secret pairing generation & reveal queries
│   └── auth.ts            # Simple member/admin access helpers
├── src/
│   ├── components/        # Reusable UI components
│   ├── pages/             # Join, Dashboard, Wishlist, Admin Draw pages
│   ├── App.tsx
│   └── main.tsx
├── TECH_STACK.md
├── package.json
└── vercel.json
```
