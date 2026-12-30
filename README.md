# Aftertaste

A personal coffee log: what you brewed, how you brewed it, and how it tasted. Built for a Fellow Aiden and an Ode Gen 2.

## What it does

- **Log a brew** by tapping a bag on Home. Each bag loads its own last grind, dose and Aiden recipe; nudge what changed and log.
- **Rate from Home** with a score, strength and "brew again?", or open the full form.
- **Rate it** with a score, strength and "brew again?". Flavor, tags and notes are under *More detail*. Anything you don't touch is saved as blank, not as a middle score.
- **Add a bag** from Home, Beans or New Brew: pick the producer, then the bean, then enter the bag.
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
| `lib/brews.ts` | Every brew save on the server, and each bag's remembered setup |
| `lib/grind.ts` | How the grind buttons step through the Ode's clicks |
| `lib/dates.ts` | All date formatting. Times are Eastern; bag dates have no time zone |
| `lib/api.ts` | Every save from the browser. Throws when one fails |
| `lib/backup.ts` | Backup and restore |
| `lib/forecast.ts`, `lib/freshness.ts` | Bean schedule |

## Checks

```bash
npm run check   # types, lint and tests
```
