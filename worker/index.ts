// Runs on Cloudflare for /api requests only. Cloudflare serves the website files itself.
// Passing the API through the same address keeps the login cookies working.

interface Env {
  /** Public https address of the Spring Boot backend, without a path. */
  BACKEND_URL?: string
}

function problem(status: number, detail: string) {
  return Response.json({ status, detail }, { status, headers: { 'Cache-Control': 'no-store' } })
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname, search } = new URL(request.url)
    if (!pathname.startsWith('/api/')) return new Response('Not found', { status: 404 })
    if (!env.BACKEND_URL) return problem(503, 'The SSA-CMS server is not online yet.')

    const target = new URL(pathname + search, env.BACKEND_URL)
    try {
      return await fetch(new Request(target, request), { redirect: 'manual' })
    } catch {
      return problem(502, 'The SSA-CMS server is not responding. Please try again later.')
    }
  },
}
