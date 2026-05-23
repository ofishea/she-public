# SHE Public — Account Transaction Portal

A single-page public dashboard for **Sangotedo Housing Estate** that displays Paystack transactions for one dedicated virtual account (`9770042934` by default). Visitors can browse that account’s payment history without signing in.

## How it works

This app is based on [she-web](../she-web) but scoped to a single DVA:

1. Finds the **dedicated virtual account** matching `PUBLIC_ACCOUNT_NUMBER`
2. Lists **successful transactions** (`GET /transaction?status=success`)
3. Assigns each transaction to the public account using:
   - `authorization.receiver_bank_account_number` (primary), or
   - Customer ID for `dedicated_nuban` / `bank_transfer` channels
4. Discards transactions for all other accounts

The Paystack **secret key** is used only in Next.js Route Handlers (`/api/transparency`), so it never ships to the browser.

Unlike she-web, this portal does **not** show Paystack balance, active account counts, or outgoing transfers.

## Setup

```bash
cd she-public
cp .env.example .env.local
# Edit .env.local and set PAYSTACK_SECRET_KEY
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `PAYSTACK_SECRET_KEY` | Yes | Paystack secret key (`sk_live_…` or `sk_test_…`) |
| `PUBLIC_ACCOUNT_NUMBER` | No | DVA account number to display (default `9770042934`) |
| `PAYSTACK_MAX_TRANSACTION_PAGES` | No | Max transaction API pages (default `20` × 100 rows) |
| `NEXT_PUBLIC_SITE_NAME` | No | Header title (default: Sangotedo Housing Estate) |

## Deploy

Works on Vercel, Netlify, or any Node host that supports Next.js:

1. Set the same environment variables in the host dashboard
2. `npm run build && npm start`

## Security note

This portal is meant for **transparency**, not for hiding data. Anyone with the URL can see transaction summaries for the configured account. Do not commit `.env.local` or share your secret key publicly.
