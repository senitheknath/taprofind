# Taprofind Admin Dashboard

**The staff workspace for preparing and publishing Sri Lankan public-service guides.**

[Open the live staff sign-in](https://taprofind-web.web.app/) · [See the citizen app](https://taprofind-citizen.web.app/) · [Project overview](https://github.com/senitheknath/taprofind/blob/main/README.md)

## From draft to citizen guide

| Stage | What staff can do |
| --- | --- |
| **Draft** | Enter application steps, documents, fees, and links to the official sources. Reuse shared agency and contact records. |
| **Preview** | Check the guide in its citizen-facing layout and inspect its English, Sinhala, and Tamil versions before publication. |
| **Review** | Submit a draft for review and use the Reviews queue to handle pending content. |
| **Publish** | Publish an approved guide and update the public data consumed by the citizen apps. |

The live dashboard requires an authorized staff account. For a judge walkthrough, show one prepared draft, its citizen preview, and its review status. Use the emulator for a test publication.

## Run locally

Use a current Node.js LTS release and npm. Clone the dashboard branch. Set up the [publication dependency](#publication-dependency) beside this checkout to resolve the shared publisher during client builds.

~~~sh
git clone --branch features/admin-dashboard --single-branch https://github.com/senitheknath/taprofind.git taprofind-admin-dashboard
cd taprofind-admin-dashboard
npm ci
npm run admin:setup
npm run dev
~~~

Open [localhost:5173](http://localhost:5173/). Vite proxies API and media requests to Express on port `3001`. Run `admin:setup` when creating the first local administrator. It prompts for a user ID and password and stores a password hash in a private data directory. You can set `TAPROFIND_DATA_DIR` to point to that directory.

### Publication dependency

The dashboard resolves `@publication` to `../data-base/scripts/lib/dashboard-publication.mjs`. Provide the matching publisher checkout at that location, including `dashboard-publication.d.mts`, with its dependencies installed. The shared module uses `citizen-publisher.mjs`, `public-content.mjs`, and `@noble/hashes`. The dashboard branch alone is insufficient for a Firebase build because this shared publisher lives outside it.

### Test the Firebase workflow locally

Start the Auth and Firestore emulators from the publisher checkout with a configured Firebase emulator project.

~~~sh
firebase emulators:start --only auth,firestore --project demo-taprofind
~~~

From the dashboard checkout, run `npm run dev:firebase-emulator`. Seed an emulator-only password account, an active staff profile, citizen bootstrap data, and the reference records required by the test guide. Exercise the draft, review, and publish workflow there.

## Verify and deploy

~~~sh
npm test
npm run lint
npm run build:firebase
~~~

For a Firebase build, set the public `VITE_FIREBASE_*` configuration from [`.env.example`](.env.example) in `client/.env.local` or in the build environment. Firebase Auth handles staff sign-in, and Firestore provides the staff profile and permissions.

With the Firebase CLI signed in to an authorized account, preview the `dist/client` output on a Hosting channel.

~~~sh
firebase hosting:channel:deploy admin-preview --only admin --project taprofind-web --expires 7d --no-authorized-domains
~~~

Check the preview’s login page and, with staff access, the guide list and Reviews. The preview connects to the configured Firebase project, so use the emulator for test edits and publications. Promote the verified Hosting release to production.

~~~sh
firebase hosting:clone taprofind-web:admin-preview taprofind-web:live --project taprofind-web
~~~

## Where to look in the code

| Path | Responsibility |
| --- | --- |
| [`client/src`](client/src/) | React dashboard, editor, and Firebase integration |
| [`server/src`](server/src/) | Express API and local data operations |
| [`shared/src`](shared/src/) | Guide schemas and shared types |
