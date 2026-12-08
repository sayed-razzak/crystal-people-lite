# Crystal People (Lite)

- Keep the interface light, responsive and accessible. Use fictional data only.
- Use Supabase Auth and user-scoped queries in production. Enforce review ownership and audit integrity in PostgreSQL.
- Keep credentials server-side. Use only configured free Groq and Gemini plans. AI suggestions require human review.
- Keep the public sample read-only. Verify lint, types, tests and build before reporting completion.
- Do not commit environment files or the original assessment.

## Implementation order

1. Scaffold the app, establish branding and build shared responsive navigation.
2. Implement Supabase schema, authentication, seeding and both review workflows.
3. Add reporting, Google Sheets and the four AI features.
4. Verify the full flow and document deployment.
