# Design Decisions

Why BrightPath is built the way it is. Each decision lists the options we looked at, why we chose one, and what we gave up.

> Review this draft as a team. Every member should be able to explain these answers during the defense, so change any line that does not match what you actually decided.

| # | Decision | Options considered | Why we chose it | Trade-off |
|---|---|---|---|---|
| 1 | **Backend: Supabase** | Firebase, Supabase, a custom REST API | Real SQL database, so bookings, tutors and messages are related tables. Security rules are written in SQL and saved in the repo (`supabase/schema.sql`), so they can be reviewed and reproduced. Free tier is enough. | Learning SQL and Row Level Security; the free project can pause when unused. |
| 2 | **Security in the database (Row Level Security)** | Only checking in the app | The app can be bypassed, the database cannot. Each user only reads and changes what the rules allow. | Rules must be tested carefully; mistakes show up as empty results. |
| 3 | **Server sets price and names on a booking** | Trust the values sent by the app | Prevents a modified client from booking at a fake price or marking sessions paid. | A little more SQL (triggers). |
| 4 | **Unique index to stop double bookings** | Check availability only in the app | Two students tapping the same slot at the same time cannot both succeed. | Error handling needed in the app for the second student. |
| 5 | **Shared state: React Context API** | Redux Toolkit, Zustand | The app's shared data (current user, tutors, bookings, messages) is small. Context is built into React and adds no dependency. | Re-renders can spread widely if one value changes; we limit this with memoization. |
| 6 | **Navigation: React Navigation (stack + bottom tabs)** | Expo Router | The app was built with it and has three different flows (student tabs, tutor dashboard, admin dashboard). Switching routers late would risk bugs for no gain in the features graded. | Routes are configured in code instead of by file names. |
| 7 | **Service layer (`src/services`)** | Calling Supabase inside screens | Screens only show data and handle taps; all database calls live in one place, return one result shape (`ok`, `data`, `error`) and are easy to test and replace. | More files. |
| 8 | **Roles stored in `profiles.role`** | Separate apps or tables per role | One login screen for everyone; the app sends each person to the right dashboard. A new account can only be a student or tutor, admins are created by hand. | A role check is needed on each protected screen. |
| 9 | **Tutors need admin approval** | Instant tutor listing | Keeps unverified tutors away from students. | Tutors wait before they can be booked. |
| 10 | **Email confirmation turned off** | Require confirming the email | Makes demo accounts and grading simple for a school project. | A real release should turn it back on. |
| 11 | **Publishable key in the app, secret key never** | Putting any key in code | The publishable key is designed to be public when Row Level Security is on. Keys are read from environment variables (`.env`, not committed). | Environment variables must also be set in EAS for the build. |
| 12 | **Session stored with expo-sqlite** | AsyncStorage | The recommended storage in the Expo and Supabase guides; keeps the user logged in after restarting the app. | Needs a native rebuild when first added. |
| 13 | **Packaged build with EAS (APK, `preview` profile)** | Only running in Expo Go | The rubric needs an installed build, and an APK can be installed directly on a phone. | Cloud builds can queue; environment variables must be set for the build. |
| 14 | **Payments tracked manually by the admin** | Payment gateway | Out of scope for a class project; the flow (unpaid, paid, paid out) is still shown end to end. | No real money moves. |

## Decisions still to make

- Device feature: [TODO: image picker for tutor ID upload, or notifications. Write the final choice here.]
- Performance: [TODO: which optimization was applied and what the before and after result was.]