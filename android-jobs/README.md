# Bharosa AI Jobs — Android test app

A separate app for job seekers and employers that opens straight into the Bharosa AI work home
(`https://rx-fingertip.lovable.app/work`: ఉద్యోగం కావాలి / ఉద్యోగులు కావాలి). App id `com.rxfingertip.jobs`, name
"Bharosa AI Jobs", dark icon with an amber భ. It installs **next to** Rx Fingertip (`com.rxfingertip.app`), Rx Desk and
AI for Sanatani and never replaces them. Same screens, sign-in and database as the website: nothing new to host or pay for.

- Screens come from the live site, so changes reach phones after the owner publishes, without a new APK.
- WhatsApp buttons (wa.me) leave the app and open WhatsApp, where applying, posting and the job card happen.
- Voice on "Voice job posting" uses the phone's own speech recogniser (`@capacitor-community/speech-recognition`).
- No internet: a Telugu/English "Try again" page with a WhatsApp button (`www/index.html`).

## Install (test)
`.github/workflows/android-jobs-apk.yml` builds a **debug APK** on every push that changes this folder (artifact
`jobs-debug-apk`, kept 30 days; also by hand: Actions → "Bharosa AI Jobs Android app" → Run workflow).
On the phone: download the artifact zip, unzip, open `app-debug.apk`, allow "Install unknown apps". No signing key needed.
Play Store release needs a release key and a store listing — a separate owner approval (no money spent here).
