# Web launch, Android APK and manual GitHub push

## Current services

| Service | Location |
| --- | --- |
| Citizen website | https://taprofind-citizen.web.app |
| Alternate citizen Hosting domain | https://taprofind-citizen.firebaseapp.com |
| Existing admin dashboard | https://taprofind-web.web.app |
| Firebase project | `taprofind-web` |
| Expo project | https://expo.dev/accounts/senithek/projects/sri-lanka-information-center |
| Previous APK build (1.0.0) | https://expo.dev/accounts/senithek/projects/sri-lanka-information-center/builds/99262825-39b9-4b47-b990-796b6ce3f4ea |
| Previous APK download (1.0.0) | https://expo.dev/artifacts/eas/i9O82VdfdLHNitXFKPsSnV4pqCk-FhrLNr_3xLAgLSg.apk |

The citizen and admin websites have separate Hosting sites. Both citizen platforms use the same Firestore/Auth project and owner-scoped saved data. The published English identity guide is now available in the citizen catalog. Draft guides and draft translations remain private.

The previous 1.0.0 preview APK build completed successfully. Its local copy is `artifacts/taprofind-preview.apk` (Git ignored); it does not contain the automatic refresh listener or the guest-mode public-access updates. Before deploying this release to production, deploy the updated Firestore rules and composite indexes from `../data-base` (`firestore.rules` and `firestore.indexes.json`) so unauthenticated guests can read published projections, `savedCount` profile updates pass validation, and server-side Z–A / category+kind catalog queries have active indexes. Typecheck, lint (0 warnings), 81 frontend tests across 20 suites, and 33 database tests (10 publication, 8 publisher, 15 Firestore Emulator rules tests) pass. Physical Android/iOS device acceptance testing remains to be performed after rebuilding the native binary.

## Publication refresh fix (1.0.1)

The updated web app is live. APK 1.0.1 (Android version code 2) adds the same foreground publication listener; install it over the previous APK after the new EAS build finishes. New build: https://expo.dev/accounts/senithek/projects/sri-lanka-information-center/builds/58fcf1a3-8e4b-43b4-8922-8d5c76807618. Reload the admin dashboard before publishing. Published content should update online foreground clients within a few seconds; offline devices update after reconnecting.

## 1. Install and configure

From this frontend folder, run `npm ci`. Node 26.13.0 matches the EAS preview profile; current Firebase JavaScript packages require Node >=24.12. Obtain `.env` values from `.env.example` and native Firebase files from the project settings. They are already configured locally and ignored by Git. Do not paste Admin credentials into app configuration.

The citizen Web app ID is `1:952217747658:web:41533cac5ffc49f6b67433`. Web initialization uses this app instead of the admin Web app. Browser and native SDKs are isolated by `.web.ts` platform modules. The pinned `@firebase/app` override keeps a single Firebase component registry across dependency versions; do not remove it without checking browser startup. The grpc override contains the audited security fix.

## 2. Verify and rebuild the website

```powershell
npm run typecheck
npm run lint
npm test -- --runInBand
npx expo start --web
# Stop the development server after testing.
npx expo export --platform web
```

The production output is `dist/`, with Expo's web output set to `single`. Keep the sibling `data-base` checkout available for tests: the contract checks execute its actual publication builder. Check guest browsing/refresh, Google login/logout, account isolation, language (EN/SI/TA), dark mode, empty/error states, a real guide, saving/removing bookmarks, and feedback. A static export alone does not prove login or database permissions work.

## 3. Deploy the citizen site

The Hosting site and target already exist. `firebase.json` targets only `citizen`, mapped in `.firebaserc` to `taprofind-citizen`.

```powershell
node ../data-base/node_modules/firebase-tools/lib/bin/firebase.js deploy --only hosting:citizen --project taprofind-web --non-interactive
```

Both citizen Hosting domains and localhost are authorized for Firebase Authentication. Google uses browser popup sign-in. Ensure popup blocking is disabled for this site during testing. Check direct `/login` and guide URLs after deployment; the SPA rewrite serves the app for these paths. Preserve `same-origin-allow-popups` when changing opener headers so Google login can complete.

Do not add `**/node_modules/**` to the Hosting ignore list: Expo exports legitimate font/icon files into `dist/assets/node_modules/`. The deploy root is already `dist`, so actual package dependencies are not published. Font imports select only used weights, reducing exported assets from 67 to 33. Old browser tabs that loaded the initial incomplete asset deployment may need a cache-clearing reload; fresh visits use the corrected complete deployment.

Hosting transfer/storage quotas are separate from Firestore operations and shared with the admin site at the project level. Current pricing lists 10 GB Hosting storage and 360 MB/day transfer on Spark. See [Firebase Hosting usage](https://firebase.google.com/docs/hosting/usage-quotas-pricing) and [Firebase pricing](https://firebase.google.com/pricing). Monitor both Hosting and Firestore usage; publishing a website does not guarantee any traffic level fits free quotas.

## 4. Publish real admin content

From the sibling `data-base` folder:

```powershell
npm run publish:mobile -- --from-firestore --project=taprofind-web --use-firebase-login
# Inspect the preview before applying.
npm run publish:mobile -- --from-firestore --project=taprofind-web --use-firebase-login --apply
```

Only real published guides/locales with valid dependencies become public. The same projection serves browser and Android clients. No sample guide is published. Dashboard Publish now updates the citizen catalog and a change signal automatically. Saving a draft keeps it private. Existing dashboard tabs must reload after the adapter deployment. The commands above are operator recovery/reconciliation tools, not a required step after each Publish. See ../data-base/MOBILE_CONTENT.md for adapter deployment, limits and recovery.

## 5. Build an APK through Expo

```powershell
npx eas-cli@27.11.0 login
npx eas-cli@27.11.0 build --platform android --profile preview
```

Project ownership is `senithek`, linked in app.json. EAS credentials hold the Android signing keystore. Firebase has the EAS SHA-1 and SHA-256 fingerprints. The preview environment has the project/Google client IDs and `FIREBASE_ANDROID_CONFIG_PATH` as a secret file variable. The file was refreshed after certificate registration. No service-account key is needed for this APK build.

`eas.json` uses internal distribution and `android.buildType: apk` for preview, with Node 26.13.0. `expo-build-properties` pins Kotlin 2.4.0 because Firebase Auth 25's metadata requires it; the default older compiler failed the initial cloud build. Keep this setting when regenerating native projects. It is a standalone APK, not an Expo Go project or a development-client-only build. EAS prints the build page and APK URL when complete. Build credits/queues follow the Expo account's current plan; this task does not upgrade that plan.

When replacing Firebase's Android file:

```powershell
npx eas-cli@27.11.0 env:set preview --name FIREBASE_ANDROID_CONFIG_PATH --type file --value native-config/google-services.json --visibility secret --non-interactive
```

Install the resulting APK on an Android device, allowing installation from that download source if prompted. Verify Google login, guide browsing, saving across browser/phone, offline cached content, language, feedback and logout. The APK cannot be device-tested from this computer without a device/emulator.

The `production` profile creates an AAB using the Android keystore managed in EAS. Verify its certificate before distributing the build. Local Gradle uses the debug key for testing.

Register `lk.osmex.infolanka` and its signing certificate in the separate Ask AI Firebase project, then configure Play Integrity in Firebase App Check. Set the Android app ID and messaging sender ID from that registration in the EAS environment. Test Ask AI on a signed device build before release. For local Android development, `EXPO_PUBLIC_FIREBASE_APP_CHECK_DEBUG=true` selects the debug provider. Register the generated token in Firebase App Check and keep it private.

Release the matching admin dashboard and Firestore rules together so new guides carry their creator UID. Verify the Cloud Storage rules for the target project and grant the Storage rules service access to the staff records in the default Firestore database before deploying `storage.rules`.

## 6. Push to GitHub yourself

No commits or pushes were made by this task. Review the frontend and database changes independently. Before staging, confirm `.env`, native config files, keystores, tokens, Admin keys and build outputs are ignored.

From `frontend`:

```powershell
git branch --show-current
git status
git add .
git diff --cached --stat
# Inspect the staged file list before committing.
git commit -m "Add citizen web and mobile Firebase integration"
git push origin features/frontend
```

From `data-base`:

```powershell
git branch --show-current
git status
git add .
git diff --cached --stat
git commit -m "Add citizen publication tools and access rules"
git push origin features/data-base
```

These are separate checkouts/branches of `senitheknath/taprofind`. The admin branch was not modified and needs no push for this work. If a remote branch has advanced, resolve that normally; do not force-push over another person's changes.
