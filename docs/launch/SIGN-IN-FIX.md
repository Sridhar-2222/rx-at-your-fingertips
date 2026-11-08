# Fixing sign-in codes that do not arrive (8 Nov 2026)

**Cause (from the live logs):** Supabase's built-in email sender allows only a few emails per hour for the whole app ("email rate limit exceeded"). In a pilot with several shops, codes stop arriving.

## A. Your own email sender (recommended first, free)

Brevo is used here because it can send from a Gmail address you confirm, without owning a website domain.

1. Go to **brevo.com** → Sign up free (300 emails a day).
2. Brevo → Senders, Domains & Dedicated IPs → **Senders** → Add a sender: name "Rx Fingertip", email = your Gmail. Confirm the email Brevo sends you.
3. Brevo → your name (top right) → **SMTP & API** → **SMTP** tab. Note: server `smtp-relay.brevo.com`, port `587`, login, and click **Generate a new SMTP key**. Keep this key private.
4. Supabase → your project → **Authentication** → **Emails** → **SMTP Settings** → turn on **Enable custom SMTP**, then fill in:
   - Sender email: the Gmail you confirmed in step 2
   - Sender name: Rx Fingertip
   - Host: `smtp-relay.brevo.com` · Port: `587`
   - Username: the Brevo SMTP login · Password: the SMTP key from step 3
5. Save. Then Authentication → **Rate Limits** → set "emails sent per hour" to 60 or more.
6. Test: sign out, sign in with an email, and check the 6-digit code arrives within a minute.

Tip for users: type the **6-digit code**; the link in the email can expire if the mail app opens it first.

## B. "Continue with Google" button (next, free)

1. **console.cloud.google.com** → create a project "Rx Fingertip" → APIs & Services → **OAuth consent screen** → External → app name, your email → Save.
2. APIs & Services → **Credentials** → Create credentials → **OAuth client ID** → Web application.
   - Authorised redirect URI: `https://fsftbvchnifshndssowe.supabase.co/auth/v1/callback`
3. Copy the **Client ID** and **Client secret**.
4. Supabase → Authentication → **Sign In / Providers** → **Google** → enable, paste both → Save.
5. Supabase → Authentication → **URL Configuration** → add `https://rx-fingertip.lovable.app` to Redirect URLs.
6. Tell Claude "Google is set up"; the app's sign-in page then gets a "Continue with Google" button (a small code change, tested before publishing).

## Not recommended now

- **SMS codes**: paid per message, and India requires DLT registration first.
- **WhatsApp codes**: needs an approved Meta template and costs per message; possible later through the existing WhatsApp connection.
