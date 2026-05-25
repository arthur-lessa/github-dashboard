# GitHub Dashboard

A modern, single-screen GitHub contributions dashboard built with **Angular 21** (zoneless), Angular Material M3, and PrimeNG. Visualises your full contribution history — heatmap calendar, year-by-year bar chart, all-time stats and per-year breakdown — without ever leaving the page.

![Angular](https://img.shields.io/badge/Angular-21-dd0031?logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6?logo=typescript&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-green)

---

## Preview

> Stats · Heatmap calendar · Bar chart · Commits / PRs / Issues / Reviews breakdown — all in one scroll-free screen.

---

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Angular 21 (standalone, **zoneless**) |
| Change detection | `provideZonelessChangeDetection()` — no zone.js |
| Data fetching | `httpResource()` + `rxResource()` — declarative, signal-based |
| State | Signals everywhere (`signal`, `computed`, `linkedSignal`) |
| UI | Angular Material 21 M3 dark theme + PrimeNG 21 |
| API | GitHub GraphQL API (`POST /graphql`) |
| Styling | SCSS + CSS custom properties (design tokens) |

---

## Features

- **Single-screen layout** — `100dvh` flex layout adapts to any viewport, never scrolls
- **Hero card** — avatar, bio, followers, account age
- **4 stat cards** — all-time total · current year · best year · longest streak
- **12-month heatmap calendar** — Monday-aligned, cells scale with viewport height
- **Hover tooltips** — Angular Material tooltip shows exact date and contribution count
- **Year selector** — PrimeNG `p-select` dropdown filters heatmap + breakdown
- **Bar chart** — year-by-year history with % delta vs previous year
- **Contribution breakdown** — commits, pull requests, issues and code reviews per year
- **Full error handling** — 401 token errors, network failures, blank token guidance

---

## Getting started

### 1. Clone & install

```bash
git clone https://github.com/arthur-lessa/github-dashboard.git
cd github-dashboard
npm install
```

### 2. Create your environment file

```bash
cp src/environments/environment.example.ts src/environments/environment.ts
```

Open `src/environments/environment.ts` and paste your GitHub token:

```ts
export const environment: Environment = {
  production: false,
  githubToken: 'ghp_yourTokenHere',
};
```

> **Generate a token** at [github.com/settings/tokens](https://github.com/settings/tokens)
> Required scope: **`read:user`** only — no write permissions needed.

> **Security:** `environment.ts` is listed in `.gitignore` and will never be committed.

### 3. Serve

```bash
npm start
# open http://localhost:4200
```

---

## Project structure

```
src/
├── app/
│   ├── core/services/
│   │   └── github.service.ts          # GraphQL queries, mappers, stat helpers
│   ├── features/
│   │   ├── dashboard/                 # Root dashboard component (data layer + layout)
│   │   ├── contribution-heatmap/      # 12-month calendar grid component
│   │   └── stats-card/                # Reusable metric card component
│   └── shared/models/
│       └── contribution.model.ts      # All domain + raw GraphQL types
├── environments/
│   ├── environment.example.ts         # Committed — empty token placeholder
│   └── environment.ts                 # Gitignored — your real token goes here
└── styles.scss                        # Global tokens + Material M3 dark theme
```

---

## Architecture highlights

### Declarative data layer — no manual subscriptions

```ts
// Profile — single POST via httpResource
profile = httpResource<UserProfile>(
  () => ({ url: endpoint, method: 'POST', headers, body: profileQuery }),
  { parse: mapProfile }
);

// All years in parallel — kicks off once profile years arrive
years = rxResource({
  params: () => this.profile.hasValue() ? this.profile.value().contributionYears : undefined,
  stream: ({ params }) => forkJoin(params.map(y => http.post(...).pipe(map(r => mapYear(r, y)))))
});
```

### Responsive layout without fixed heights

The layout uses a `100dvh` flex column where the heatmap panel is the only `flex: 1` element.
Cell sizes in the calendar grid are driven by `grid-template-rows: repeat(6, 1fr)`, so they
grow and shrink automatically with the available viewport height — no media queries needed.

```
768p  → calendar cells ~18px
900p  → calendar cells ~25px
1080p → calendar cells ~44px
```

---

## License

MIT
