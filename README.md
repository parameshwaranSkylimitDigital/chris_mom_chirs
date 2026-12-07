# 🎄 Chris Mom / Chris — Office Secret Santa & Daily Fun PWA

A mobile-first, real-time **Chris Mom / Chris Child** (Secret Santa) web app & installable PWA built with **React**, **Vite**, **Tailwind CSS**, **Convex**, and **Three.js**.

---

## ✨ Features

- **Blind One-Time Draw (Zero-Knowledge)**: Even the Admin cannot see pairings. Each Mom unwraps their Secret Child's real name **once** before it switches to a private codename.
- **Daily Board**: Live feed of tasks across offices with date navigation, proof photos, and festive emoji reactions (`🎄 🎅 🎁 😂 ❤️`).
- **My Child & Secret Elf Credits**: Send up to 2 daily tasks to your Secret Child, review/approve submitted photo proofs, and spend up to 5 **Anonymous Elf Credits** (1/day) to surprise any teammate.
- **For Me**: View incoming Mom & Elf tasks and upload photo/note proofs with drag-and-drop + mobile camera capture.
- **Christmas Moments (Bento Grid)**: Auto-scrolling desktop Bento gallery & mobile Explore grid with tap-to-view details and live reactions.
- **Interactive 3D Christmas Scene**: Stylized 3D Christmas Wonderland, Mystery Gift, and Snowman (`@react-three/fiber` + `@react-three/drei`) with full-screen orbit & zoom.
- **Installable PWA & Web Push Notifications**: Native VAPID Web Push alerts for new tasks, proof submissions, approvals/redos, draw launch, and Reveal Day.

---

## 🧰 Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, `react-dropzone`
- **3D**: `three`, `@react-three/fiber`, `@react-three/drei`
- **Backend & Realtime DB**: [Convex](https://convex.dev) (`web-push` Node action for VAPID notifications)
- **Hosting**: Vercel (frontend) + Convex Cloud (backend)

---

## 🚀 Run Locally

### 1. Clone & Install

```bash
git clone https://github.com/parameshwaranSkylimitDigital/chris_mom_chirs.git
cd chris_mom_chirs
npm install
```

### 2. Start Convex Dev Backend

```bash
npx convex dev
```

This creates a Convex development project and writes `CONVEX_DEPLOYMENT` and `VITE_CONVEX_URL` to your local `.env.local` (git-ignored).

### 3. (Optional) Enable Web Push Notifications Locally

Generate a VAPID key pair and store it in your Convex dev environment:

```bash
npx web-push generate-vapid-keys --json
```

Then set the keys in Convex:

```bash
npx convex env set VAPID_PUBLIC_KEY "<YOUR_PUBLIC_KEY>"
npx convex env set VAPID_PRIVATE_KEY "<YOUR_PRIVATE_KEY>"
npx convex env set VAPID_SUBJECT "mailto:you@example.com"
```

### 4. Set Admin Secret (Optional)

Set an admin secret in Convex to protect `/admin`:

```bash
npx convex env set ADMIN_SECRET "your-strong-admin-passphrase"
```

### 5. Start the Frontend

```bash
npm run dev
```

---

## 🌐 Deploy Your Own Instance (Convex + Vercel)

### 1. Deploy Convex Production

```bash
npx web-push generate-vapid-keys --json
npx convex env set --prod VAPID_PUBLIC_KEY "<PROD_PUBLIC_KEY>"
npx convex env set --prod VAPID_PRIVATE_KEY "<PROD_PRIVATE_KEY>"
npx convex env set --prod VAPID_SUBJECT "mailto:you@example.com"
npx convex env set --prod ADMIN_SECRET "your-prod-admin-passphrase"

npx convex deploy --yes
```

Copy the production `.convex.cloud` URL printed by `npx convex deploy`.

### 2. Deploy Frontend to Vercel

```bash
npx vercel --prod
```

In your Vercel project settings (or via `vercel env add VITE_CONVEX_URL production`), set:

- **`VITE_CONVEX_URL`** = `https://<your-deployment>.convex.cloud`

Then redeploy (`npx vercel --prod --yes`) so Vite bundles the production Convex URL.

---

## 🎉 How to Use It for Your Team

1. **Create Event (`/admin`)**: Sign in with your `ADMIN_SECRET`, set the event title, offices/locations, and start/end dates.
2. **Add Teammates & Share Invites**: Add participants and share their unique `/join?token=...` links (or let them sign in on `/` with their name + PIN).
3. **Run the Draw**: Once teammates have onboarded, click **Run One-Time Draw** in `/admin`. Everyone gets notified to unwrap their Secret Child!
4. **Daily Fun**: Players complete tasks, post **Christmas Moments**, and send **Elf Tasks**. Install the app via the browser prompt (or **Profile → Install App**) and tap **Enable Alerts** for push notifications.
5. **Reveal Day**: On or after the end date, unlock Reveal Day in `/admin` so everyone can guess their Secret Chris Mom and see the final reveal!
