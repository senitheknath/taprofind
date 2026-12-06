# Taprofind Admin Dashboard

Staff console for editing, reviewing, and publishing citizen service guides. It includes an interactive guide preview, shared records, media, and reports.

## Local development

Run these commands from the admin dashboard checkout with Node.js and npm installed.

```sh
npm ci
npm run admin:setup
npm run dev
```

Run `admin:setup` only when creating the first local admin account. It prompts for the user ID and password and stores a password hash in the private data directory. Keep that directory outside the web root. Set `TAPROFIND_DATA_DIR` to point at a different private directory.

Vite serves the React dashboard on port 5173 and proxies `/api` and `/media` to Express on port 3001. Run `npm test`, `npm run lint`, and `npm run build` to check this mode.

## Firebase and Spark

The Firebase build uses the existing staff username and password. It checks the staff profile in Firestore and uses the publisher from the sibling `data-base` checkout. Keep that checkout beside this one and run `npm ci` in both directories before building. The citizen app keeps its Google sign-in.

Start the local Auth and Firestore emulators from the database checkout.

```sh
firebase emulators:start --only auth,firestore --project demo-taprofind
```

From the admin checkout, run `npm run dev:firebase-emulator`. This mode uses the demo project on ports 9099 and 8085. Seed an emulator-only password account, active staff profile, citizen bootstrap, and official reference records to check publishing.

### Deploy the dashboard

Run these commands from the admin checkout with the Firebase CLI signed in.

```sh
npm run build:firebase
firebase hosting:channel:deploy admin-preview --only admin --project taprofind-web --expires 7d --no-authorized-domains
```

Open the preview URL and verify staff sign-in, the guide list, and Reviews. The preview uses the production Firebase project, so use the emulator for test edits and publications. After checking the preview, promote its exact Hosting release.

```sh
firebase hosting:clone taprofind-web:admin-preview taprofind-web:live --project taprofind-web
```

Hosting takes `dist/client` from the Firebase build. Keep source code, local credentials, dependencies, and private data outside the hosting directory. A Hosting release can be rolled back from the Firebase Hosting console.

Publishing writes the editorial guide, citizen projections, and content signal together. See [Citizen content operations](../data-base/MOBILE_CONTENT.md). The Firebase dashboard accepts public HTTPS image links and requires no Cloud Functions or Cloud Storage. Unlink reference records and images from their guides before deleting them in Firebase mode. Monitor usage against [Firestore quotas](https://firebase.google.com/docs/firestore/quotas).

## Project branches

| Branch | Purpose |
| --- | --- |
| `features/admin-dashboard` | Editable React dashboard and Express API |
| `main` | Compiled Firebase dashboard |
| `features/data-base` | Firestore rules, indexes, publisher, and migration tools |
| `features/frontend` | Citizen web and mobile apps |
