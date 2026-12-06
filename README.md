# jora-web

The Jora frontend: React 19 + Vite + React Router. It follows the approved design
(`jora-design/app.html`), and it uses the same CSS class names.

## Status

All screens are built and tested against the mock API (`npm run mock`) and, on 6 Dec 2026, against
the real Spring Boot app on a local Postgres. What is left before Jora goes live is in [Before launch](#before-launch).

## Run it

```bash
npm install
npm run dev        # http://localhost:5173, calls to /api go to Spring Boot on :8080
```

No backend running? Start the fake API in a second terminal instead of Spring Boot:

```bash
npm run mock       # fake API on :8080 with sample jobs and a sample CV
```

Then log in with any email and any password of 8+ characters.

Build for production: `npm run build` (output in `dist/`). Set `VITE_API_URL` (see `.env.example`)
when the API lives on another address.

## Folders

```
src/
  main.jsx            starts React, the router and login state
  App.jsx             every screen and its address
  api/                the ONLY place that calls the backend
    client.js         apiRequest(): adds the token, turns ProblemDetail errors into ApiError
    auth.js jobs.js recommendations.js resume.js searchProfile.js
  auth/               AuthContext (who is logged in) + RequireLogin
  tailor/             TailorQueue: saving a job tailors the CV for it in the background
  components/         small pieces used by several screens (Icon, Hanger, TokenInput, SwipeDeck, ResumeEditor…)
  pages/              one file per screen
    landing/          the approved landing page (markup, CSS, demo deck), shown at "/"
  pdf/                ResumePdf (the CV drawn with @react-pdf/renderer) + downloadResumePdf();
                      the PDF library is loaded only when someone presses Download PDF
  utils/              plain helpers: labels for enums, dates, crawl times, CV diff
  styles/             base.css (tokens + shared parts) and app.css (screens), copied from the design
mock/server.js        fake API for working without Spring Boot
```

## The pattern every screen follows

Every file in `pages/` is written in the same five steps. Copy one when you add a screen.

```jsx
export default function JobsPage() {
  // 1. State: the data, plus ONE status for the request
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [errorMessage, setErrorMessage] = useState("");

  // 2. Load once when the screen opens
  useEffect(function () {
    loadItems();
  }, []);

  // 3. Handlers: async, try/catch, then set state
  async function loadItems() {
    setStatus("loading");
    try {
      const page = await getRecommendations(null, 20);
      setItems(page.items);
      setStatus("ready");
    } catch (error) {
      setErrorMessage(error.message);
      setStatus("error");
    }
  }

  // 4. Decide what to show with if/else, ABOVE the return
  if (status === "loading") {
    return <PageLoading title="Jobs" />;
  }
  if (status === "error") {
    return <PageError title="Jobs" message={errorMessage} onRetry={loadItems} />;
  }

  // 5. Render
  return <div className="page">…</div>;
}
```

House rules:

- Pages never call `fetch`. They call a function from `api/`, and `api/` calls `apiRequest`.
- No ternaries (`a ? b : c`). Decide with `if/else` above the return and keep the result in a variable.
  Inside JSX, `{condition && <Thing />}` is used only for "show this or nothing".
- Loops are plain `for (const x of list)`. `.map()` is used only to turn a list into JSX.
- Functions are `function name() {}`, also for event handlers (`onClick={function () { … }}`).
- Words for enum values live in `utils/labels.js` (`MIDDLE` → "Mid-level"), never in a page.
- Styling: reuse the class names from `styles/`. No inline styles, except the deck's drag position.

## The landing page

`/` shows the approved landing page to visitors. Logged-in users go to `/jobs`. It is the one page
that doesn't follow the pattern above: it is the design file as it was, inside a Shadow DOM so its
CSS and the app's CSS can't affect each other. To change its words or layout, edit
`src/pages/landing/landing.html` and `landing.css`. Log in, Sign up and Upload my resume go to `/login`.

## Backend endpoints

Every call in `src/api/` now exists in the Spring Boot app (the last four were added in Jora PR #8:
`GET resume/current`, `GET versions?type=TAILORED`, `POST .../final`, `PUT` a version).
`mock/server.js` answers the same calls with the same shapes.

CORS is only needed if the frontend and API end up on different domains: in development Vite forwards
`/api`, and in production nginx serves both from one domain. If that changes, add a
`CorsConfigurationSource` bean (`SecurityConfig` already calls `.cors(...)`).

Two smaller notes:

- Recommendations don't include a short job blurb, so swipe cards link to the full job instead.
- Saving a job tailors the CV for it from the browser, one job at a time (`src/tailor/TailorQueue.jsx`).
  A page reload forgets jobs that were still waiting. A sturdier version later: the backend starts the
  tailoring itself when a recommendation becomes SAVED.

## Before launch

Do these in order. Tick them off here as they're done.

- [x] **1. Add the backend endpoints** (Jora PR #8, 6 Dec 2026).
- [x] **2. Run the app against the real Spring Boot once** (6 Dec 2026, local Postgres, Playwright click-through:
  sign up, welcome, search profile, Jobs, Suggested save, job page, My resume, Tailored CVs edit and mark final).
  Still to try with a real Gemini key: upload a real PDF and get the BASE version, and Save & tailor.
- [ ] **3. Go live on the EC2 server.**
  - Build with `npm run build` and copy `dist/` to the server.
  - Let nginx serve `dist/`, send `/api` to Spring Boot on :8080, and send every other path
    to `index.html` (React Router handles the address in the browser).
  - Serving the site and the API from the same domain means `VITE_API_URL` stays empty and no CORS is needed.
  - Add a domain and HTTPS (for example Let's Encrypt with certbot).

Known limit, fine for launch: saved jobs that are still waiting to be tailored are lost on a page reload
(see the note under Backend endpoints). The fix later is for the backend to start tailoring when a
recommendation becomes SAVED.
