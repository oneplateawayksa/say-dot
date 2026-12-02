/**
 * HTTPS bridge for Stripe Checkout / Billing Portal return URLs.
 * Stripe redirects here over https; this page then deep-links into the app
 * so WebBrowser.openAuthSessionAsync can dismiss and Expo Router can match.
 *
 * Query: ?to=<encodeURIComponent(appDeepLink)>
 * Example: ?to=saydot%3A%2F%2F%2Fmembership%2Fsuccess
 */
const ALLOWED_SCHEMES = ['saydot:', 'exp:', 'exps:'];

function isAllowedDeepLink(target: string): boolean {
  try {
    const url = new URL(target);
    return ALLOWED_SCHEMES.includes(url.protocol);
  } catch {
    return ALLOWED_SCHEMES.some((scheme) => target.startsWith(scheme));
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

Deno.serve((req) => {
  const url = new URL(req.url);
  const to = url.searchParams.get('to')?.trim() ?? '';

  if (!to || !isAllowedDeepLink(to)) {
    return new Response('Missing or invalid return link', {
      status: 400,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  const safeHref = escapeHtml(to);
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta http-equiv="refresh" content="0;url=${safeHref}" />
  <title>Returning to Say It Well…</title>
  <style>
    body { font-family: system-ui, sans-serif; padding: 2rem; text-align: center; color: #0f172a; }
    a { color: #2563eb; }
  </style>
</head>
<body>
  <p>Payment complete. Returning to the app…</p>
  <p><a href="${safeHref}">Tap here if the app does not open</a></p>
  <script>
    (function () {
      var target = ${JSON.stringify(to)};
      window.location.replace(target);
    })();
  </script>
</body>
</html>`;

  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
});
