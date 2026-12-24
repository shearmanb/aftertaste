# Aftertaste

A personal coffee log: what you brewed, how you brewed it, and how it tasted. Built for a Fellow Aiden and an Ode Gen 2.

## What it does

- **Log a brew** in one tap from Home, using the best-rated setup for an open bag. Or use the one-screen form, filled in from your last brew.
- **Rate it** by tapping a score, strength, "brew again?" and what to change next time, which comes back when you next brew that bean. Flavor, tags and notes are under *More detail*. Anything you don't touch is saved as blank, not as a middle score.
- **Track bags** from buy list to finished, with a freshness schedule and an order-by date.
- **Look back** with statistics, side-by-side compare, and AI insights.
- **Back up** everything from the Control Panel. Restoring adds what's missing and never overwrites.

## How it runs

Next.js, Prisma and Postgres, hosted on Railway. Every push to `main` deploys: Railway builds the app, applies any new database migrations, then starts it.

| Setting | What it's for |
| --- | --- |
| `DATABASE_URL` | Postgres connection |
| `APP_PASSWORD` | The one password for signing in |
| `NEXTAUTH_SECRET` | Signs the login cookie |
| `ANTHROPIC_API_KEY` | Insights (optional) |

## Where things are

| Path | What's there |
| --- | --- |
| `app/` | One folder per screen, plus `app/api/` |
| `components/ui.tsx` | Shared headers, fields, chips, errors |
| `components/brew/BrewForm.tsx` | The form for new, repeat and edited brews |
| `components/gear/` | Grind, Aiden, water and filter screens |
| `lib/brews.ts` | Every brew save on the server |
| `lib/suggest.ts` | What gets offered first, from past brews and cups |
| `lib/dates.ts` | All date formatting. Times are Eastern; bag dates have no time zone |
| `lib/api.ts` | Every save from the browser. Throws when one fails |
| `lib/backup.ts` | Backup and restore |
| `lib/forecast.ts`, `lib/freshness.ts` | Bean schedule |

## Checks

```bash
npm run check   # types, lint and tests
```
