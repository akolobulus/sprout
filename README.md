# Taskfolio — To-Do List Web App

Taskfolio is a responsive, multi-user to-do list web application with persistent cloud sync, strict per-user data isolation, and real-time updates across devices. Built by **ATF Team Discreet**.

## What Was Built

### Core Features
- **Authentication & Session Persistence**
  - Sign up with email and password (plus optional display name)
  - Log in, log out, and persistent sessions across page refreshes via Firebase Auth
  - Password reset by email and optional Google Sign-In
  - Signed-out gate preventing unauthenticated visitors from viewing or reaching any list data
  - Clear validation and error states for empty fields, wrong credentials, and duplicate accounts
- **Lists Management**
  - Create named lists, rename lists inline, and delete lists with a confirmation dialog
  - Sidebar displaying all of the signed-in user's lists and each list's open item count
- **Tasks Management**
  - Add tasks to any list, edit task text inline, toggle done/not done, and delete tasks
  - Completed items are visually struck through and moved into a separate completed section at the bottom
- **Server-Side Persistence & Isolation**
  - All lists and tasks are stored in Cloud Firestore (`/lists/{listId}` and `/lists/{listId}/items/{itemId}`)
  - Enforced by deployed Firestore Security Rules (`firestore.rules`) so users can only read, list, create, update, and delete their own data

### Optional Enhancements Included
- Drag-and-drop and keyboard (`ArrowUp` / `ArrowDown`) reordering for open tasks, persisted in Firestore
- Optional due dates on tasks with overdue highlighting
- Filter tasks by **All**, **Open**, or **Done**, plus a **Clear completed** action
- Light and Dark mode toggle (persisted in `localStorage`)
- Landing page with lightweight Lottie workflow animations (respecting `prefers-reduced-motion`)
- Keyboard-friendly inline editing (`Enter` to save, `Escape` to cancel) and responsive mobile drawer navigation

## Tech Stack
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, Lottie (`lottie-react`)
- **Authentication**: Firebase Authentication (Email/Password + Google Sign-In)
- **Database & Security**: Cloud Firestore with `firestore.rules`
- **Testing & CI**: Node test runner (`tsx --test`), ESLint security rules check, GitHub Actions CI
- **Hosting**: Google Cloud Run (via AI Studio)

## Running Locally

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Firebase Configuration**:
   - The project includes `firebase-applet-config.json` pointing to the provisioned Firebase project (`gmp-demo-project-222508523`).
   - Ensure **Email/Password** sign-in is enabled in your Firebase Console:
     1. Open the [Firebase Console](https://console.firebase.google.com/) and select project `gmp-demo-project-222508523`.
     2. Go to **Authentication** → **Sign-in method**.
     3. Click **Email/Password**, toggle **Enable**, and click **Save**.
3. **Start the development server**:
   ```bash
   npm run dev
   ```
   The app will be available at `http://localhost:3000`.
4. **Run tests, lint, and build**:
   ```bash
   npm test
   npm run lint
   npx eslint firestore.rules
   npm run build
   ```

## Security Notes
- Passwords are never stored in plain text or handled by custom client storage; Firebase Authentication manages credential hashing and session tokens.
- Firestore Security Rules (`firestore.rules`) enforce strict `request.auth.uid == resource.data.ownerId` isolation on every read, query, write, and delete operation, alongside strict field schema and length validation.
- Please review `firestore.rules` in the Firebase Console before sharing broadly in production.

## Known Issues / Setup Requirements
- **Email/Password Provider Activation**: Firebase provisioning configures Google Sign-In automatically, while Email/Password sign-in must be enabled once in the Firebase Console (`Authentication > Sign-in method > Email/Password`). Until enabled, Email/Password sign-up/login displays a prompt directing to Google Sign-In or Firebase Console activation.
- **Authorized Domains for External Deployments (e.g. Vercel)**: External hosting domains such as `taskfolio-eta.vercel.app` will raise `auth/unauthorized-domain` until added under **Firebase Console → Authentication → Settings → Authorized domains**. If you do not have owner access to edit authorized domains on the demo project (`gmp-demo-project-222508523`), create your own Firebase project, authorize your Vercel domain there, deploy `firestore.rules`, and configure the optional `VITE_FIREBASE_*` environment variables listed in `.env.example` in your hosting provider settings.
- **Test Account**: After enabling Email/Password in Firebase Console, register a test account directly in the app (e.g., `demo@example.com`) and create a sample list with open and completed items.

## Built by ATF Team Discreet
- **Akolo Bulus** — Lead ([GitHub](https://github.com/akolobulus) · [LinkedIn](https://www.linkedin.com/in/akolo-bulus))
- **Prisca Ifedi** ([GitHub](https://github.com/Priscachisomifedi))
- **Sadisu Umar**

