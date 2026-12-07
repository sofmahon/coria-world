// ============================================================
// Coria OAuth proxy — Cloudflare Worker for Decap CMS login
//
// Decap uses this to log you into /admin/ with your GitHub account:
//   1. User clicks "Login with GitHub" in Decap
//   2. Decap opens /auth → we redirect to github.com for consent
//   3. GitHub redirects back to /callback with a short-lived code
//   4. We exchange the code for an access token (client_secret stays
//      server-side, never touches the browser)
//   5. We post the token back to Decap via window.postMessage
//
// Secrets this Worker expects (set via `wrangler secret put`):
//   OAUTH_CLIENT_ID      — from your GitHub OAuth App
//   OAUTH_CLIENT_SECRET  — from your GitHub OAuth App
// ============================================================

const GITHUB_AUTHORIZE = 'https://github.com/login/oauth/authorize';
const GITHUB_TOKEN     = 'https://github.com/login/oauth/access_token';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // ---- /auth : start the OAuth dance
    if (url.pathname === '/auth' || url.pathname === '/auth/') {
      const authorize = new URL(GITHUB_AUTHORIZE);
      authorize.searchParams.set('client_id', env.OAUTH_CLIENT_ID);
      authorize.searchParams.set('redirect_uri', `${url.origin}/callback`);
      authorize.searchParams.set('scope', 'repo,user');
      authorize.searchParams.set('state', crypto.randomUUID());
      return Response.redirect(authorize.toString(), 302);
    }

    // ---- /callback : exchange code for access token
    if (url.pathname === '/callback') {
      const code = url.searchParams.get('code');
      if (!code) {
        return htmlResponse('<h1>Missing code</h1>', 400);
      }

      let tokenData;
      try {
        const res = await fetch(GITHUB_TOKEN, {
          method: 'POST',
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json',
            'User-Agent': 'coria-oauth-worker',
          },
          body: JSON.stringify({
            client_id: env.OAUTH_CLIENT_ID,
            client_secret: env.OAUTH_CLIENT_SECRET,
            code,
          }),
        });
        tokenData = await res.json();
      } catch (err) {
        return htmlResponse(`<h1>Token exchange failed</h1><pre>${String(err)}</pre>`, 502);
      }

      if (tokenData.error || !tokenData.access_token) {
        return htmlResponse(
          `<h1>OAuth error</h1><pre>${escapeHtml(JSON.stringify(tokenData, null, 2))}</pre>`,
          400
        );
      }

      // Decap listens for a postMessage with this exact shape.
      // The outer page opens us in a popup and waits for the message.
      const payload = {
        token: tokenData.access_token,
        provider: 'github',
      };
      const safePayload = JSON.stringify(payload).replace(/</g, '\\u003c');

      return htmlResponse(`
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Signed in</title>
  <style>
    body {
      background: #0B1210; color: #DAE2DB;
      font-family: system-ui, -apple-system, sans-serif;
      display: flex; align-items: center; justify-content: center;
      height: 100vh; margin: 0; text-align: center;
    }
    .ok { color: #E67B2E; font-weight: 600; }
  </style>
</head>
<body>
  <div>
    <p class="ok">✓ Signed in</p>
    <p>You can close this window.</p>
  </div>
  <script>
    (function () {
      var payload = ${safePayload};
      var message = 'authorization:github:success:' + JSON.stringify(payload);
      function send(e) {
        if (!window.opener) return;
        window.opener.postMessage(message, e.origin || '*');
      }
      window.addEventListener('message', send, false);
      // Nudge Decap to ask us for the token.
      if (window.opener) {
        window.opener.postMessage('authorizing:github', '*');
      }
    })();
  </script>
</body>
</html>`);
    }

    // ---- health check / root
    return new Response(
      'Coria OAuth proxy.\nEndpoints: /auth, /callback\n',
      { headers: { 'Content-Type': 'text/plain' } }
    );
  },
};

function htmlResponse(body, status = 200) {
  return new Response(body, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
