"""Adds permissions and WhatsApp link handling to a Capacitor-generated Android project (run after `npx cap add android`).

    python3 -I patch_manifest.py <android dir> <package> <link> [<link> ...]

<link> is an exact path ("/vault") or a prefix ending in "/" ("/vault/"). The same list goes into the intent filter
(autoVerify) and into MainActivity (written from MainActivity.java.tmpl next to this file), so the two never disagree.
Fails loudly if any change did not land."""
import os
import re
import sys

HOST = "rx-fingertip.lovable.app"
# Rx Fingertip (android-shell): the Vault, the bot's one-time signed-in links and Rx Desk (Chemist AI).
RX_FINGERTIP_LINKS = ["/vault", "/vault/", "/go/", "/rx-desk", "/rx-desk/"]
# Rx Desk (android-rx-desk): Rx Desk and the bot's one-time signed-in links (Chemist AI sends /go/<code> → /rx-desk).
RX_DESK_LINKS = ["/rx-desk", "/rx-desk/", "/go/"]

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


def intent_filter(links: list[str]) -> str:
    data = "\n".join(
        f'                <data android:scheme="https" android:host="{HOST}" android:{"pathPrefix" if x.endswith("/") else "path"}="{x}" />'
        for x in links)
    return f"""            <intent-filter android:autoVerify="true">
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
{data}
            </intent-filter>
        </activity>"""


def java(package: str, links: list[str]) -> str:
    tmpl = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "MainActivity.java.tmpl"), encoding="utf-8").read()
    q = lambda xs: ", ".join(f'"{x}"' for x in xs)
    return (tmpl.replace("__PACKAGE__", package).replace("__HOST__", HOST)
            .replace("__EXACT__", q([x for x in links if not x.endswith("/")]))
            .replace("__PREFIXES__", q([x for x in links if x.endswith("/")])))


def patch_manifest(s: str, links: list[str]) -> str:
    s = s.replace('<uses-permission android:name="android.permission.INTERNET" />', PERMS, 1)
    s = s.replace("</activity>", intent_filter(links), 1)
    # ML Kit text model downloads with the app from the Play Store (plugin README).
    s = s.replace("</application>", '    <meta-data android:name="com.google.mlkit.vision.DEPENDENCIES" android:value="ocr" />\n    </application>', 1)
    for must in ("android.permission.CAMERA", "RECORD_AUDIO", "RecognitionService", 'android:autoVerify="true"', f'android:host="{HOST}"', "mlkit.vision.DEPENDENCIES", *[f'="{x}"' for x in links]):
        if must not in s:
            sys.exit(f"manifest patch failed: {must} missing")
    if 'android:launchMode="singleTask"' not in s:
        sys.exit("manifest patch failed: MainActivity is not singleTask, links would open a second copy")
    return s


def main(android_dir: str, package: str, links: list[str]) -> None:
    check_links(links)
    m = os.path.join(android_dir, "app/src/main/AndroidManifest.xml")
    s = patch_manifest(open(m, encoding="utf-8").read(), links)
    open(m, "w", encoding="utf-8").write(s)
    act = os.path.join(android_dir, "app/src/main/java", *package.split("."), "MainActivity.java")
    if not os.path.exists(act):
        sys.exit(f"MainActivity not found at {act}")
    open(act, "w", encoding="utf-8").write(java(package, links))
    print(s)
    print(open(act, encoding="utf-8").read())


if __name__ == "__main__":
    if len(sys.argv) < 4:
        sys.exit(__doc__)
    args = sys.argv[3:]
    named = {"rx-fingertip": RX_FINGERTIP_LINKS, "rx-desk": RX_DESK_LINKS}
    main(sys.argv[1], sys.argv[2], named[args[0]] if len(args) == 1 and args[0] in named else args)
