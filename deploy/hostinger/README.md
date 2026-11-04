# Hostinger VPS deployment (aipharmacy.in)

Status on 4 Nov 2026: **not deployed.** No Hostinger access was available to the build session.
The scripts were rehearsed in the build session against a local throwaway folder with a simulated
`systemctl restart` (first deploy, second deploy, a deploy whose server never starts → automatic rollback,
manual rollback to a named release): all four behaved as expected. They have **not** run on the VPS yet.

The app stays on the same Supabase project (`fsftbvchnifshndssowe`) and the same code as Lovable.
Hostinger only runs the web server; no database or secret moves.

## What runs where

| Part | Where |
|---|---|
| Web app (TanStack Start, Node server) | Hostinger VPS, `systemd` service `rxfingertip` on `127.0.0.1:3000` |
| HTTPS, domain | Nginx on the VPS + Let's Encrypt (certbot) |
| Database, sign-in, files | Supabase (unchanged) |
| WhatsApp bot | Supabase Edge Function (unchanged, `whatsapp/`) |
| Optional cloud photo reading | `GEMMA_API_KEY` in `/etc/rxfingertip.env` on the VPS |

## Access needed from the owner (blockers, in order)

1. **Hostinger VPS** (a VPS plan, not shared web hosting: the app needs Node.js). Ubuntu 22.04/24.04.
   Give: IP address, and SSH access for a deploy user (add our public key, or create the `rxf` user below).
2. **DNS for aipharmacy.in.** Today `aipharmacy.in` and `www` point to `3.33.130.190` / `15.197.148.33` and show a
   parked "lander" page, not Hostinger. At the registrar (or Hostinger DNS if the domain is moved there) set:
   `A @ <VPS IP>` and `A www <VPS IP>`; remove the old A/forwarding records.
3. **Supabase Auth URLs** (Supabase → Authentication → URL Configuration): add
   `https://aipharmacy.in` and `https://aipharmacy.in/**` to Redirect URLs (keep the Lovable ones).
   Without this, email sign-in links and password resets return to the old address.
4. **GitHub deploy access** for the VPS to read the private repo: a read-only deploy key
   (repo → Settings → Deploy keys) using the `rxf` user's public key.
5. *(Optional)* GitHub Actions secrets `HOSTINGER_HOST`, `HOSTINGER_USER`, `HOSTINGER_SSH_KEY` to deploy with one click
   (Actions → "Deploy to Hostinger" → Run workflow).

## One-time VPS setup (as root)

```bash
apt update && apt install -y nginx git curl unzip certbot python3-certbot-nginx
curl -fsSL https://deb.nodesource.com/setup_22.x | bash - && apt install -y nodejs   # Node 22 runs the server
adduser --disabled-password --gecos "" rxf
su - rxf -c 'curl -fsSL https://bun.sh/install | bash'                               # bun builds the app (lockfile is bun.lock)
mkdir -p /var/www/rxfingertip/releases /var/www/letsencrypt && chown -R rxf:rxf /var/www/rxfingertip
echo 'rxf ALL=(root) NOPASSWD: /usr/bin/systemctl restart rxfingertip' > /etc/sudoers.d/rxfingertip
install -m 600 deploy/hostinger/env.example /etc/rxfingertip.env                      # fill only what you use
cp deploy/hostinger/rxfingertip.service /etc/systemd/system/ && systemctl daemon-reload && systemctl enable rxfingertip
cp deploy/hostinger/nginx-aipharmacy.in.conf /etc/nginx/sites-available/aipharmacy.in
ln -s /etc/nginx/sites-available/aipharmacy.in /etc/nginx/sites-enabled/ && nginx -t && systemctl reload nginx
ufw allow OpenSSH && ufw allow 'Nginx Full' && ufw --force enable
```

As `rxf`: create an SSH key (`ssh-keygen -t ed25519`), add `~/.ssh/id_ed25519.pub` as a read-only deploy key on GitHub,
then run the first deploy:

```bash
bash deploy/hostinger/deploy.sh main      # or the branch to test, e.g. claude/stockeasy-ai-upgrade-deploy-kwyytz
```

When DNS points at the VPS: `certbot --nginx -d aipharmacy.in -d www.aipharmacy.in --redirect` (auto-renews).

## Verify

```bash
systemctl status rxfingertip --no-pager
curl -I http://127.0.0.1:3000/            # 200 from the app
curl -I https://aipharmacy.in/            # 200 with a valid certificate
cat /var/www/rxfingertip/current/DEPLOYED_COMMIT
```

Then sign in on a phone with the TEST accounts and open each role's Reach buttons.

## Backup and rollback

- **Code:** every deploy is a new folder in `/var/www/rxfingertip/releases/<UTC time>`; the five newest are kept.
  `deploy.sh` switches back automatically if the new server does not answer within 20 s.
  Manual: `bash deploy/hostinger/rollback.sh` (previous) or `rollback.sh 20261104190000` (named release).
- **Git:** `main` is unchanged until the branch is merged; reverting the merge commit restores the old screens
  (Lovable picks the revert up as well).
- **Database:** this release adds **no** database changes, so nothing to restore. Supabase daily backups still apply.
- **Lovable:** the Lovable preview/publish keeps working in parallel; DNS can be pointed back at any time.

## Build locally (same as the VPS)

```bash
bun install --frozen-lockfile && bun run test && bun run typecheck
bun run build:node          # NITRO_PRESET=node-server; output in .output/
PORT=3000 bun run start:node
```

The default `bun run build` stays the Lovable/Cloudflare build and is unchanged.
