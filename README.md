# fitness-log
Website where user can track workouts made using MERN project

## Dependency-security maintenance

Use Node.js 22 or newer and install from the committed lockfiles with `npm ci`.
Do not use `npm audit fix --force`: npm proposes `react-scripts@0.0.0`,
which is not a functional Create React App upgrade.

Client verification:

```sh
cd client
npm ci --ignore-scripts
CI=true npm test -- --watchAll=false --runInBand
npm run test:security
CI=true npm run build
npm audit
```

The overrides in `client/package.json` patch CRA's stale SVG transformer,
WebSocket driver, JavaScript serializer, CSS source-map loader, and nested
PostCSS/Underscore versions. The SVG smoke test checks CRA's component-export,
ref, and title options against the upgraded loader. React Router 7 keeps this
app's declarative routes; Jest 27 needs the explicit DOM-export mapping and
encoding globals in the test setup. Keep these tests when changing overrides.
`styled-components` is capped to the 6.1 minor line to avoid newer optional
React Native peer-resolution conflicts; its nested PostCSS is patched separately.

### Server installation warning

Upstream tracks `server/node_modules` in Git. These old files are deliberately
preserved, not treated as an installed copy of the updated lockfile. **Do not
run or deploy that vendored tree.** Install dependencies from the updated
`server/package-lock.json` in a clean deployment/staging directory, then run:

```sh
npm ci --ignore-scripts
npm test
npm audit
```

The server tests check loaded package versions against the lockfile and exercise
model casting and HTTP route contracts with isolated model stubs. They do not
connect to a database or read `config.env`. Running them against the preserved
vendored tree intentionally fails the version check.

### Remaining risk / follow-up

CRA 5 still pulls vulnerable `webpack-dev-server` 4 and
`webpack-dev-middleware` 5. Production builds pass, but the development server
is **not** fully remediated. Do not expose it to untrusted networks or use it
while browsing untrusted sites. Prefer static production builds. Migrating off
unmaintained CRA is the durable fix; forcing the newer dev-server major under
CRA is not a safe drop-in change. Lower-severity legacy-tooling advisories also
remain. `npm audit --omit=dev` includes CRA because upstream declares it under
`dependencies`; it is not a measurement of browser-bundle exploitability.

Tracked `server/build`, environment files, and deployment runtime configuration
are preserved. Build/deploy the new client output rather than the old tracked
bundle. Database-backed integration and deployment validation remain separate
release requirements.
