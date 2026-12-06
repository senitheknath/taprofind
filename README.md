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

Local Android builds require Android Studio, its SDK, a compatible JDK, and an emulator or connected device. The EAS cloud APK profile requires none of those locally. iOS requires macOS, Xcode, and CocoaPods; use `npm run ios` there. Expo Go cannot load these native Firebase/Google modules. Browsers use the Firebase JavaScript SDK and Google popup sign-in through platform-specific modules.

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
| `FIREBASE_ANDROID_CONFIG_PATH` | Local `google-services.json` path |
| `FIREBASE_IOS_CONFIG_PATH` | Local `GoogleService-Info.plist` path |

These are client identifiers, not Admin credentials. Never include service-account keys, OAuth client secrets, refresh tokens, or passwords. EAS preview has its public native identifiers and the Android configuration as a secret file variable. Debug and EAS signing fingerprints are registered in Firebase. Register any different Play App Signing certificate before a Play release and refresh its configuration.

## Architecture and checks

Screens → hooks → repositories → platform-specific Firebase. Native uses the registered default app; web initializes the citizen Web app. Screens do not import Firestore. Auth clears account-scoped React Query and disk/recent-search caches during logout/account switching. Native persistence is cleared; browser SDK memory is terminated and recreated, while offline content uses the account-scoped disk cache. `src/domain/public.ts` defines strict wire contracts. `src/cache/` handles TTLs and request sharing; `src/diagnostics/` contains dev-only operation estimates. Translations, UI labels, theme/layout and application enums remain local.

```powershell
npm run typecheck
npm run lint
npm test -- --runInBand
npx expo export --platform android --output-dir .expo/verification-export
```

See [the implementation report](FIREBASE_IMPLEMENTATION.md) for schema, quotas and verification, and [database operations](../data-base/MOBILE_CONTENT.md) for publishing. The live catalog contains the published English identity guide. The dashboard Publish action updates the citizen projection; one foreground bootstrap listener invalidates public caches so online clients refresh automatically. Saving a draft keeps it private. Install APK 1.0.1 or later for automatic updates.
