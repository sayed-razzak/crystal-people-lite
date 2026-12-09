# Setup and deployment

## 1. Supabase

1. Create a dedicated [Supabase Free project](https://supabase.com/pricing) for fictional assessment data. Disable public user sign-ups in Authentication settings.
2. Apply the SQL files in [supabase/migrations](../supabase/migrations) in timestamp order using the SQL Editor, or link the project and use the CLI if you manage migrations through it.
3. Copy `.env.example` to `.env.local`. Set the project URL, publishable key and the setup-only `SUPABASE_SECRET_KEY` from Project Settings → API Keys. The seeder also accepts the legacy `SUPABASE_SERVICE_ROLE_KEY`. Set two distinct randomly generated demo passwords of at least 16 characters.
4. Run `npm ci` and `npm run seed`. A fresh seed creates Rajesh Malhotra, 20 employee accounts, seven departments and 135 fictional reviews. The employee demo button signs in as Aarav Sharma (CP-001). Other employee accounts receive random passwords.
5. Record the printed manager Auth user ID for Sheets. Verify the application with `npm run dev`. Keep the setup key in the administrator's private environment for future maintenance.
6. In Supabase Auth URL configuration, set the site URL to the final Vercel origin. Add `http://localhost:3000` if needed for local development. The current password flow has no OAuth callback or public sign-up.

To restore only the fictional review dataset, add `DEMO_RESET_CONFIRM=crystal-people-demo` to the administrator's local environment and run `npm run seed -- --reset`. This intentionally removes existing review changes and review audit entries for the seeded roster. Select the intended Supabase project before running the command, then remove the confirmation variable. Ordinary visits never reset data.

### Update an existing demo workspace

1. Verify that the linked project and `.env.local` point to the intended fictional workspace. Use its existing `DEMO_REVIEW_MONTH` for the historical feedback match.
2. For a CLI-managed project, run `npx supabase migration list --remote` and `npx supabase db push --remote --dry-run`. When the only pending migration is [demo personalization](../supabase/migrations/20261209154959_demo_personalization.sql), apply it with `npx supabase db push --remote`. If the project was set up through the SQL Editor, apply that migration once in the editor.
3. With the administrator key available only in the local environment, preview and apply the update.

   ```sh
   npm run seed -- --personalize
   npm run seed -- --personalize --apply
   ```

The preview verifies the original demo email addresses and assignments, and counts feedback eligible for refresh. The apply step updates the 21 profiles, inserts the seven departments as needed, and refreshes seed feedback that matches the original timestamp, original scores and one of the two known seed comments. UUIDs, staff codes, manager assignments, active flags, passwords and review relationships are preserved. Manager-created reviews and edited feedback are skipped. Existing department rows are retained for any other assignments.

Reopen both demo roles and compare the profiles, directory, timelines and CSV. The next Sheets export refreshes the named reporting rows for its selected month.

## 2. Free AI providers

1. Create a free project or obtain an API key in [Groq Console](https://console.groq.com/keys). Check that the project is on the Free plan. Set `GROQ_API_KEY` and `GROQ_FREE_PLAN=true`.
2. Create a key in a billing-disabled [Google AI Studio project](https://aistudio.google.com/api-keys). Set `GOOGLE_GENERATIVE_AI_API_KEY` and `GEMINI_FREE_PLAN=true` for fallback. Leave paid billing and credit reload disabled.
3. Set `AI_ENABLED=true` and `AI_FICTIONAL_DATA_ONLY=true`. The default allowlisted model IDs are available in `.env.example`. Check your project’s quotas before testing. Provider availability can vary by project and region.
4. Run the fictional evaluation cases in the [AI design guide](AI_DESIGN.md) and record the observed provider, output, and latency for each case.

## 3. Google Sheets

1. In Google Cloud, create a project and enable the [Google Sheets API](https://developers.google.com/workspace/sheets/api/quickstart/js). Create a dedicated service account without broad Cloud IAM roles.
2. Generate a JSON service account key if your organization permits it. Copy its `client_email` and `private_key` into the server-only variables. For `.env.local`, enclose the key in double quotes and retain the escaped newlines. The runtime also accepts a multiline PEM.
3. Create a dedicated spreadsheet, share it as **Editor** with the service account email, and copy the spreadsheet ID from its URL. Keep sharing private. Fill `GOOGLE_SHEETS_SPREADSHEET_ID` and `GOOGLE_SHEETS_MANAGER_ID` using the demo manager Auth user ID emitted during seeding.
4. In Analytics & Reports, select a month and send a snapshot. Check the Monthly Reviews, Department Summary and Review Progress tabs. Synchronize again after the cooldown and verify that rows are replaced. Use a separate test spreadsheet for live verification. The [Sheets API quota guide](https://developers.google.com/workspace/sheets/api/limits) documents the no-additional-cost API and per-minute limits.

## 4. GitHub and Vercel

The existing public repository is connected to Vercel. Once authorised to release, apply the database update and push the reviewed commit to `main`, then verify the production deployment and both demo accounts. Keep credentials in local ignored environment files or Vercel’s Environment Variables settings. The `vercel.json` uses Mumbai to run application requests close to the existing Supabase project. Choose the database’s region for a new installation. [Vercel Function regions](https://vercel.com/docs/functions/configuring-functions/region)

1. Create an empty GitHub repository. Review the files listed by `git status`, commit the source, and push to that remote. Keep `.env.local`, service keys and assessment materials out of GitHub.
2. Import the repo into Vercel as a Next.js project using Node.js 24. Vercel Hobby is for personal, non-commercial use. Confirm that a personal hiring-assessment prototype qualifies before choosing Hobby. Keep the project on an eligible free plan. [Vercel Hobby terms](https://vercel.com/docs/plans/hobby)
3. Add the Supabase publishable key and project URL plus the server-only demo passwords. Add `NEXT_PUBLIC_APP_URL` with the production origin. Then add the optional AI and Sheets settings. Keep the Supabase setup key out of Vercel.
4. Deploy again after changing build-time public variables. Verify both demo sign-ins, a newly submitted and edited review, duplicate protection, access isolation, CSV, browser resizing and the actual AI and Sheets calls. Use fictional values only.
5. Open the deployment while signed out. With the Supabase settings configured, the root opens the login screen. With them absent, it opens the read-only sample.

CI runs lint, type checking, Vitest, the production build and Playwright. Browser tests use local fixtures. Applying hosted migrations, enabling provider keys and synchronizing a dedicated spreadsheet are separate deployment verification steps.
