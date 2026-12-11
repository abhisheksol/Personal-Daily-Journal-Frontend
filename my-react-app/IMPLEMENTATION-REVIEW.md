# Writing companion and journal design review

Implemented locally on December 11, 2026. Frontend baseline: `28b7bdf`, matching `origin/main` when inspected. No Django or FastAPI code was modified The initial implementation was committed separately; the ID-based editing follow-up is described below.

## AI architecture

- `src/api/aiWritingApi.js`: isolated fetch client; credentials omitted, no referrer, no Django/Firebase authorization headers, no provider keys. Configured through `VITE_AI_GRAMMAR_API_URL` and `VITE_AI_GRAMMAR_TIMEOUT_MS` (60,000 ms default). AbortController, timeout cleanup, structured response validation, readable error handling, and no automatic retries.
- `src/hooks/useJournalImprovement.js`: explicit consent and requests, submitted snapshots, request sequencing, cancellation on date change/unmount, suggestions outside the saved form, independent accept/reject, safe bulk acceptance, and per-section undo. Retry retains the original request scope.
- `AIWritingSuggestion.jsx`: Floating UI positions desktop popovers above/below and inside the viewport. Mobile uses a compact bottom sheet; long content scrolls while actions remain visible. `WritingDiff` uses the diff library's word-and-whitespace comparison and React text nodes, never untrusted HTML.
- `AIWritingLoader.jsx`: local pen and ink animation, delayed reassurance, and cancellation. Editing stays enabled. No fabricated progress.

The deployed OpenAPI schema was inspected directly at https://ai-grammar-service.vercel.app/openapi.json. All five text properties are required, allow empty strings, and have a 5,000-character limit. A paragraph request leaves other text fields empty. A whole-journal request sends the five supported fields once. Date and mood are included as required metadata but never replaced from AI output. Unsupported fields are not transmitted or changed.

The first request explains external processing through the Journal AI service, OpenRouter, and its model provider. Cancel leaves AI unused. Consent lasts only for the mounted editor. No raw journal text or suggestions are logged by the new code.

Suggestions never automatically update or save the form. Replace changes only the selected paragraph; bulk acceptance skips any paragraph changed since submission. Stale suggestions display a regeneration action. Undo is available while the paragraph still matches its accepted replacement, so undo cannot erase subsequent typing. Saving to Django remains a separate action. New typing during a delayed save also survives the save response.

## Writing and reading

Real textareas retain keyboard editing, selection, copy/paste, and native input behavior. Local typing state drives a small pen and a decorative ink line. Focus highlights, actual word counts, blur acknowledgments, and a brief replacement highlight use the existing theme tokens. Motion is disabled for reduced-motion preferences.

Reading uses regular-weight readable body text, restrained serif headings, numbered sections, paper texture, responsive spacing, and a brief entrance without typewriter playback. Existing dashboard animations and My Journey components were not replaced.

## Authentication

`AuthStory.jsx` is an original lightweight SVG scene: journal cover opening, ink strokes, a growing plant, steps and a star, with a slow 14-second cycle. Login and registration share it. Mobile uses a compact scene above the form. Form entrances are short, and the form stays stationary during the illustration loop. Focus styling, light/dark autofill colors, existing labels/autocomplete, password visibility, validation, and loading feedback are retained or improved. Authentication still uses the existing JWT flow, with no artificial successful-login delay.

## Identifier investigation and required backend work

The actual Django serializer lists only date, five reflections, and mood; it omits the model's implicit integer `id`. The detail URL requires `<int:pk>`. This is the cause of the frontend's former `/entries/undefined` links.

Sources inspected:
- https://github.com/abhisheksol/Personal-Daily-Journal/blob/main/journal/serializer.py
- https://github.com/abhisheksol/Personal-Daily-Journal/blob/main/journal/models.py
- https://github.com/abhisheksol/Personal-Daily-Journal/blob/main/journal/urls.py
- https://github.com/abhisheksol/Personal-Daily-Journal/blob/main/journal/views.py
- https://github.com/abhisheksol/Personal-Daily-Journal/blob/main/journal/utils/paginated.py

Cards and calendar now use the real ID when available, or a read-only `/app/entries/date/YYYY-MM-DD` link when it is missing. Date fallback resolves through the paginated journal list. Known-ID detail routes now call GET /journal/daily-entries/{id}/ directly, independent of history loading. Ambiguous duplicate dates do not select an arbitrary entry. Entries without any known ID disable edit/delete and updates, and the API layer refuses invalid IDs. When the ID is known from the URL, the frontend preserves it even if GET/PATCH responses omit it. Dates are never passed to a primary-key endpoint. Once Django exposes a read-only `id` in list/create/detail/update responses, normal ID routes and existing edit/delete calls can work. The model does not currently enforce unique dates per user; date fallback cannot resolve duplicate dates.

The live AI CORS preflight was checked with Origin `http://127.0.0.1:5174`, POST, and Content-Type on December 11. It returned HTTP 405 with no Access-Control-Allow-Origin. FastAPI must allow the deployed frontend origin and development origins, OPTIONS preflight, POST, Content-Type, and Accept. No public proxy or browser-security workaround was introduced. Live AI success cannot be verified from the browser until this is fixed.

## Verification

- `npm run build`: passed.
- `npm run lint`: passed (repository's configured lint rules).
- `npm test`: six tests passed, including existing notification and task-time regression tests plus AI payload, timeout, cancellation, malformed JSON, invalid/empty results, response metadata exclusion, and network failure tests.
- Browser: 27-test full Chrome run passed; three additional authentication/password/error/transition, delayed-save, and native keyboard/short-viewport tests passed (30 distinct browser scenarios across full and targeted runs). Targeted regressions were rerun after refinements.
- Widths: 320, 360, 390, 430, 768, 1024, 1440, and 1920 pixels. Login, registration, editor, and reading page passed document overflow assertions at each width.
- Browser AI coverage: blank action disabled; paragraph privacy; single bulk request; unchanged output; slow response; 429/422/500/503; invalid data; stale response and regeneration; cancellation; navigation away; replace/reject/undo; bulk skipping stale content; no automatic Django writes; mobile long suggestions with reachable actions; dark theme and reduced motion.
- Browser auth coverage: password visibility, mismatch validation, visible login failure, successful navigation, both form layouts, dark mode.
- Native keyboard undo/redo passed; the 360 x 420 short-viewport consent dialog keeps actions visible while its disclosure scrolls.
- Browser route coverage: missing-ID fallback opening/refresh/back; real-ID edit; edits during delayed saving.

Tests use synthetic entries and mocked service responses. No real account credentials or personal journal text were sent to AI. Chrome headless viewport tests do not replace physical iOS/Android keyboard, real IME, password-manager autofill, screen-reader, or Safari/Firefox verification. Provider latency/quality and live Django mutations remain unverified. npm install reported six dependency advisories and existing Firebase packages requiring Node >=24.12 while the host is Node 22.17; build and tests still passed. No unrelated dependency upgrades were applied.

Run `npm run test:browser` from my-react-app; the configuration starts Vite on 127.0.0.1:5174 if needed and uses installed Chrome.

## Screenshots

Actual rendered implementation, with synthetic data, under `../design-review/writing-assistant/`:

- [Desktop login](../design-review/writing-assistant/login-1440.png)
- [Mobile login](../design-review/writing-assistant/login-390.png)
- [Mobile registration](../design-review/writing-assistant/register-390.png)
- [Dark authentication scene](../design-review/writing-assistant/login-dark-desktop.png)
- [Desktop suggestion](../design-review/writing-assistant/suggestion-desktop.png)
- [Dark mobile long suggestion](../design-review/writing-assistant/suggestion-dark-mobile.png)
- [Desktop writing](../design-review/writing-assistant/writing-1440.png)
- [Mobile writing](../design-review/writing-assistant/writing-390.png)
- [Desktop reading](../design-review/writing-assistant/reading-1440.png)
- [Mobile reading](../design-review/writing-assistant/reading-390.png)

Additional width captures use the same screen-name/width naming scheme. Some full-page captures include sticky navigation at the captured scroll position.

## Files created

- `src/api/aiWritingApi.js`
- `src/hooks/useJournalImprovement.js`
- `src/components/journal/AIWritingLoader.jsx`
- `src/components/journal/AIWritingSuggestion.jsx` (includes WritingDiff)
- `src/components/journal/writing.css`
- `src/components/auth/AuthStory.jsx`
- `src/components/auth/auth-story.css`
- `playwright.config.js`
- `tests/browser/writing.spec.js`
- `tests/aiWritingApi.test.mjs`
- `IMPLEMENTATION-REVIEW.md`
- Screenshots in `../design-review/writing-assistant/`

## Files modified

- `.env.example`, `.gitignore`, `package.json`, `package-lock.json`
- `src/App.jsx`
- `src/api/journalApi.js`
- `src/context/JournalContext.jsx`
- `src/utils/journalUtils.js`
- `src/components/journal/ReflectionField.jsx`
- `src/components/journal/JournalCard.jsx`
- `src/components/journal/JournalCalendar.jsx`
- `src/pages/TodayJournal.jsx`
- `src/pages/EntryDetail.jsx`
- `src/pages/AuthPage.jsx`

## Follow-up: ID-based fetching and editing

- `/app/entries/:id` calls `GET /journal/daily-entries/{id}/` with cancellation, loading/error handling, and retry. A visible Edit entry button appears above the reflection; Edit reflection remains below it.
- `/app/entries/:id/edit` fetches the selected entry directly, preloads the existing editor, and supports refreshing the edit URL. Failed fetches never fall through to a blank create form.
- Save changes sends `PATCH /journal/daily-entries/{id}/`. The requested ID is retained across GET/PATCH responses that omit it, so repeated updates remain updates. Date and all existing fields are preserved.
- DELETE uses the same known ID and refreshes history afterward. Updating an entry absent from history refreshes the list instead of creating a duplicate cached row.
- New files: `src/hooks/useJournalEntry.js`, `src/pages/EditJournal.jsx`. Updated router, journal API/context, detail/editor pages, and browser regression tests.
- Backend dependency remains limited to discovering IDs from list/create responses: the frontend cannot construct an ID-based link when no ID has ever been provided. Date fallback remains read-only in that case. No backend files were changed.

Follow-up validation: production build, lint, six unit tests, all eight reading/writing viewport checks, missing-ID fallback, delayed-save protection, direct GET/edit-refresh/repeated-PATCH/DELETE with ID-less responses, and fetch-error retry checks passed. Browser API calls use synthetic mocked responses.
