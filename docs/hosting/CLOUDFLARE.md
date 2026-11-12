# Cloudflare hosting (prepared 12 Nov 2026, not live)

The normal `bun run build` already produces a Cloudflare Worker (`.output/server/wrangler.json`, `nodejs_compat`,
static files in `.output/public`). Workflow `.github/workflows/cloudflare.yml` builds it and dry-runs the deploy on
every push to `claude/cloudflare`. Lovable keeps serving rx-fingertip.lovable.app until the owner switches.

## Owner steps to go live (in order)
1. Free Cloudflare account. Create an API token from the "Edit Cloudflare Workers" template.
2. GitHub repo → Settings → Secrets and variables → Actions: add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
3. Actions → Cloudflare → Run workflow → tick deploy. The app appears at `rx-fingertip.<account>.workers.dev`.
4. Cloudflare → Workers → rx-fingertip → Settings → Variables and secrets: add `GEMINI_API_KEY` (and any other
   server keys used: `OPENAI_API_KEY`, `OPENAI_READ_MODEL`, `ANTHROPIC_API_KEY`, `GOOGLE_VISION_API_KEY`).
   Supabase public URL/key are built in (`config/public-supabase.ts`); nothing else needed for sign-in.
5. Supabase → Authentication → URL Configuration: add the new address (and `/**`) to Redirect URLs.
6. Test sign-in, shortage photo, stock photo on the workers.dev address.
7. Custom domain: Cloudflare → Workers → rx-fingertip → Domains → add `rxfinger.com` (domain DNS must be on Cloudflare,
   or point it there from GoDaddy). Then change `android-shell/capacitor.config.json` `server.url` to the new domain
   and rebuild the Android app.

## Limits to know
- Free Workers plan: 100,000 requests/day and a short CPU-time limit per request. Photo reading mostly waits on Google
  (waiting does not count as CPU), but large base64 encoding might hit the free CPU limit; if so the paid Workers plan is needed.
- Users who installed the old address (lovable.app) keep using it until they open the new one; sign-in does not carry over.
