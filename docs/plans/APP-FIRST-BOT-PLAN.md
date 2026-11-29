# Fingertip Bot Plan: app-first with WhatsApp support

Status: draft for owner review. Nothing here is live. Each live step needs the owner's written OK.

## The idea in one line
The app does the work. WhatsApp reaches people, takes short commands, and sends them back into the app.

## How a person gets in
1. The app sends a notice (phone notification, or a message inside the app) with one button.
2. The button opens WhatsApp on the person's own phone with a short message already filled in (for example: "Hi, I want my auto"). The person taps Send.
3. That message is theirs, so it opens the bot's 24-hour window. The bot can then reply, send voice or updates, and send a link to the right app page.
4. People who don't use WhatsApp get the phone notification and the in-app screens. An optional paid plan can add SMS or calls later.

## Why this route
- No Meta-approved template is needed for the first contact.
- No daily cost for messages nobody asked for.
- The person starts the chat, so the bot can answer freely for the rest of that day.

## Rules that stay
- No medicine names, amounts, bills or payments in any WhatsApp message, including the pre-filled one.
- Voice notes go only to the assigned driver or the person's chosen helper, never to a group.
- Nothing about a ride goes to a helper unless the person taps and speaks to contact them.
- Confidential records (patient, money) stay behind the app's sign-in.

## Costs to confirm before launch
- Meta has moved from conversation-based to message-based pricing for service and utility messages. The current India rate and the free-window rule must be read from Meta's official pricing page before we rely on any number: https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing
- Paid items already on the pending list (WhatsApp Business messaging fees, Gemini paid tier, SMS only if chosen) stay as they are.

## Steps
1. Owner approves this flow (you).
2. Check Meta's current pricing and the free-window rule, and record the India rate here (me).
3. Build the notice and the "Open WhatsApp" button in the app, with the pre-filled message kept free of medicine words (me, branch only).
4. Connect the bot's replies to the same app pages, with a test copy and no live sending (me, with your OK).
5. Test with three people: one who uses WhatsApp, one who doesn't, and one elderly user, watching where they stop (you and a helper).
6. Only then: deploy and publish, each with a separate written OK (you).

## Login (updated 29 Nov 2026)
- Inside the bot: identified by the WhatsApp number he writes from. No extra login.
- Bot to app: a one-time link token, expires in a few minutes, tied to his number and shop. The database rules still apply.
- Direct app login: the existing email one-time code. No phone-number OTP for now.
- Phone-number OTP (SMS or WhatsApp codes) is HELD: it needs a paid provider and Meta-approved templates, and the cost is part of the held review.
- First sign-in and PIN: held until the login design is approved.
