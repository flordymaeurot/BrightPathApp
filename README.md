# BrightPath

**BrightPath** is a mobile app that connects students with tutors. Students browse tutors by subject, check each tutor's real available times, and book one-on-one sessions. Tutors manage their schedule and requests from their own dashboard, and an administrator approves tutors and tracks payments.

**Who it is for:** students (and their parents) who need a tutor, tutors who want to be booked, and the administrator who runs the platform.
**Problem it solves:** finding a tutor, agreeing on a time and paying are usually done through scattered chats. BrightPath puts search, booking, messaging and payment tracking in one place.

> Course project: IT 313 – Mobile Programming, University of Science and Technology of Southern Philippines (CDO Campus).

| Android build (APK) |  <https://expo.dev/accounts/flordymae15s-team/projects/BrightPathApp/builds/15dd9f30-29e4-46d8-a9c4-08b0ad34d6cf> |
| Repository | <https://github.com/flordymaeurot/BrightPathApp> |

## Screenshots

[TODO: add 3 to 4 screenshots, for example Home, Booking calendar, Tutor dashboard, Admin dashboard. Save them in `docs/screenshots/` and link them here:]

![Home](docs/screenshots/home.png)

## Features

*Student

- Sign up with a full form and validation (real date of birth, email, phone, strong password)
- Browse and search tutors, filter by subject, open a tutor profile
- Booking calendar that only offers the times the tutor opened; taken times are marked
- Request, view and cancel bookings (paid sessions cannot be cancelled by the student)
- Message a tutor in the in-app chat
- View and edit own profile, log out, delete own account

*Tutor

- Apply as a tutor (an administrator must approve the application)
- Dashboard: pending requests (confirm or decline), upcoming sessions, earnings, sessions-by-day chart
- Set availability per date and repeat it for every same weekday in the month
- Chat with students, see payout status

*Administrator

- Overview of students, tutors, bookings and revenue
- Approve, reject or remove tutors; remove students
- Mark sessions as paid and mark tutor payouts as done

## Tech Stack

| Area | Technology |

| Framework | React Native 0.88 with Expo SDK 58 |
| Language | JavaScript
| Navigation | React Navigation 7 (native stack + bottom tabs) |
| Shared state | React Context API |
| Backend | Supabase (PostgreSQL, Auth, Row Level Security) |
| Session storage on device | AsyncStorage (Supabase login session) |
| Build | EAS Build (Android APK) |

## Getting Started

### Prerequisites

- Node.js (LTS) and Git
- The Expo Go app on your phone, or an Android emulator
- A free Supabase account (<https://supabase.com>)

### 1. Clone and install

bash
git clone <https://github.com/flordymaeurot/BrightPathApp.git>
cd BrightPathApp
npm install

### 2. Set up the backend (Supabase)

1. Create a new Supabase project.
2. In **Authentication > Sign In / Providers > Email**, turn **off** "Confirm email".
3. Open **SQL Editor**, paste the contents of [`supabase/schema.sql`](supabase/schema.sql) and run it. This creates the tables, security rules and functions.
4. In **Authentication > Users**, create these three users with **Auto Confirm User** ticked:
   - `student@test.com` / `123456`
   - `trixie@test.com` / `tutor123`
   - `admin@brightpath.com` / `admin123`
5. In **SQL Editor**, run [`supabase/seed.sql`](supabase/seed.sql). It assigns the admin and tutor roles and adds the demo tutors.

### 3. Add your keys

Copy `.env.example` to `.env` and fill in the values from **Project Settings > API Keys**:

EXPO_PUBLIC_SUPABASE_URL=<https://your-project-ref.supabase.co>
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
Use only the **publishable** key. Never put the secret key in the app. `.env` is git-ignored.

### 4. Run the app

npx expo start
Scan the QR code with Expo Go, or press `a` for an Android emulator.

### 5. Build the Android APK

npm install -g eas-cli
eas login
eas build -p android --profile preview

Add the two `EXPO_PUBLIC_SUPABASE_*` variables to the **Preview** environment on expo.dev first, otherwise the installed app cannot reach the backend.

## Demo Accounts

| Role | Email | Password |
| Student | <student@test.com> | 123456 |
| Tutor | <trixie@test.com> | tutor123 |
| Admin | <admin@brightpath.com> | admin123 |

These are demo accounts for grading only.

## Functionality Log

Time each feature appears in the demo video and who presents it. [TODO: fill in after recording.]

| Functionality | Shown at (mm:ss) | Presented by |
| Student sign up with validation messages | 00:20 | UROT, F. |
| Login and role-based dashboards | 01:15 | UROT, F. |
| Search tutors and filter by subject | 02:10 |UROT, F.|
| Tutor profile | 02:50 | UROT, A.|
| Book a session from the calendar | 03:10 | UROT, A |
| Tutor confirms or declines a request |04:15| NATINGGA, J.|
| Tutor sets availability |05:00| NATINGGA, J.|
| Chat between student and tutor | 06:20 | NATINGGA, J.|
| Edit profile and delete account |07:00| SARASARA, C.
| Tutor registration and admin approval | 05:40 - 08:00 | SARASARA, C.|
| Admin: payments and payouts | 08:30 | SARASARA, C.|
| Data saved in Supabase (close and reopen the app) | 09:10 | MORALES, T. |
| Loading, empty and error states (airplane mode) |09:45 | MORALES, T. |
| Device feature with permission allowed and denied |10:15 |MORALES, T.|
| Tests and type check running |10:40|PAGTALUNAN, J. |
| Performance optimization, before and after | 11:00 |PAGTALUNAN, J.|
| EAS build page, GitHub commits and contributors | 11:20 |PAGTALUNAN, J. |

## Project Structure

BrightPathApp/
├── App.js                 # screens and navigation (data comes from src/context)
├── index.js               # entry point
├── app.json               # name, icon, splash, plugins
├── eas.json               # EAS build profiles
├── .env.example           # template for the Supabase keys
├── assets/                # icon, splash and adaptive icon images
├── supabase/
│   ├── schema.sql         # tables, Row Level Security, triggers, functions
│   └── seed.sql           # demo roles and tutors
├── src/
│   ├── lib/supabase.js    # Supabase client
│   ├── services/          # all database calls (auth, tutors, bookings, messages)
│   └── context/           # AppContext: logged-in user and shared data
└── docs/                  # contribution report
[TODO: update this tree to match the final folders after the code split.]

## Database and Security

Tables: `profiles`, `student_details` (private info), `tutors`, `bookings`, `messages`.

- **Row Level Security** is on for every table. A student sees only their own bookings, messages and private details; a tutor sees only bookings and chats addressed to them; the admin sees everything.
- Roles cannot be changed from the app. A new account can only become a student or a tutor, and the admin is created manually.
- The **server decides the price and names** of a booking, so the app cannot fake them. Only the admin can change payment fields.
- A unique index makes **double-booking** the same tutor slot impossible.
- The app uses only the publishable key. No secret key is in the repository.

## Testing

bash
npm test
npx tsc --noEmit

## Known Limitations and Next Features

- Payment is tracked manually: the admin marks sessions as paid. There is no payment gateway yet.
- Students cannot change their email address in the app.
- Chat and bookings refresh every 10 seconds (polling). Supabase Realtime is a next feature.
- Tutor ID upload: [TODO: update when the image-picker feature is merged]

See [`docs/CONTRIBUTIONS.md`](docs/CONTRIBUTIONS.md) for the full report and [`DECISIONS.md`](DECISIONS.md) for why we built it this way.

## License

See the [LICENSE](LICENSE) file.

## Contact

[TODO: team email or GitHub profile]
