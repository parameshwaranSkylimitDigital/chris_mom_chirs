# Module 1: Authentication, Onboarding & Session Security

## Purpose
Securely onboard **20 office members** across **3 locations** and an **Admin**, while preventing IDOR (Insecure Direct Object Reference), session spoofing, and data overfetching.

---

## 1. Roles
- **Admin:** Configured via a server-side `ADMIN_PASSCODE` environment variable in Convex.
- **Member:** Pre-added by Admin (Name + Location 1/2/3).

---

## 2. Onboarding Flows

### A. Personal Invite Link (`/join/:token`)
1. Admin adds a member → Convex generates a cryptographically random `inviteToken` (stored hashed) and a backup 4-digit `pin` (stored hashed).
2. Member opens `/join/:token`.
3. Member sets their **4–7 letter `taskPassword`** (validated: `/^[a-zA-Z]{4,7}$/`, stored as a salted SHA-256 hash).
4. Convex marks the invite as `onboarded = true`, invalidates/rotates the single-use `inviteToken`, generates the member's **own screen codename** (`ownCodename`), and issues an opaque `sessionToken`.

### B. Fallback Sign-In (`/`)
1. Member selects their Name from the minimal public roster (`id`, `name`, `location`) and enters their 4-digit `pin`.
2. If not yet onboarded, prompts them to set their 4–7 letter `taskPassword` first.
3. Issues an opaque `sessionToken` stored in `localStorage` and verified on every Convex query/mutation.

---

## 3. Anti-Leak & Zero-Overfetching Rules
- **Never trust raw `memberId`:** Every protected Convex query/mutation takes `sessionToken`, looks up the `sessions` table, and derives `callerMemberId` server-side.
- **Strict Field Projection:** Public/roster queries only return `{ _id, name, location, onboarded }`—never `pinHash`, `taskPasswordHash`, `inviteTokenHash`, or pairing info.
- **Task Password Isolation:** `taskPasswordHash` is only checked inside the `sendTask` mutation and is never returned to any client.
