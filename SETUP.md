# BrightPath setup checklist

1. Copy your existing `assets/` images into `assets/` (see assets/README.txt).
2. `npm install`
3. Supabase project: Authentication > Sign In / Providers > Email > turn OFF "Confirm email".
4. SQL Editor: run `supabase/schema.sql`.
5. Authentication > Users: create these with Auto Confirm User ticked:
   <student@test.com> / 123456, <trixie@test.com> / tutor123, <admin@brightpath.com> / admin123
6. SQL Editor: run `supabase/seed.sql`.
7. Copy `.env.example` to `.env` and fill in your project URL and publishable key.
8. `npx expo start` (Expo Go) or `eas build -p android --profile preview`.

For the EAS build, add the two EXPO_PUBLIC_SUPABASE_* variables to the Preview environment on expo.dev.
