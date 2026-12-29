# MOR

Local-first parachute design for Team Anantam Rocketry and Space Research.

**[Start here](docs/MOR-quick-start.md)** · [Redevelopment plan](docs/MOR-plan.md) · [Formula reference](docs/MOR-projections.md)

Phase 3 opens directly in Design with an interactive Three.js canopy preview. Choose Size for a target descent rate or Check for known deployed dimensions. Manufacture includes flat openings, repeat layouts and a printable checklist. The original AVAROHAN 0.5.0 release and its full interface are preserved on `avarohan-peak`.

## Run locally

Use Node 24 and npm.

```sh
npm ci
npm run dev
```

For offline support, run `npm run build` followed by `npm exec vite preview`. Open the local URL and let the service worker install before disconnecting. Static deployments serve `dist` over HTTPS with a fallback to index.html.

## Project compatibility

Import AVAROHAN JSON versions 1 and 2 or MOR version 3. An edited project keeps previous design records in its JSON history and separate drawing sets. The older app requires an original backup. Browser storage is specific to the site, port and profile. Export JSON before moving or clearing data.

## Checks

Run `npm test` for schema and unit tests. Run `npm run build` before `npm run test:e2e`. Run npm run lint for the lint gate. Browser tests use installed Chrome, Edge and Playwright Firefox on port 43879. Install the Firefox runtime with npx playwright install firefox.


