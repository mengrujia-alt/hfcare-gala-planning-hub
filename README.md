# HF Care Gala Planning Hub

Recovered source for the existing HF Care Gala Planning Hub. The public repository contains application code only, not workspace records or private access links.

## Before connecting or deploying on Vercel

In the existing Vercel project, configure the following environment variables using the original deployment's Supabase URL and **publishable** key (not a service-role key). Set Production and any authorized Preview environment as appropriate.

- `HFCARE_SUPABASE_URL`
- `HFCARE_SUPABASE_PUBLISHABLE_KEY`

Do not commit real environment variable values, workspace edit/view tokens, or exported data. Preserve the existing Supabase project, row-level security policies, and database schema. Test a preview deployment before promoting to production; first test reading and avoid writes to the production workspace from preview testing.

Existing source was recovered from Vercel and JavaScript syntax checked. No live deployment has been changed or runtime integration tested through this repository.
