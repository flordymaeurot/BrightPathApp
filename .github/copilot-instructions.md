# BrightPath coding instructions

## Architecture

- This is an Expo SDK 58 / React Native 0.88 JavaScript app (check `package.json` before touching Expo APIs); the entry point is `index.js -> App.js`.
- Navigation is React Navigation 7, not Expo Router: `App.js` owns the native stack and student bottom tabs, plus all role-specific screens.
- `AppProvider` in `src/context/AppContext.js` is the shared application state and command layer. Screens should consume `useApp()` rather than introducing local copies of server data.
- `src/services/*.js` are thin Supabase adapters. Keep database calls out of screens/context internals except for `supabase` setup in `src/lib/supabase.js`.
- Data flows as: Supabase/Auth -> services -> `AppProvider.loadAll/act` -> `useApp()` -> `App.js` screens.

## Supabase and security

- Configure only `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from `.env.example`; never add a service-role/secret key to the app or EAS client environment.
- Treat `supabase/schema.sql` as the source of truth for tables, RLS, RPC functions, roles, validation, and the trigger that creates profiles/student/tutor rows.
- Use RPC functions for privileged or security-sensitive operations (booking, status changes, payments, payouts, removals, account deletion); do not bypass them with direct client writes.
- Do not add client-side logic that can safely decide server-owned values such as booking `price`, `student_name`, `tutor_name`, payment fields, or roles.
- Preserve the snake_case database contract; map rows in service `to*` functions to camelCase app objects, as `bookings.js`, `tutors.js`, `auth.js`, and `messages.js` already do.
- When changing Supabase schema/RLS, update the matching service, context behavior, and `schema.sql`/`seed.sql` together.

## State and mutation conventions

- `AppProvider.act()` is the normal mutation wrapper: it maps errors to `friendlyError()`, optionally alerts, and refreshes shared data.
- Polling is intentional: context refreshes every 10 seconds and on foreground (`POLL_MS = 10000`). Do not replace it with Realtime unless the whole flow is changed.
- Messages and availability use optimistic UI updates; clear or reset `lastJson.current` when doing so so the next refresh is not deduplicated incorrectly.
- Thread IDs are `"<studentId>:<tutorId>"`; see `src/services/messages.js` and `ChatRoomScreen` in `App.js`.
- Roles are `student`, `tutor`, or `admin`. Route with `routeForRole()` and keep navigation destinations aligned with `App.js`.

## UI and data patterns

- `App.js` is intentionally monolithic: reusable pieces, helpers, screens, navigation, and styles all live in this file. Make screen changes there unless the structure is deliberately split.
- Follow existing React Native patterns: `SafeAreaProvider/useSafeAreaInsets`, `FormScreen`, `DashHeader`, `Field`, `ChipGroup`, and `StatusBadge`.
- Validate on the app side for fast feedback, but rely on Supabase/RLS/RPC as the final authority.
- Use the existing peso/date/time helpers and constants in `App.js`; availability keys are `YYYY-MM-DD` and times use labels such as `9:00 AM`.
- Declined and cancelled bookings free unique slot restrictions; preserve this status behavior when changing booking logic.

## Setup and validation

- Install Expo-compatible native packages with `npx expo install <package>`, not plain package add commands.
- Setup backend first: run `supabase/schema.sql`, create the three demo Auth users, then run `supabase/seed.sql`.
- Use `npx expo start` for development, `npm run typecheck` or `npx tsc --noEmit` for JS/TS checking, and `npm test` for Jest (currently no test files/config discovered).
- Run `npx expo lint` and `npx tsc --noEmit` before completion when dependencies/config permit.
- Android preview builds use `eas build -p android --profile preview`; add the two public Supabase variables to the EAS Preview environment.
- Most JavaScript files include `// @ts-nocheck`; do not infer that JavaScript structure or generated database shapes are strongly typed.
