"""Adds the Rx Fingertip app's permissions and WhatsApp link handling to the Capacitor-generated AndroidManifest.xml.
Run by .github/workflows/android-apk.yml after `npx cap add android`. Fails loudly if any change did not land."""
import sys

HOST = "rx-fingertip.lovable.app"
# Same list as MainActivity.isAppLink: the Vault screens and one-time signed-in links sent by the WhatsApp bot.
LINK_PATHS = [("path", "/vault"), ("pathPrefix", "/vault/"), ("pathPrefix", "/go/")]

PERMS = """<uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-feature android:name="android.hardware.camera" android:required="false" />
    <uses-feature android:name="android.hardware.microphone" android:required="false" />
    <queries><intent><action android:name="android.speech.RecognitionService" /></intent></queries>"""

def links() -> str:
    data = "\n".join(f'                <data android:scheme="https" android:host="{HOST}" android:{k}="{v}" />' for k, v in LINK_PATHS)
    return f"""            <intent-filter android:autoVerify="true">
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
{data}
            </intent-filter>
        </activity>"""

def main(path: str) -> None:
    s = open(path, encoding="utf-8").read()
    s = s.replace('<uses-permission android:name="android.permission.INTERNET" />', PERMS, 1)
    s = s.replace("</activity>", links(), 1)
    # ML Kit text model downloads with the app from the Play Store (plugin README).
    s = s.replace("</application>", '    <meta-data android:name="com.google.mlkit.vision.DEPENDENCIES" android:value="ocr" />\n    </application>', 1)
    for must in ("android.permission.CAMERA", "RECORD_AUDIO", "RecognitionService", 'android:autoVerify="true"', f'android:host="{HOST}"', "/go/", "mlkit.vision.DEPENDENCIES"):
        if must not in s:
            sys.exit(f"manifest patch failed: {must} missing")
    if 'android:launchMode="singleTask"' not in s:
        sys.exit("manifest patch failed: MainActivity is not singleTask, links would open a second copy")
    open(path, "w", encoding="utf-8").write(s)
    print(s)

if __name__ == "__main__":
    main(sys.argv[1])
