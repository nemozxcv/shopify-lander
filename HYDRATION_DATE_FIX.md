# Hydration date-format fix

## Symptom
The dashboard showed a React hydration error in `src/components/PagesHubClient.tsx` at the saved-page `Updated` timestamp. The server and browser were using different default locales, producing different text for the same ISO timestamp.

## Fix
`formatIsoDate()` now uses an explicit `en-IN` locale and `Asia/Kolkata` time zone. This makes the formatted timestamp deterministic across server-side rendering and browser hydration. No hydration-warning suppression or client-only rendering workaround was added.

## Apply
Extract the complete ZIP into the existing project directory and choose **Replace files in destination**. Keep local `.env.local`, `.data`, `.git`, `node_modules` and `.next` untouched.

## Verify
Restart the dev server and refresh `http://localhost:3000`. The saved-page timestamps should render consistently and the hydration overlay should disappear for this mismatch.
