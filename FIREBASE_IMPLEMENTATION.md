# Firebase mobile implementation — 4 December 2026

## Delivered behavior and changed files

Google login gates citizen routes. Home/categories/emergency contacts share one Firebase bootstrap. Search uses published summaries, language/type/category filters and 20-item cursor pages. Guide pages render instructions, documents, fees, notices, contacts, approved image URLs, FAQs, sources and related published guides. Saved snapshots and language preferences sync per account; recent searches stay local. Feedback writes a validated submission under its owner's UID.

Runtime data mocks and their provider interfaces were deleted. New `repositories/`, `cache/`, `services/auth/`, `services/firebase/`, wire contracts, hooks and diagnostics replace them. Existing screens/navigation/theme components were integrated; login, guide, feedback, account and notification routes were added. New Firebase build configuration, ignored native configs, environment template, logo assets and meaningful tests support the integration. Database changes add publication/seed tools, reviewed reference input, private legacy staging, tests and additive rules/indexes. The live compiled Firebase admin build now has a publication adapter; its older local Express sources remain separate. See the database operations guide for deployment and recovery.

Loading, retry, empty and cached-offline states replace fake data. Sinhala/Tamil UI dictionaries/fonts follow the selected language; some existing onboarding copy still falls back to English. Published guide translations require their own published locale and translated steps, never draft fallback.

## Schema and access

Exact fields, lengths and enums are in `src/domain/public.ts`. Public DTOs reject unexpected fields.

| Path | Data | Access and pattern |
| --- | --- | --- |
| `publicConfig/bootstrap` | Schema/content versions, update time, localized categories/counts, life events, emergency contacts, suggestions | Google-authenticated get plus one foreground signal listener; 24h fallback TTL |
| `publicCatalog/{guideId}_{language}` | IDs, locale/kind/action/category, title/summary, agency/source, verification/confidence, sort/search keys, source version | Published+locale query; optional filters; 20/page; 15min TTL |
| `publicGuideDetails/{catalogId}` | Summary snapshot, eligibility/outcome/processing time, ordered blocks, sources, related IDs | Published get only, no list; 1h TTL |
| `citizenProfiles/{uid}` | Preferred language and created/updated server timestamps | Owner get/create/update; 24h cache; 500ms write debounce |
| `citizenProfiles/{uid}/saved/{catalogId}` | Bounded summary snapshot and server savedAt | Owner-only get/list/write/delete; 20/page; 15min TTL |
| `citizenProfiles/{uid}/feedback/{id}` | Kind, service ID, trimmed 10–2,000 character message, server creation timestamp | Owner create/get/list/delete; no update |
| `migrationDrafts/legacy_mobile_v1` | Original UI data, explicitly unreviewed | Admin-only read; Admin SDK writes |
| Existing editorial collections | Guides, versions, agencies, contacts, documents, sources, metadata and staff users | Existing staff permissions preserved; citizens denied |

Public summary budget: 8 KiB. Detail budget: 64 KiB UTF-8 and 16,384 JSON characters. Text and arrays are bounded. Publication validates dependencies/translations/version/confidence and requires reviewed HTTPS image URLs. No base64, Cloud Storage or Cloud Functions dependencies were added.

## Free-tier behavior and estimate

Native Android/iOS Firestore persistence is enabled by the SDK default. An explicit validated AsyncStorage TTL cache avoids server requests, survives restarts, and falls back to stale content only on network failures. Permission/schema errors remain errors. Caches are partitioned by UID and purged on logout; active requests and disk writes cannot repopulate the purged cache.

Catalog/detail reads remain bounded one-time operations. One authenticated foreground snapshot listener watches publicConfig/bootstrap. A server-confirmed contentVersion change cancels in-flight public queries, prevents old reads from restoring stale disk entries, invalidates public caches, and refreshes visible queries; it disconnects on background/logout. React Query shares requests, retries transient reads twice with exponential backoff, and disables automatic focus/reconnect refetch. Search waits 450ms and requires two characters. Its bounded prefix/approved-term index is not full-text search. Citizen writes require connectivity and show a retry state offline. Saves use one set, removal one delete, and timestamps come from the server.

Example **cold daily session**: bootstrap 1 + profile 1 + search page 20 + three guides 3 + ten saved items 10 = **35 document reads**. Two saves and one feedback submission = **3 writes**; initial profile creation adds one write. The signal listener adds one read per connection and each publication; an initial bootstrap request can add a second read. Publication refreshes visible content, so the 35-read example excludes these additional costs. Fresh shared screen revisits add zero content reads while the signal stays unchanged. Each extra page adds up to 20, each uncached detail 1; even an empty query costs at least one read. Manual refresh, extra searches, retries and saved-list invalidation add usage. Logout deliberately makes the next sign-in cold.

At 1,000 such users/day this example is about 35,000 document reads and 3,000 writes/day before index-entry reads, rule lookups, admin usage and publication jobs. A full 20-item saved page raises it to 45 reads/user. Assuming 1 KiB summaries and three 16 KiB details, egress is roughly 80 KiB/user/day, about 2.3 GiB/month for 1,000 daily users, before overhead. Larger translations, media and more pages increase transfer.

Current free quota: 50,000 reads/day, 20,000 writes/day, 20,000 deletes/day, 1 GiB stored and 10 GiB/month outbound transfer, shared across the project. Daily reset is around midnight Pacific. See [official quotas](https://firebase.google.com/docs/firestore/quotas) and [billing rules](https://firebase.google.com/docs/firestore/pricing). Dev counters estimate server requests/document operations/cache hits; they cannot measure all billable index/rule reads. Production console calls are stripped.

Rules bound pages and fields but cannot impose daily per-user quotas. App Check is considered but **not enabled/enforced**. Register and test Play Integrity/App Attest with real signed builds before enforcement. Google authentication alone cannot prevent repeated authenticated requests exhausting quota. Monitor Firebase Usage before broad release.

## Live setup and verification

Both native Firebase apps were registered for `lk.osmex.infolanka`. Google was enabled using the approved public support email. The local debug SHA was registered and native configs refreshed. Spark was retained. Existing staff email/password authentication remains enabled.

The original live rules matched the checked-in baseline and were backed up locally. Updated rules/indexes were deployed to `taprofind-web`; an API check confirmed deployed rules match the tested file. All six new composite indexes were verified READY; they cover browse, category, category+subfilter, kind, search, search+kind. The original three staff indexes remain. Field exemptions avoid indexing large reference/detail fields. Saved timestamp/document-ID descending ordering uses standard indexing.

The live bootstrap contains **9 categories and 3 verified emergency numbers**. The real creating-new-id guide now has one English public projection; its legacy draft locale flag was repaired after confirming exact equality with published snapshot version 11. The other draft guide and untranslated locales remain private. Dashboard Publish now projects content and updates the signal. The operator publisher remains available for recovery.

Verification: TypeScript/ESLint pass; 43 frontend tests across eleven suites pass; ten builder tests, seven publication-adapter tests, and fourteen Firestore emulator tests pass. Coverage includes native/browser credential handling, browser initialization and app identity, publisher/client contract compatibility, offline/denied/corrupt cache handling, logout isolation, bounded cursors and owner/staff security rules. Android native prebuild and production Metro export pass. The citizen website is deployed separately at https://taprofind-citizen.web.app; full deployment steps are in DEPLOYMENT.md.

The standalone Android preview APK was successfully built by EAS (`99262825-39b9-4b47-b990-796b6ce3f4ea`); download and installation instructions are in DEPLOYMENT.md. Expo Doctor passes all 20 checks. Kotlin 2.4.0 is pinned to match Firebase Auth's metadata, and Expo/Router/React types/TypeScript were aligned to the SDK's recommended versions. An installed Android/iOS login is **not yet verified**: no configured Android SDK/device is available on this machine; iOS requires macOS. EAS signing is configured and its fingerprints registered in Firebase; real-device login/acceptance testing and any separate Play signing registration remain release steps. Dependency audit remediation upgrades Zod and pins patched grpc; frontend audit reports zero high/critical and 20 moderate advisories. Forced audit fixes can break Expo/native compatibility and were not applied. Browser content uses the same UID-scoped TTL cache plus SDK memory caching; native Firestore disk persistence is unchanged.

## Local constants and remaining scope

- Intentionally local: UI labels/translations, theme/layout/icon mappings, navigation, supported-language/type enums, TTL/debounce/page constants, URL safety policy, and test-only fixtures. Business records have no local fake fallback.
- Deleted runtime category/service/emergency/life-event/search mocks, mock services and the no-op utility. Grep found no runtime mock imports or Firestore imports in screens; remaining timeouts implement real debouncing.
- Notifications, voice search and office directory have no compatible live service/data. Their destinations explicitly show empty/unavailable states; no fabricated records or microphone permission were added.
- The client supports form/gazette catalog entries, but the current admin schema/exporter publishes guides only. Standalone form/gazette publication and notification delivery need real sources and an agreed model.
- External URLs retain the official-domain HTTPS allowlist. Add reviewed non-government/app-store domains when real content needs them.
- Saved snapshots can outlive publication and retain their source version. Opening withdrawn content returns unavailable. Online foreground clients invalidate public caches on each publication signal. Offline content remains available until a connection supplies the new signal.
- Legacy samples remain private. Add real reviewed guides through the live admin system, and use Publish to update citizens; saving a draft keeps it private. See the database operations guide for recovery.
