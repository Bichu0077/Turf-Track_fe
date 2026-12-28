# TurfTrack Frontend

Web app for booking sports turfs by the hour. Players find a turf, pick slots and pay online or at the turf. Turf owners manage their turfs and bookings, and a super admin oversees the platform and owner payouts.

The API is in a separate repository, [Turf_Track_be](https://github.com/Bichu0077/Turf_Track_be).

## Features

- **Players:** search by name, price or location, book consecutive slots, pay with Razorpay or cash, pay later, cancel with a refund up to 2 hours before, download receipts
- **Turf owners:** add and edit turfs with a map, block slots for maintenance or events, see bookings and analytics
- **Super admin:** platform overview, users, payments, CSV exports, owner payouts
- **Accounts:** sign-up, password reset and email changes confirmed by an emailed code

## Tech stack

React 18, TypeScript, Vite, React Router 7, Tailwind CSS with shadcn/ui, React Hook Form with Zod, Recharts, Playwright.

## Getting started

Needs Node.js 20 or newer, and the API running on port 3000.

```bash
npm ci
cp .env.example .env
npm run dev
```

The app opens on http://localhost:8080 and forwards `/api` to http://localhost:3000.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Build for production into `dist/` |
| `npm run lint` | Check with ESLint |
| `npm run typecheck` | Check types |
| `npm test` | Run all tests |
| `npm run test:unit` | Test the booking time, slot and analytics logic |
| `npm run test:integration` | Test the app in a browser |

## Structure

```text
src/
  components/   Shared and feature components (ui/ is shadcn/ui)
  hooks/        Sign-in state (useAuth) and booking API calls (useBooking)
  lib/          API client, booking times, slot selection, Razorpay, analytics
  pages/        One component per route; admin/ is for owners and the super admin
tests/
  support/      The mocked API, clock and Razorpay window used by the tests
  unit/         Logic without a browser page
  integration/  User journeys through the real app
```

## Design notes

- **Times are Indian time.** Turfs are in India, so `lib/bookingTime.ts` reads every booking time as UTC+5:30, whatever the visitor's device is set to.
- **The server decides.** Prices, slot conflicts, refunds and permissions are all checked by the API. What the app shows is a preview.
- **A booking is one unbroken run of slots.** `lib/slots.ts` keeps the selection that way.
- **Online bookings are created after payment.** The app sends Razorpay's signed response to the API, which checks it and creates the booking.

## Testing

Tests run the real app in Chromium with the API and Razorpay mocked and the clock fixed, so they need no backend, keys or network. A request with no mocked reply, or an uncaught error in the page, fails the test.

```bash
npx playwright install chromium   # once
npm test
```

CI runs lint, type checks, the build, a dependency audit and all tests on every pull request.

## Deployment

Hosted on Netlify. `netlify.toml` forwards `/api/*` to the API. If the API's address changes, update it there.
