# Taprofind Citizen Web

**Find a Sri Lankan public service, see what you need, and go straight to the official source.**

[Open the live citizen app](https://taprofind-citizen.web.app/) · [Project overview](https://github.com/senitheknath/taprofind/blob/main/README.md)

## Try it

1. Continue as a guest and search for **identity card** or **passport**.
2. Open a guide. Look through the application steps and documents, then follow its source link or find the department’s contact details.
3. Switch between **English**, **සිංහල**, and **தமிழ்**. Use **Ask AI** for a follow-up and verify time-sensitive details with the department.

The web app also surfaces government news from News.lk and stores news bookmarks in the current browser. Sign in with Google to sync saved guides across devices.

## Run locally

Use a current Node.js LTS release and npm. Clone the web branch, then make a local environment file from [`.env.example`](.env.example).

~~~sh
git clone --branch features/frontend --single-branch https://github.com/senitheknath/taprofind.git taprofind-frontend
cd taprofind-frontend
npm ci
~~~

Fill in the citizen Firebase project ID, API key, OAuth auth domain, and web app ID. If you’re enabling Google sign-in, enable the provider in Firebase and authorize your development or Hosting domain. If you’re enabling web App Check, set `EXPO_PUBLIC_FIREBASE_APP_CHECK_WEB_SITE_KEY` to the configured reCAPTCHA site key.

~~~sh
npm run dev
~~~

Open [localhost:5174](http://localhost:5174/).

### Ask AI configuration

The web client can connect to a separate Firebase AI Logic project. Use the registration for that project’s **web app**.

| Variable | Purpose |
| --- | --- |
| `EXPO_PUBLIC_AI_FIREBASE_PROJECT_ID` | Firebase project with AI Logic enabled |
| `EXPO_PUBLIC_AI_FIREBASE_API_KEY` | Public Firebase configuration key for the AI app |
| `EXPO_PUBLIC_AI_FIREBASE_APP_ID` | Firebase web app ID for the AI app |
| `EXPO_PUBLIC_AI_FIREBASE_MESSAGING_SENDER_ID` | Optional messaging sender ID |
| `EXPO_PUBLIC_AI_FIREBASE_STORAGE_BUCKET` | Optional storage bucket |

The app also accepts the same names with a `VITE_` prefix in place of `EXPO_PUBLIC_`. Vite exposes these values to the browser. Keep private credentials and debug tokens out of the client configuration.

## Where to look in the code

The app uses React, TypeScript, Vite, React Router, and Tailwind CSS. Firebase handles sign-in and published content, and TanStack Query manages client-side data fetching.

| Path | Responsibility |
| --- | --- |
| [`src/App.tsx`](src/App.tsx) | Routes and app shell |
| [`src/content`](src/content/) | Interface translations and bundled content |
| [`src/repositories`](src/repositories/) | Citizen content, news, and persistence |
| [`src/services/aiAssistant.ts`](src/services/aiAssistant.ts) | Firebase AI Logic and guide context |
| [`public`](public/) | Static assets |

## Verify and deploy

~~~sh
npm test
npm run lint
npm run build
~~~

The build runs TypeScript checks and produces `dist/`. With the Firebase CLI signed in to an authorized account, deploy that output to the citizen Hosting target.

~~~sh
firebase deploy --only hosting:citizen --project taprofind-web --non-interactive
~~~
