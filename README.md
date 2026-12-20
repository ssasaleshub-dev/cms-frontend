# SSA Client Management: frontend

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

Set the `API_URL` environment variable if the backend runs somewhere other than `http://127.0.0.1:8080`.

The currency is set in `src/format.ts`.
