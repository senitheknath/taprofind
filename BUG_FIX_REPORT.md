# Taprofind — Comprehensive Production Bug Fix & Optimization Report

**Date:** 9 December 2026  
**Application:** Taprofind (`sri-lanka-information-center`, package `lk.osmex.infolanka`, v1.0.1)  
**Repositories Updated:**
- `C:\Users\aksek\OneDrive\Documents\taprofind\frontend` (`features/frontend`)
- `C:\Users\aksek\OneDrive\Documents\taprofind\data-base` (`features/data-base` — Firestore rules, composite indexes, and rules emulator tests only; all existing user changes preserved)

---

## 1. Executive Summary

All P0, P1, and P2 engineering, security, localization, performance, and maintainability findings from the Taprofind Citizen Frontend analysis have been resolved without altering the visual design, branding artwork, navigation structure, or Firebase Spark free-tier compatibility.

Key outcomes:
- **Fully Functional Guest Mode (P0):** Unauthenticated guests can browse published categories, guides, search results, guide details, and emergency helplines, refresh public content, change language/theme/text size, and stay in guest mode across app restarts. Firestore security rules now permit strictly bounded, read-only access to published public projections while keeping drafts, editorial records, staff collections, and all private citizen data (`citizenProfiles`, `saved`, `feedback`) server-enforced and Google-authenticated.
- **Startup & Verification Reliability (P1):** Root layout now manages the Expo SplashScreen lifecycle cleanly, handles `useFonts` errors and 5-second stalls with graceful system Sinhala/Tamil fallbacks, and gates every official verification badge across all screens through a centralized `confidence === 'official_confirmed'` validator.
- **Complete Trilingual Localization & Dark Mode (P1):** Eliminated all hardcoded English controls, achieved 100% EN/SI/TA key and placeholder parity, resolved localized related-guide titles via cache-first batched catalog lookups, enabled `userInterfaceStyle: "automatic"` with runtime `Appearance.setColorScheme` / Web `colorScheme` syncing, and made `ErrorBoundary` dark-mode aware.
- **Scalable Bookmarks, True Server-Side Sorting & Spark Optimization (P1/P2):** Replaced 20-item-truncated saved state with atomic transaction-maintained `savedCount`, bounded `documentId() in [...]` membership lookups, optimistic mutations with full rollback, server-side `A–Z`/`Z–A` catalog ordering, and missing composite indexes (including the previously missing `categoryId + kind + sortTitle` index).
- **Security Hardening & Dead-Code Cleanup (P2):** Replaced `startsWith('https://')` image checks with strict `SafeGuideImage` / `validateMediaUrl` allowlist validation, integrated opt-in Web Firebase App Check (`ReCaptchaV3Provider`), removed 13 unreachable legacy components (including mounted-but-unused `SidebarProvider`) and 2 unused font packages (`poppins`, `yaldevi`), and standardized user-facing branding to **Taprofind**.
- **Verification:** `tsc --noEmit` (0 errors), `eslint . --max-warnings 0` (0 errors/warnings), **81/81 frontend tests (20 suites)**, **33/33 database tests (10 publication + 8 publisher + 15 Firestore Emulator rules tests)**, and production **Expo Web & Android Metro exports** all pass.

---

## 2. Initial Codebase Condition

Baseline checks established in Phase 0 before edits:

| Baseline Check | Result |
| --- | --- |
| Frontend `npm run typecheck` | PASS (`0` errors) |
| Frontend `npm run lint` | PASS (`0` warnings) |
| Frontend `npm test -- --runInBand` | PASS (`16` suites, `64` tests) |
| Frontend Git working tree | Clean (`features/frontend`, HEAD `9ddf7a2`) |
| Database `npm run test:publication` | PASS (`10/10`) |
| Database `npm run test:publisher` | PASS (`8/8`) |
| Database `npm run test:rules` (Firestore Emulator) | PASS (`15/15`) |
| Database Git working tree | Active uncommitted changes on `features/data-base` (preserved intact) |

---

## 3. Issue-Resolution Matrix

| Issue ID | Priority | Issue | Root Cause | Fix | Files Changed | Test Coverage | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **ISS-01** | **P0** | Guest Mode landed on empty screens; pull-to-refresh triggered `permission-denied` | `useBootstrap`, `useCatalog`, `useGuide` required `!!user`; `firestore.rules` required `isCitizen()` on public collections; `refresh()` bypassed `enabled: false`; `guest` state was ephemeral React state | Opened read-only published access in `firestore.rules`; shared `PUBLIC_CACHE_SCOPE = 'public'`; persisted `isGuestMode` in Zustand; enabled public hooks for `!!user \|\| guest`; guarded all `refresh()` methods; kept private ops strictly Google-authenticated with contextual `SignInPromptSheet` | `data-base/firestore.rules`, `src/store/preferences.ts`, `src/services/auth/AuthProvider.tsx`, `src/cache/persistentCache.ts`, `src/hooks/useBootstrap.ts`, `useCatalog.ts`, `useGuide.ts`, `useContentSync.ts`, `useCitizenSearch.ts`, `useSearch.ts`, `src/components/ui/SignInPromptSheet.tsx`, screens | `guestMode.test.tsx`, `data-base/tests/firestore.rules.test.mjs` (Emulator) | **FIXED BUT NOT FULLY VERIFIED** *(emulator & unit verified; production rules deploy + live guest testing pending manual deployment)* |
| **ISS-02** | **P1** | Permanent blank screen risk on font load error or stall; SplashScreen unmanaged | `_layout.tsx` ignored `useFonts` error element, had no timeout, rendered an empty `<View>`, and never called `SplashScreen.preventAutoHideAsync()` / `hideAsync()` | Managed `SplashScreen` lifecycle safely; handled `fontError` and 5s timeout; added `fontsAvailable` system Sinhala/Tamil fallback in `useTheme.ts`; waited for Zustand hydration; rendered themed accessible `LoadingState` | `src/app/_layout.tsx`, `src/theme/useTheme.ts`, `src/store/preferences.ts`, `jest.setup.ts` | `startupAndDarkMode.test.tsx` | **FIXED AND VERIFIED** |
| **ISS-03** | **P1** | Misleading "Verified" dates shown for `secondary_source` / `unverified` guides | `(tabs)/index.tsx`, `(tabs)/categories.tsx`, and `guide/[id].tsx` read `lastVerified` directly without checking `confidence === 'official_confirmed'` | Created centralized `src/domain/verification.ts` (`getVerifiedDate`, `isOfficiallyConfirmed`, `isIsoDateString`) and applied across `catalogRepository.ts`, `savedRepository.ts`, `index.tsx`, `categories.tsx`, `saved.tsx`, `guide/[id].tsx`, `ResultCard.tsx` | `src/domain/verification.ts`, `catalogRepository.ts`, `savedRepository.ts`, `index.tsx`, `categories.tsx`, `saved.tsx`, `guide/[id].tsx`, `ResultCard.tsx` | `verificationAndLocalization.test.tsx`, `ResultCard.test.tsx` | **FIXED AND VERIFIED** |
| **ISS-04** | **P1** | Hardcoded English UI strings, missing SI/TA keys, duplicated Home search text, wrong filter sheet labels, raw English related-guide slugs | `more.tsx` hardcoded Preferences/Dark Mode/Text Size labels; `locales.ts` used `...strings` spreads hiding untranslated keys; `categories.tsx` reused `refresh`/`allGuides`; `guide/[id].tsx` stripped slug prefixes instead of fetching localized titles | Removed `...strings` spreads in `locales.ts`; added complete EN/SI/TA translations + `formatString()` template helper; de-duplicated Home heading vs placeholder; fixed Reset/Apply/Cancel/Clear labels; added cache-first batched `useRelatedGuides` hook | `src/content/format.ts`, `strings.ts`, `locales.ts`, `src/hooks/useRelatedGuides.ts`, `catalogRepository.ts`, `index.tsx`, `categories.tsx`, `more.tsx`, `search.tsx`, `guide/[id].tsx`, `search-results.tsx`, `category/[id].tsx` | `verificationAndLocalization.test.tsx` (100% key/placeholder parity + localized related guides) | **FIXED AND VERIFIED** |
| **ISS-05** | **P1** | Bookmark state truncated at 20 items; Profile count capped at 20; unnecessary reads on Guides & Profile | `categories.tsx` and `more.tsx` called `useSaved()` (1st 20-item page only) and mutations lacked optimistic rollback | Added atomic `runTransaction`-maintained `savedCount` on `citizenProfiles/{uid}` (with one-time bounded backfill for legacy profiles), bounded `getSavedMembershipBatch` (`documentId() in [...]`, `limit(20)`), pagination deduplication, and optimistic updates with full rollback | `data-base/firestore.rules`, `src/domain/public.ts`, `profileRepository.ts`, `savedRepository.ts`, `useSaved.ts`, `categories.tsx`, `more.tsx` | `bookmarksAndSorting.test.tsx` (0, 1, 20, 21, 105+ items, rollback), `citizenFlows.test.ts`, `firestore.rules.test.mjs` | **FIXED BUT NOT FULLY VERIFIED** *(unit & emulator verified; production rules deploy required for `savedCount` updates on live Firestore)* |
| **ISS-06** | **P1** | Incomplete Dark Mode (native light lock, light-only `ErrorBoundary`) | `app.json` forced `"userInterfaceStyle": "light"`; `ErrorBoundary.tsx` hardcoded `colorTokens.light`; inputs/refresh spinners lacked dark styling | Set `"userInterfaceStyle": "automatic"`, synced runtime `Appearance.setColorScheme` & Web `colorScheme` to user's `themeMode`, made `ErrorBoundary` dark/light aware, added `keyboardAppearance` and themed `RefreshControl` | `app.json`, `src/app/_layout.tsx`, `src/components/ErrorBoundary.tsx`, `SearchBar.tsx`, `index.tsx`, `categories.tsx`, `search.tsx`, `feedback.tsx` | `startupAndDarkMode.test.tsx` | **FIXED BUT NOT FULLY VERIFIED** *(web & Jest verified; physical Android/iOS native keyboard/alert appearance requires device verification)* |
| **ISS-07** | **P2** | 13 unreachable post-redesign UI modules (incl. globally mounted `SidebarProvider`) & 2 unused font packages | Leftover components and `@expo-google-fonts/poppins` / `yaldevi` remained after UI redesign | Audited static/dynamic/test/asset references; removed 13 dead component files, `CategoryGrid.test.tsx`, unused `AppHeader.onMenuPress`, and uninstalled `poppins` & `yaldevi` | `package.json`, `package-lock.json`, `_layout.tsx`, `Screen.tsx`, `AppHeader.tsx`, `uiPrimitives.test.tsx` + 14 deleted files | `typecheck`, `lint`, Web & Android exports, `uiPrimitives.test.tsx` | **FIXED AND VERIFIED** |
| **ISS-08** | **P2** | Client-side partial-page sorting, missing `categoryId + kind` Firestore index, low Search discoverability | Screens sorted only loaded items via `localeCompare`; `firestore.indexes.json` lacked `DESC` and `categoryId+kind` indexes; Search tab was hidden behind a single sliders icon | Replaced client sorting with true server-side `sortDir: 'asc' \| 'desc'` (`sortTitle` + `__name__`), resetting cursors cleanly; added all missing `ASC`/`DESC` indexes to `firestore.indexes.json`; added Search header button on Guides tab & submit control on Search screen | `data-base/firestore.indexes.json`, `catalogRepository.ts`, `useCatalog.ts`, `useSearch.ts`, `useCategoryServices.ts`, `categories.tsx`, `category/[id].tsx`, `search-results.tsx`, `search.tsx`, `index.tsx` | `bookmarksAndSorting.test.tsx`, `catalogRepository.test.ts` | **FIXED BUT NOT FULLY VERIFIED** *(requires deploying updated `firestore.indexes.json` before `Z–A` & `categoryId+kind` run on live Firestore)* |
| **ISS-09** | **P1** | Weak external guide image check (`startsWith('https://')`) | `guide/[id].tsx` checked only URL prefix without host allowlist, port/credential checks, or runtime error fallback | Added `src/utils/safeMediaUrl.ts` (`validateMediaUrl`, `ALLOWED_MEDIA_DOMAINS`) and `SafeGuideImage` component with runtime `onError` fallback | `src/utils/safeMediaUrl.ts`, `src/components/ui/SafeGuideImage.tsx`, `src/app/guide/[id].tsx` | `safeMediaUrl.test.tsx` | **FIXED AND VERIFIED** |
| **ISS-10** | **P2** | Firebase App Check not configured | No client App Check wiring existed and Console attestation providers were unregistered | Implemented opt-in Web App Check (`ReCaptchaV3Provider`) in `appCheck.web.ts` wired into `index.web.ts`, added native stub `appCheck.ts` and `.env.example` vars without committing debug tokens; documented phased Console setup | `src/services/firebase/appCheck.web.ts`, `appCheck.ts`, `index.web.ts`, `src/config/env.ts`, `.env.example` | `webFirebase.test.ts` | **REQUIRES EXTERNAL CONFIGURATION** *(Web client ready; reCAPTCHA v3 site key, Play Integrity/App Attest registration & Monitor-before-Enforce Console setup required)* |
| **ISS-11** | **P2** | Inconsistent `TaproFind` / `Taprofind` branding & stale documentation | Mixed capitalization across strings/locales and outdated test counts/guest docs | Standardized user-facing brand strings to `Taprofind`; updated `README.md`, `DEPLOYMENT.md`, `FIREBASE_IMPLEMENTATION.md`, and created `BUG_FIX_REPORT.md` | `strings.ts`, `locales.ts`, `README.md`, `DEPLOYMENT.md`, `FIREBASE_IMPLEMENTATION.md`, `BUG_FIX_REPORT.md` | `verificationAndLocalization.test.tsx`, `welcomeScreen.test.tsx` | **FIXED AND VERIFIED** |

---

## 4. Detailed Root Causes & Implemented Solutions

### 4.1 P0 — Guest Mode Architecture & Public Access
- **Root Cause:** Commit `674f79b` introduced a `guest` flag on `WelcomeScreen`'s primary "Get started" button without updating data hooks (`useBootstrap`, `useCatalog`, `useGuide`), cache partitioning, or `firestore.rules`. Guests entered `/(tabs)` with all public queries disabled (`enabled: !!user`), and pulling to refresh called `getBootstrap` / `result.refetch()` directly, bypassing `enabled: false` and failing with `permission-denied`.
- **Solution:**
  - Dedicated `PUBLIC_CACHE_SCOPE = 'public'` in `src/cache/persistentCache.ts` separates public cached projections (`taprofind:content:v1:public:*`) from private account data (`taprofind:content:v1:<uid>:*`) and local guest recent searches (`taprofind:content:v1:guest:recent`).
  - Persisted `isGuestMode` in `usePreferencesStore` so guest sessions survive app restarts and land directly in `/(tabs)`. Signing in with Google clears `isGuestMode`; signing out resets `isGuestMode` to `false` and purges all private caches and native/web Firestore sessions.
  - Enabled public hooks (`useBootstrap`, `useCatalog`, `useGuide`, `useRelatedGuides`) for `(!!user || guest) && !setupError` and guarded every `refresh()` callback against executing when `!enabled`.
  - Kept `useContentSync` (`onSnapshot`) active only for authenticated foreground sessions so anonymous web bounces do not churn Spark listener reads; guests stay updated via TTLs (15m catalog, 1h detail, 24h bootstrap) and version-checked pull-to-refresh (`bootstrap.refresh()` invalidates stale public catalog/guide caches whenever `contentVersion` changes).
  - Replaced abrupt guest bookmark redirects with a contextual `SignInPromptSheet` rendered only when a guest triggers an account-required action.

### 4.2 P1 — Startup, Font Loading & Dark Mode
- **Root Cause:** `_layout.tsx` checked `if (!fontsLoaded || loading) return <View />`, ignoring `fontError` and `SplashScreen`, leaving the app vulnerable to a permanent blank screen if a font asset failed or stalled. `app.json` forced light appearance globally, and `ErrorBoundary.tsx` hardcoded `colorTokens.light`.
- **Solution:**
  - Invoked `SplashScreen.preventAutoHideAsync()` at module scope and `SplashScreen.hideAsync()` once fonts settle (`fontsLoaded || !!fontError || fontTimedOut` after 5 seconds), preferences hydrate, and auth initializes.
  - Added `fontsAvailable` flag to `usePreferencesStore`; when custom fonts fail or time out, `useTheme()` automatically falls back to platform system fonts supporting Latin, Sinhala, and Tamil.
  - Updated `app.json` to `"userInterfaceStyle": "automatic"`, synced `Appearance.setColorScheme(theme.mode)` on native and `document.documentElement.style.colorScheme` on web, updated `ErrorBoundary` with pre-built `lightStyles` and `darkStyles`, and styled `TextInput` (`keyboardAppearance`) and `RefreshControl` for dark mode.

### 4.3 P1 — Official Verification Badges & Localization
- **Root Cause:** Home, Guides, and Guide Detail displayed `lastVerified` without checking `confidence === 'official_confirmed'`. Profile had hardcoded English preference labels, `locales.ts` hid missing translations behind `...strings` spreads, filter buttons reused wrong labels, and related guides displayed regex-stripped English slugs.
- **Solution:**
  - Added `src/domain/verification.ts` (`getVerifiedDate` verifies both `confidence === 'official_confirmed'` and real calendar `YYYY-MM-DD` validity) and wired it into every surface and repository.
  - Removed `...strings` spreads from `locales.ts`, added full EN/SI/TA translations with `formatString()` template interpolation, de-duplicated Home's hero question from the search placeholder, fixed Reset/Apply/Cancel/Clear labels, and added `useRelatedGuides` to resolve localized published titles from cache or one batched `publicCatalog` query.

### 4.4 P1/P2 — Bookmarks, Server-Side Sorting & Search Discoverability
- **Root Cause:** Guides and Profile called `useSaved()` (20-item page 1 only), causing bookmarks beyond item 20 to show unsaved and Profile to cap at `"20 saved"` while incurring extra cold-start reads. Screens sorted loaded pages client-side with `localeCompare`, breaking multi-page ordering, and `firestore.indexes.json` was missing `DESC` and `categoryId + kind` indexes.
- **Solution:**
  - Updated `saveGuide` / `removeSavedGuide` to execute atomically inside `runTransaction`, maintaining `savedCount` on `citizenProfiles/{uid}` with idempotency guards (duplicate saves do not double-count; deleting a non-existent doc does not decrement).
  - Added `syncLegacySavedCount` one-time bounded backfill for pre-existing user profiles lacking `savedCount`.
  - Replaced `useSaved()` in Guides with `useSavedIdsForCatalog` (`getSavedMembershipBatch` using `where(documentId(), 'in', chunk)` + `limit(20)`), and in Profile with `useSavedCount` (0 extra reads once cached).
  - Added optimistic cache updates across `saved`, `saved-membership`, `saved-batch`, and `profile` with full snapshot rollback on failure, plus pagination deduplication in `useSaved` and `useCatalog`.
  - Replaced client-side sorting with server-side `sortDir: 'asc' | 'desc'` (`orderBy('sortTitle', dir), orderBy(documentId(), dir)`), resetting pagination cursors cleanly via query/cache keys. Added a Search header button on Guides and quick-submit/validation feedback on Search.

### 4.5 Security Hardening (External Media & App Check)
- **External Media:** Replaced `rawUrl.startsWith('https://')` with `validateMediaUrl` (`src/utils/safeMediaUrl.ts`) checking raw control characters before trim, strict `URL` parsing, `https:`, zero credentials, port 443 only, IP/localhost/trailing-dot rejection, and explicit `ALLOWED_MEDIA_DOMAINS` (`taprofind-citizen.web.app`, `taprofind-citizen.firebaseapp.com`, `taprofind-web.web.app`, `taprofind-web.firebaseapp.com`, `gov.lk`). Wrapped rendering in `SafeGuideImage` with runtime `onError` fallback.
- **Firebase App Check:** Added `src/services/firebase/appCheck.web.ts` using bundled `firebase/app-check` (`ReCaptchaV3Provider`, free on Spark up to 1M calls/mo) activated only when `EXPO_PUBLIC_FIREBASE_APP_CHECK_WEB_SITE_KEY` is provided, with dev-only ephemeral debug token opt-in (`EXPO_PUBLIC_FIREBASE_APP_CHECK_DEBUG=true`, never committed). Added native integration hook `src/services/firebase/appCheck.ts` documenting Play Integrity / App Attest rollout.

---

## 5. Modified & Added Files

### Frontend (`C:\Users\aksek\OneDrive\Documents\taprofind\frontend`)
- **Modified:** `.env.example`, `app.json`, `jest.setup.ts`, `package.json`, `package-lock.json`, `README.md`, `DEPLOYMENT.md`, `FIREBASE_IMPLEMENTATION.md`, `src/app/_layout.tsx`, `src/app/(tabs)/index.tsx`, `src/app/(tabs)/categories.tsx`, `src/app/(tabs)/more.tsx`, `src/app/(tabs)/saved.tsx`, `src/app/(tabs)/search.tsx`, `src/app/category/[id].tsx`, `src/app/feedback.tsx`, `src/app/guide/[id].tsx`, `src/app/search-results.tsx`, `src/cache/contentSync.ts`, `src/cache/persistentCache.ts`, `src/components/ErrorBoundary.tsx`, `src/components/features/ResultCard.tsx`, `src/components/ui/AppHeader.tsx`, `src/components/ui/DataState.tsx`, `src/components/ui/Screen.tsx`, `src/components/ui/SearchBar.tsx`, `src/config/env.ts`, `src/content/locales.ts`, `src/content/strings.ts`, `src/domain/public.ts`, `src/domain/types.ts`, `src/hooks/useBootstrap.ts`, `src/hooks/useCatalog.ts`, `src/hooks/useCategoryServices.ts`, `src/hooks/useCitizenSearch.ts`, `src/hooks/useContentSync.ts`, `src/hooks/useGuide.ts`, `src/hooks/useSaved.ts`, `src/hooks/useSearch.ts`, `src/repositories/catalogRepository.ts`, `src/repositories/profileRepository.ts`, `src/repositories/savedRepository.ts`, `src/services/auth/AuthProvider.tsx`, `src/services/firebase/firestore.ts`, `src/services/firebase/firestore.web.ts`, `src/services/firebase/index.web.ts`, `src/store/preferences.ts`, `src/theme/useTheme.ts`, `src/__tests__/citizenFlows.test.ts`, `src/__tests__/uiPrimitives.test.tsx`, `src/__tests__/webFirebase.test.ts`, `src/__tests__/welcomeScreen.test.tsx`.
- **Added:** `BUG_FIX_REPORT.md`, `src/content/format.ts`, `src/domain/verification.ts`, `src/hooks/useRelatedGuides.ts`, `src/components/ui/SafeGuideImage.tsx`, `src/components/ui/SignInPromptSheet.tsx`, `src/services/firebase/appCheck.ts`, `src/services/firebase/appCheck.web.ts`, `src/utils/safeMediaUrl.ts`, `src/__tests__/guestMode.test.tsx`, `src/__tests__/startupAndDarkMode.test.tsx`, `src/__tests__/verificationAndLocalization.test.tsx`, `src/__tests__/bookmarksAndSorting.test.tsx`, `src/__tests__/safeMediaUrl.test.tsx`.

### Database (`C:\Users\aksek\OneDrive\Documents\taprofind\data-base`)
- **Modified:** `firestore.rules`, `firestore.indexes.json`, `tests/firestore.rules.test.mjs`.

---

## 6. Removed Files & Dependencies

- **Removed Dead Components & Obsolete Test (14 files):**
  - `src/components/ui/SidebarNav.tsx` (and removed `<SidebarProvider>` from `_layout.tsx` & `useSidebar` from `Screen.tsx`)
  - `src/components/ui/BrandLogo.tsx`
  - `src/components/features/WelcomeHeader.tsx`
  - `src/components/features/CategoryGrid.tsx`
  - `src/components/features/CategoryTile.tsx`
  - `src/components/features/EmergencyRow.tsx`
  - `src/components/ui/EmergencyTile.tsx`
  - `src/components/features/RecentSearchRow.tsx`
  - `src/components/ui/DotBarChart.tsx`
  - `src/components/ui/LargeTitleHeader.tsx`
  - `src/components/ui/StatNumber.tsx`
  - `src/components/ui/StepList.tsx`
  - `src/components/ui/Toast.tsx`
  - `src/__tests__/CategoryGrid.test.tsx`
- **Removed Unused Dependencies (2 packages):**
  - `@expo-google-fonts/poppins`
  - `@expo-google-fonts/yaldevi`
  - Exported Web assets decreased from 33 to 31.

---

## 7. Architecture Changes

1. **Two-Tier Cache Isolation:** Public content moved from per-UID disk keys to `taprofind:content:v1:public:*`, while private records remain strictly under `taprofind:content:v1:<uid>:*` (and local guest search history under `taprofind:content:v1:guest:recent`). Guest-to-authenticated transitions reuse warm public caches with zero duplicate Firestore reads while guaranteeing zero private leakage across accounts or logouts.
2. **Transaction-Backed Saved Counter + Batched Membership:** Replaced full/first-page saved list polling on Guides and Profile with `citizenProfiles/{uid}.savedCount` (atomic `runTransaction`) and `getSavedMembershipBatch` (`documentId() in [...]`, `limit(20)`).
3. **Resilient Startup Pipeline:** Added explicit `SplashScreen` hold/release sequencing coupled with font error/timeout handling, Zustand hydration gating, and system font fallback.

---

## 8. Security Changes

- **Public Read-Only Surface:** Unauthenticated read access is strictly scoped to `publicConfig/bootstrap` (`get` only), `publicCatalog/{id}` (`get`/`list` where `visibility == 'published'` and `limit <= 20`), `publicGuideDetails/{id}` (`get` only where `visibility == 'published'`, `list: false`), and `publicMedia/{filename}` (`get` only, `list: false`). All writes, drafts, editorial collections, staff records, and `citizenProfiles/{uid}` remain strictly denied to guests.
- **Profile Counter Bounds:** `firestore.rules` enforces `savedCount` as an optional integer in `[0, 100000]` with owner-only Google authentication and `updatedAt == request.time`.
- **Media Host Allowlist:** External guide images now require HTTPS on port 443 from explicit Taprofind or `gov.lk` hosts with zero credentials or control characters.
- **App Check Readiness:** Web App Check (`ReCaptchaV3Provider`) activates automatically once `EXPO_PUBLIC_FIREBASE_APP_CHECK_WEB_SITE_KEY` is configured; zero debug tokens committed.

---

## 9. Firestore Rules & Index Changes

- **`data-base/firestore.rules`:**
  - `publicMedia/{filename}`: `allow get: if true;` (unchanged `list: false`, write `canPublish()`).
  - `publicConfig/bootstrap`: `allow get: if true;` (unchanged `list/create/delete: false`, update `canPublish()`).
  - `publicCatalog/{catalogId}`: `allow get: if canPublish() || resource.data.visibility == 'published';`, `allow list: if resource.data.visibility == 'published' && smallCitizenPage();`.
  - `publicGuideDetails/{catalogId}`: `allow get: if canPublish() || resource.data.visibility == 'published';` (unchanged `list: false`).
  - `validCitizenProfile(data)`: added optional `savedCount` (`int`, `0..100000`).
- **`data-base/firestore.indexes.json`:**
  - Added 6 `DESCENDING` `sortTitle` composite indexes mirroring existing `ASCENDING` `publicCatalog` indexes (for true server-side `Z–A` sorting).
  - Added 2 missing composite indexes for `(visibility ASC, locale ASC, categoryId ASC, kind ASC, sortTitle ASC|DESC)` required by Home category pill filtering and Guides category+type filtering.

---

## 10. Firebase Spark Quota Implications (Estimated vs. Measured)

*Note: All read/write counts below are derived from query structures and verified in unit/emulator tests; live production billing also includes Firestore rule lookups and index-entry charges.*

| User Action | Before (Est. Reads / Writes) | After (Est. Reads / Writes) | Impact |
| --- | --- | --- | --- |
| **First launch (Guest)** | Broken (`0` reads, empty UI; pull-to-refresh caused `permission-denied`) | `1` bootstrap + `<=20` Home catalog (`0` listener reads) | Functional within Spark; no anonymous `onSnapshot` churn |
| **First launch (Signed-in)** | `1` bootstrap + `1` listener + `1` profile + `<=20` Home catalog | Same (`1` bootstrap + `1` listener + `1` profile + `<=20` catalog) | Neutral; guest->sign-in transition now reuses warm public cache (`-21` reads saved) |
| **Subsequent launch (within TTL)** | `0` content reads (`1` listener if signed in) | `0` reads (Guest), `0` content + `1` listener (Signed-in) | Optimal TTL reuse |
| **Opening Guides tab (Signed-in)** | Up to **`20` saved reads** (`useSaved()`) + catalog page | **`1..k` matched saved reads** (`getSavedMembershipBatch`, only matched IDs in visible 20) + catalog | Saves up to `19` reads per visit; accurate beyond 20 saves |
| **Opening Profile tab (Signed-in)** | Up to **`20` saved reads** (`useSaved()`) | **`0` extra reads** (reads `savedCount` from cached profile) | Saves up to `20` reads per visit; accurate for 100+ saves |
| **Searching for a service** | `<=20` reads (450ms debounce, 2+ chars) | Same (`<=20` reads; 15m TTL cache) | Preserved |
| **Opening a guide** | `1` detail + `1` membership (if signed in) | `1` detail + `1` membership (signed in) + `0..1` batched related-titles query (only if uncached related IDs exist) | Bounded; avoids N+1 reads |
| **Save / Remove bookmark** | `1` write or `1` delete (no count sync) | `2` reads + `2` writes (save) / `2` reads + `1` delete + `1` write (remove) inside atomic `runTransaction` | Small transactional overhead ensures exact `savedCount` and idempotency |
| **Refreshing public content** | `1` bootstrap + `<=20` catalog | Same; skips catalog/guide invalidation if `contentVersion` unchanged | Preserved & version-aware |

---

## 11. Tests Added

- **`src/__tests__/guestMode.test.tsx`** (3 tests): Guest persistence & restart routing, public browsing/refresh under `PUBLIC_CACHE_SCOPE`, blocked pre-entry refresh & private write guards, guest-to-auth transition, account switching, logout private-cache purge, and Spark guest listener suppression.
- **`src/__tests__/startupAndDarkMode.test.tsx`** (4 tests): Successful font load + SplashScreen hide, `fontError` recovery with system font fallback, 5s slow-font timeout recovery + accessible progress indicator, dark/light/Sinhala `ErrorBoundary` rendering and retry recovery.
- **`src/__tests__/verificationAndLocalization.test.tsx`** (3 tests): All confidence levels (`official_confirmed`, `secondary_source`, `unverified`, unknown, invalid dates), GuideScreen metadata suppression + localized related titles & safe fallback, 100% EN/SI/TA key & placeholder parity + `Taprofind` casing verification.
- **`src/__tests__/bookmarksAndSorting.test.tsx`** (6 tests): `getSavedMembershipBatch` chunking beyond 20 items, legacy `savedCount` backfill for `0`, `1`, `20`, `21`, `105` guides, atomic idempotent `saveGuide`/`removeSavedGuide`, optimistic update + error rollback across count/batch/list, server-side `desc` sorting, and cross-page deduplication.
- **`src/__tests__/safeMediaUrl.test.tsx`** (3 tests): Trusted host allowlist, rejection of 16 malformed/malicious URL classes (including raw control chars, IPs, credentials, ports, lookalikes), and `SafeGuideImage` fallback on blocked URL & runtime `onError`.
- **`src/__tests__/webFirebase.test.ts`** (+1 test): Opt-in Web App Check initialization & idempotency.
- **`data-base/tests/firestore.rules.test.mjs`** (expanded): Guest read-only public assertions, draft/editorial/private denial for guests, `publicMedia` get vs list, `savedCount` bounds (`-1`, `100001`), and batched `documentId() in [...]` queries on `saved` & `publicCatalog`.

---

## 12. Actual Test & Build Results

All commands executed locally on 9 December 2026:

| Suite / Command | Result | Details |
| --- | --- | --- |
| `npm run typecheck` (`frontend`) | **PASS (`0`)** | Zero TypeScript errors (`strict` + `noUncheckedIndexedAccess`) |
| `npm run lint` (`frontend`) | **PASS (`0`)** | Zero errors, zero warnings (`--max-warnings 0`) |
| `npm test -- --runInBand` (`frontend`) | **PASS (`0`)** | **20/20 suites passed, 81/81 tests passed** |
| `npx expo export --platform web` | **PASS (`0`)** | 3,822 modules, 31 assets, 20 web bundles |
| `npx expo export --platform android` | **PASS (`0`)** | 4,337 modules, 39 assets, Hermes `.hbc` bundle |
| `npm run test:publication` (`data-base`) | **PASS (`0`)** | **10/10 tests passed** |
| `npm run test:publisher` (`data-base`) | **PASS (`0`)** | **8/8 tests passed** |
| `npm run test:rules` (`data-base`, Firestore Emulator) | **PASS (`0`)** | **15/15 tests passed** |

---

## 13. Remaining Limitations & Unverified Items

- **Physical Android / iOS Device Verification (NOT VERIFIED):** No Android emulator/device or macOS/Xcode environment is available on this machine. Real-device testing of native Google One-Tap login, native SplashScreen transition, iOS/Android dark-mode system dialogs/keyboards, offline persistence, and `tel:` dialing must be performed after rebuilding via EAS.
- **Production Firebase Deployment (NOT PERFORMED):** Per requirements, no production rules, indexes, Hosting releases, or EAS builds were deployed automatically.
- **Native App Check (`@react-native-firebase/app-check`):** Not yet installed or enforced pending Firebase Console Play Integrity / App Attest setup and signed-build verification.
- **Platform Appearance Limitation:** On Web, `document.documentElement.style.colorScheme` controls scrollbars and form controls, while OS-level browser chrome remains user-controlled. Native `Alert.alert` styling follows `Appearance.setColorScheme` on modern iOS/Android but may vary across OEM Android skins.

---

## 14. Required Manual Firebase & Deployment Configuration

Execute these steps in order before public launch:

1. **Deploy Firestore Rules & Indexes** (from `C:\Users\aksek\OneDrive\Documents\taprofind\data-base`):
   ```powershell
   node node_modules/firebase-tools/lib/bin/firebase.js deploy --only firestore:rules,firestore:indexes --project taprofind-web --non-interactive
   ```
   Wait until all new `publicCatalog` indexes report `READY` in Firebase Console before exercising `Z–A` sorting or Home category pills in production.
2. **Rebuild & Deploy Citizen Web App** (from `frontend`):
   ```powershell
   npx expo export --platform web
   node ../data-base/node_modules/firebase-tools/lib/bin/firebase.js deploy --only hosting:citizen --project taprofind-web --non-interactive
   ```
3. **Build & Device-Test Updated Android APK** (from `frontend`):
   ```powershell
   npx eas-cli@27.11.0 build --platform android --profile preview
   ```
   Verify guest browsing, guest->Google upgrade, bookmarking >20 guides, offline restart, Sinhala/Tamil switching, and dark mode on a physical Android device.
4. **Phased Firebase App Check Rollout (Optional Spark Hardening):**
   - **Web:** Register the citizen Web app in Firebase Console -> App Check with **reCAPTCHA v3** (free tier: 1M calls/mo). Set `EXPO_PUBLIC_FIREBASE_APP_CHECK_WEB_SITE_KEY` in `.env` / CI and redeploy Web.
   - **Android / iOS:** Register **Play Integrity** (Android; free up to 10k req/day) and **App Attest** (iOS) in Firebase Console, install `@react-native-firebase/app-check` in a native EAS build, and verify valid tokens in **Monitor mode** across Web, Android, and iOS before ever enabling Enforcement.

---

## 15. Production-Readiness Assessment

- **Codebase Readiness:** **READY** for staging/production deployment (strict types, 0 lint warnings, 114 total automated tests passing across frontend & database, clean Web & Android exports, Spark-bounded queries).
- **Release Gate:** Must deploy updated `firestore.rules` + `firestore.indexes.json` first and run physical-device smoke tests on the rebuilt Android APK before promoting to public users.

---

## 16. Rollback Instructions

- **Frontend Code Rollback:**
  - Before pushing/committing: `git checkout -- .` and remove untracked files under `src/` (`git clean -fd src/`), or revert the commit once committed (`git revert <commit-sha>`).
  - Restore previous Hosting release via Firebase Console -> Hosting (`taprofind-citizen`) -> Release history -> Rollback.
- **Firestore Rules & Indexes Rollback:**
  - Restore `data-base/firestore.rules` and `data-base/firestore.indexes.json` from Git (`git checkout -- firestore.rules firestore.indexes.json`) or `.local-backups/firestore.rules.before-mobile` and redeploy with `firebase deploy --only firestore:rules,firestore:indexes --project taprofind-web`.
  - Note: Existing `savedCount` integers written to `citizenProfiles/{uid}` are harmless if rules are rolled back only if the field remains allowed or is cleaned; keep `savedCount` in `validCitizenProfile` if rolling back only the frontend binary.
