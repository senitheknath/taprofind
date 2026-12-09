/**
 * Native Firebase App Check integration point (Play Integrity on Android, App Attest on iOS).
 *
 * `@react-native-firebase/app-check` is intentionally not bundled until Play Integrity / App Attest
 * registration and signed-build verification are completed in the Firebase Console.
 * See `FIREBASE_IMPLEMENTATION.md` and `BUG_FIX_REPORT.md` for the phased rollout guide.
 */
export function ensureNativeAppCheck(): boolean {
  return false;
}
