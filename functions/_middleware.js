// Helpful real 404 for invented URLs, without breaking /tool/* functions.
// 404.html cannot be used: Pages serves it instead of the tool function
// for tools with no static shell. So check the asset store here.
const NOT_FOUND = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><meta name="robots" content="noindex"><title>Page not found | AI Framework</title><style>body{background:#0A0A0A;color:#F4F1EA;font-family:system-ui,sans-serif;margin:0;padding:48px 20px}main{max-width:640px;margin:0 auto}h1{font-size:40px}.k{color:#C9A25E;letter-spacing:.18em;text-transform:uppercase;font-size:12px;font-weight:700}a.btn{display:inline-block;background:#F4F1EA;color:#0A0A0A;padding:12px 18px;text-decoration:none;font-weight:700;margin:8px 8px 0 0}a.alt{background:none;color:#F4F1EA;border:1px solid #F4F1EA}</style></head><body><main><p class="k">404 \u2014 Page not found</p><h1>That page isn\u2019t here.</h1><p>The link may be old or mistyped. Pick where to go:</p><a class="btn" href="/directory/">Find a tool</a><a class="btn alt" href="/build-my-framework/">Build a system</a><a class="btn alt" href="/">Home</a><p style="margin-top:24px;opacity:.8">Looking for pricing? <a href="/#pricing" style="color:#C9A25E">See plans</a>. Built a tool? <a href="/advertise/" style="color:#C9A25E">Get listed free</a>.</p></main></body></html>`;
export async function onRequest(context) {
  const { request, next, env } = context;
  const url = new URL(request.url);
  const p = url.pathname;
  if (request.method !== "GET" || p === "/" ||
      p.startsWith("/api/") || p.startsWith("/tool/") ||
      p.startsWith("/go/") || p.startsWith("/u/") ||
      p.startsWith("/static/") || p.startsWith("/data/")) {
    return next();
  }
  const redirectPaths = ["/pricing","/browse","/submit","/contact","/vault","/prompt-alchemy","/prompt-lab","/receipt","/the-receipt","/news","/alternatives","/tree"];
  if (redirectPaths.some(k => p === k || p === k + "/")) return next();
  try {
    const asset = await env.ASSETS.fetch(new Request(url.toString(), { method: "GET" }));
    if (asset.status === 404) {
      return new Response(NOT_FOUND, { status: 404, headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex" } });
    }
    // SPA fallback: asset store returns homepage for unknown paths on some
    // configs. Detect by final URL/body only for extensionless paths that
    // are not known app routes.
    const known = ["/alternatives", "/tree", "/app", "/app.html", "/promptlab", "/discover", "/pricing", "/browse", "/submit", "/contact", "/vault", "/prompt-alchemy", "/prompt-lab", "/receipt", "/the-receipt", "/news"];
    if (asset.status === 200 && !p.includes(".") && !known.some(k => p === k || p.startsWith(k + "/"))) {
      const text = await asset.clone().text();
      if (text.includes("<title>AI Framework \u2014 AI Pages")) {
        return new Response(NOT_FOUND, { status: 404, headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex" } });
      }
    }
  } catch (e) { /* fall through to normal serving */ }
  return next();
}
