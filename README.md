# SSA-CMS: frontend

React, TypeScript, Vite and Tailwind CSS. Needs the Spring Boot backend (`SSA Client Backend`) running on port 8080.

```
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the app and forwards `/api` to the backend |
| `npm run build` | Checks types and builds into `dist` |
| `npm run lint` | Checks the code for common mistakes |
| `npm run deploy` | Builds and publishes to Cloudflare |

Set the `API_URL` environment variable if the backend runs somewhere other than `http://127.0.0.1:8080`.

The currency is set in `src/format.ts`, the project name in `src/components/Brand.tsx` and the colours in `src/index.css`.
The full logo is in `brand/`.

## Cloudflare

Cloudflare hosts the website files only. `worker/index.ts` passes `/api` requests to the backend, which must be hosted
somewhere with a public https address. Set that address as `BACKEND_URL` in `wrangler.jsonc`, then deploy again.

Before connecting a backend, change any simple password and set `COOKIE_SECURE=true` on the backend.
