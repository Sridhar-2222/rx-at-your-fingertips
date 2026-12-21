"""Common Android framework: adds permissions and WhatsApp link handling (Android App Links) to a Capacitor-generated
Android project (run after `npx cap add android`).

    python3 -I patch_manifest.py <android dir> <package> <app name>          # an app from APPS below
    python3 -I patch_manifest.py <android dir> <package> <link> [<link> ...]  # Rx Fingertip host, camera/mic

<link> is an exact path ("/vault") or a prefix ending in "/" ("/vault/"; "/" = the whole site, only for a site that
belongs to one app). The same host and list go into the intent filter (autoVerify) and into MainActivity (written from
MainActivity.java.tmpl next to this file), so the two never disagree. Each app has its own package; an app named here
must also be listed with its package in APPS, so links cannot be built into the wrong app. Fails loudly if any change
did not land. Registry and rules: docs/launch/ANDROID-APP-LINKS.md."""
import os
import re
import sys

HOST = "rx-fingertip.lovable.app"
# Rx Fingertip (android-shell): the Vault, the bot's one-time signed-in links and Rx Desk (Chemist AI).
RX_FINGERTIP_LINKS = ["/vault", "/vault/", "/go/", "/rx-desk", "/rx-desk/"]
# Rx Desk (android-rx-desk): Rx Desk and the bot's one-time signed-in links (Chemist AI sends /go/<code> → /rx-desk).
RX_DESK_LINKS = ["/rx-desk", "/rx-desk/", "/go/"]

# The registry. host = the web address the bot's buttons use; links = the pages that open this app; media = camera,
# microphone, speech and the ML Kit text model (only apps that use them ask for them).
APPS = {
    "rx-fingertip": {"package": "com.rxfingertip.app", "host": HOST, "links": RX_FINGERTIP_LINKS, "media": True},
    "rx-desk": {"package": "com.rxfingertip.rxdesk", "host": HOST, "links": RX_DESK_LINKS, "media": True},
    # Bharose Health Jobs (android-health-jobs): the whole Health Jobs site, which belongs to this app alone. The bot's
    # buttons (Bharose Jobs, Post a job, one-tap sign-in ?wl=) open the page they name inside the app.
    "health-jobs": {"package": "com.rxfingertip.healthjobs", "host": "karimnagar-health-connect.lovable.app",
                    "links": ["/"], "media": False},
}

PERMS = """<uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-feature android:name="android.hardware.camera" android:required="false" />
    <uses-feature android:name="android.hardware.microphone" android:required="false" />
    <queries><intent><action android:name="android.speech.RecognitionService" /></intent></queries>"""


def check_links(links: list[str]) -> None:
    if not links:
        sys.exit("no links given")
    for x in links:
        if not re.fullmatch(r"/[a-z0-9/_-]*", x):
            sys.exit(f"bad link path: {x}")


def intent_filter(links: list[str], host: str = HOST) -> str:
    data = "\n".join(
        f'                <data android:scheme="https" android:host="{host}" android:{"pathPrefix" if x.endswith("/") else "path"}="{x}" />'
        for x in links)
    return f"""            <intent-filter android:autoVerify="true">
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
{data}
            </intent-filter>
        </activity>"""


def java(package: str, links: list[str], host: str = HOST) -> str:
    tmpl = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "MainActivity.java.tmpl"), encoding="utf-8").read()
    q = lambda xs: ", ".join(f'"{x}"' for x in xs)
    return (tmpl.replace("__PACKAGE__", package).replace("__HOST__", host)
            .replace("__EXACT__", q([x for x in links if not x.endswith("/")]))
            .replace("__PREFIXES__", q([x for x in links if x.endswith("/")])))


def patch_manifest(s: str, links: list[str], host: str = HOST, media: bool = True) -> str:
    musts = ['android:autoVerify="true"', f'android:host="{host}"', *[f'="{x}"' for x in links]]
    if media:
        s = s.replace('<uses-permission android:name="android.permission.INTERNET" />', PERMS, 1)
        # ML Kit text model downloads with the app from the Play Store (plugin README).
        s = s.replace("</application>", '    <meta-data android:name="com.google.mlkit.vision.DEPENDENCIES" android:value="ocr" />\n    </application>', 1)
        musts += ["android.permission.CAMERA", "RECORD_AUDIO", "RecognitionService", "mlkit.vision.DEPENDENCIES"]
    s = s.replace("</activity>", intent_filter(links, host), 1)
    for must in musts:
        if must not in s:
            sys.exit(f"manifest patch failed: {must} missing")
    if 'android:launchMode="singleTask"' not in s:
        sys.exit("manifest patch failed: MainActivity is not singleTask, links would open a second copy")
    return s


def main(android_dir: str, package: str, links: list[str], host: str = HOST, media: bool = True) -> None:
    check_links(links)
    if not re.fullmatch(r"[a-z0-9-]+(\.[a-z0-9-]+)+", host):
        sys.exit(f"bad host: {host}")
    m = os.path.join(android_dir, "app/src/main/AndroidManifest.xml")
    s = patch_manifest(open(m, encoding="utf-8").read(), links, host, media)
    open(m, "w", encoding="utf-8").write(s)
    act = os.path.join(android_dir, "app/src/main/java", *package.split("."), "MainActivity.java")
    if not os.path.exists(act):
        sys.exit(f"MainActivity not found at {act}")
    open(act, "w", encoding="utf-8").write(java(package, links, host))
    print(s)
    print(open(act, encoding="utf-8").read())


if __name__ == "__main__":
    if len(sys.argv) < 4:
        sys.exit(__doc__)
    args = sys.argv[3:]
    if len(args) == 1 and args[0] in APPS:
        app = APPS[args[0]]
        if app["package"] != sys.argv[2]:
            sys.exit(f"wrong app: {args[0]} is {app['package']}, not {sys.argv[2]}")
        main(sys.argv[1], sys.argv[2], app["links"], app["host"], app["media"])
    else:
        main(sys.argv[1], sys.argv[2], args)
