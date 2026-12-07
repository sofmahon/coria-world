# Coria OAuth proxy

A tiny Cloudflare Worker that lets Decap CMS log users into coria.world via GitHub.

## One-time setup

### 1. Create a GitHub OAuth App

1. Go to <https://github.com/settings/developers> → **OAuth Apps** → **New OAuth App**
2. Fill in:
   - **Application name**: `Coria CMS`
   - **Homepage URL**: `https://coria.world`
   - **Authorization callback URL**: `https://coria-oauth.<your-handle>.workers.dev/callback`
     *(You'll know your workers.dev subdomain after the first deploy below.
     You can register the app with a placeholder, then edit it after.)*
3. Click **Register application**
4. Copy the **Client ID** (visible on the app page)
5. Click **Generate a new client secret** → copy the generated **Client secret** (it only shows once)

### 2. Deploy the Worker

From a terminal, in the `oauth-worker/` folder:

```bash
# one-time: install wrangler and log in to your Cloudflare account
npx wrangler login

# deploy
npx wrangler deploy
```

The deploy output will tell you the URL — something like
`https://coria-oauth.<your-handle>.workers.dev`. If the callback URL in your
GitHub OAuth App doesn't match this, edit it in GitHub to match.

### 3. Set the OAuth secrets

```bash
npx wrangler secret put OAUTH_CLIENT_ID
# paste the Client ID from step 1, press Enter

npx wrangler secret put OAUTH_CLIENT_SECRET
# paste the Client Secret from step 1, press Enter
```

### 4. Point Decap at the Worker

Edit `public/admin/config.yml` in the main repo:

```yaml
backend:
  name: github
  repo: sofmahon/coria-world
  branch: main
  base_url: https://coria-oauth.<your-handle>.workers.dev
  auth_endpoint: auth
```

Commit and push. The GitHub Action will rebuild the site. After that,
visiting <https://coria.world/admin/> and clicking **Login** will route
through this Worker and sign you in via GitHub.

## Troubleshooting

- **"OAuth error"** on the callback page: usually the client_secret is wrong
  or missing. Re-run `wrangler secret put OAUTH_CLIENT_SECRET`.
- **The GitHub consent screen loops back without logging in**: callback URL
  in the GitHub OAuth App settings doesn't match the Worker URL.
- **Decap says "Failed to acquire access token"**: make sure the Worker URL
  in `config.yml`'s `base_url` is correct, and that the Worker is actually
  reachable at `/auth` (visit the URL in a browser; you should see it redirect
  to GitHub).
