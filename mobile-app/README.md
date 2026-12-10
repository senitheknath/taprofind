# Taprofind citizen web and mobile app

Expo Router / React Native / TypeScript with Google login, platform-specific Firebase Auth and Firestore, React Query, and Zustand preferences. Business content comes from Firebase; there is no runtime mock provider. The citizen website is live at [taprofind-citizen.web.app](https://taprofind-citizen.web.app). The existing admin website is separate.

See [deployment and APK instructions](DEPLOYMENT.md) for rebuilding, publishing and the manual GitHub steps.

## Run a native development build

```powershell
npm ci
# Fill .env using .env.example and supply the native Firebase files.
npx expo prebuild --platform android --no-install
npm run android
# After installing a development build:
npx expo start --dev-client
```

Local Android builds require Android Studio, its SDK with CMake 3.31.6, a compatible JDK, and an emulator or connected device. Run `npm run android -- --device Pixel_8` to build, install, and open the app on an AVD named `Pixel_8`. For subsequent JavaScript-only changes, run `npx expo start --dev-client --android` with the emulator running. The EAS cloud APK profile requires none of these tools locally. iOS requires macOS, Xcode, and CocoaPods; use `npm run ios` there. Expo Go cannot load these native Firebase/Google modules. Browsers use the Firebase JavaScript SDK and Google popup sign-in through platform-specific modules.

Firebase project: `taprofind-web`. Android package/iOS bundle: `lk.osmex.infolanka`. Both Firebase apps are registered. Google authentication is enabled with public app name Taprofind and the approved support email. Existing staff email/password sign-in remains enabled.

Local `.env` and `native-config/` files are configured in this workspace and ignored by Git. For another machine supply:

| Variable | Purpose |
| --- | --- |
| `EXPO_PUBLIC_FIREBASE_PROJECT_ID` | Must match the native Firebase project |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | Web OAuth client ID for Firebase-compatible Google credentials |
| `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` | Registered iOS OAuth client ID |
| `EXPO_PUBLIC_APP_ENV` | Development/production label |
| `EXPO_PUBLIC_FIREBASE_API_KEY` | Citizen web app's public Firebase API key |
| `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN` | Firebase browser authentication domain |
| `EXPO_PUBLIC_FIREBASE_WEB_APP_ID` | Citizen Web app ID, separate from the admin app |
| `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Public Firebase sender/project number; no messaging SDK installed |
| `EXPO_PUBLIC_FIREBASE_APP_CHECK_WEB_SITE_KEY` | Optional reCAPTCHA v3 public site key for Web App Check (leave blank until Console registration) |
| `EXPO_PUBLIC_FIREBASE_APP_CHECK_DEBUG` | Set to `true` in local dev only to request an ephemeral App Check debug token (never commit tokens) |
| `EXPO_PUBLIC_AI_FIREBASE_PROJECT_ID`, `EXPO_PUBLIC_AI_FIREBASE_API_KEY`, `EXPO_PUBLIC_AI_FIREBASE_APP_ID` | Public client identifiers for the separate Firebase app with Firebase AI Logic enabled. All three are required for Ask AI. |
| `EXPO_PUBLIC_AI_FIREBASE_MESSAGING_SENDER_ID` | Required on Android for the native Ask AI Firebase app and App Check |
| `EXPO_PUBLIC_AI_FIREBASE_STORAGE_BUCKET` | Optional public storage identifier for the Ask AI Firebase app |
| `FIREBASE_ANDROID_CONFIG_PATH` | Local `google-services.json` path |
| `FIREBASE_IOS_CONFIG_PATH` | Local `GoogleService-Info.plist` path |

These are client identifiers, not Admin credentials. Never include service-account keys, OAuth client secrets, refresh tokens, or passwords. EAS preview has its public native identifiers and the Android configuration as a secret file variable. Debug and EAS signing fingerprints are registered in Firebase. Register any different Play App Signing certificate before a Play release and refresh its configuration.

## Architecture and checks

Screens → hooks → repositories → platform-specific Firebase. Native uses the registered default app; web initializes the citizen Web app (with opt-in reCAPTCHA v3 App Check when configured). Screens do not import Firestore.

Published public content (`publicConfig/bootstrap`, `publicCatalog`, `publicGuideDetails`, `publicMedia`) is accessible to both **Guest** and **Google-authenticated** users and cached under the dedicated shared `public` AsyncStorage namespace. Private account data (`citizenProfiles`, `saved`, `feedback`) remains strictly Google-authenticated and owner-scoped per UID. Guest mode persists locally across restarts, while logout and account switching cancel queries, purge account-scoped caches/recent searches, clear native Firestore persistence, and terminate/recreate the browser Firestore instance so private data never leaks across sessions.

`src/domain/public.ts` defines strict Zod wire contracts, `src/domain/verification.ts` gates official verification badges on `confidence === 'official_confirmed'`, and `src/utils/safeMediaUrl.ts` enforces allowlisted HTTPS media hosts. `src/cache/` handles TTLs, request deduplication, and epoch invalidation; `src/diagnostics/` contains dev-only operation estimates. Translations (EN/SI/TA), UI labels, theme/layout, and application enums remain local.

```powershell
npm run typecheck
npm run lint
npm test -- --runInBand
npx expo export --platform web --output-dir .expo/verification-web
npx expo export --platform android --output-dir .expo/verification-android
```

See [the implementation report](FIREBASE_IMPLEMENTATION.md) for schema, quotas, App Check rollout, and verification, and [database operations](../data-base/MOBILE_CONTENT.md) for publishing. The dashboard Publish action updates the citizen projection; one authenticated foreground bootstrap listener invalidates public caches automatically, while guests refresh via bounded TTLs and pull-to-refresh version checks. Saving a draft keeps it private. Install APK 1.0.1 or later for automatic updates.
