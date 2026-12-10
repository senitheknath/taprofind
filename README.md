# Taprofind Citizen Web App

Pure **Vite + React 19 + TypeScript + Tailwind CSS v4 + React Router v7** citizen web application (migrated from the Expo / React Native Android app), backed by Firebase Auth (Google Sign-In + Guest mode), Cloud Firestore, Firebase AI (Taprofind AI), TanStack Query, and Zustand.

Live citizen site: [taprofind-citizen.web.app](https://taprofind-citizen.web.app)

## Development

```powershell
npm install
npm run dev
```

## Verification & Production Build

```powershell
npm run typecheck
npm test
npm run build
```

Production assets are emitted to `dist/` and can be deployed directly to Firebase Hosting:

```powershell
node ../data-base/node_modules/firebase-tools/lib/bin/firebase.js deploy --only hosting:citizen --project taprofind-web --non-interactive
```

## Environment Variables

`vite.config.ts` supports both `VITE_*` and legacy `EXPO_PUBLIC_*` prefixes so existing `.env` files work without changes. See `.env.example` for the public client keys required.
