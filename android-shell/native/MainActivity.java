// Rx Fingertip Android app (Capacitor). Copied over the generated MainActivity by .github/workflows/android-apk.yml.
// A WhatsApp link to https://rx-fingertip.lovable.app/vault… or /go/<code> opens THIS app (intent filter added by
// native/patch_manifest.py); here the web view is pointed at that exact link instead of the start page, so the
// one-time /go sign-in and the Vault screen run inside the app. Any other address is left to Capacitor as before.
package com.rxfingertip.app;

import android.content.Intent;
import android.net.Uri;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    static final String HOST = "rx-fingertip.lovable.app";

    /** Only our own https links to the Vault or a one-time /go code (same list as the intent filter). */
    static boolean isAppLink(Uri u) {
        if (u == null || !"https".equals(u.getScheme()) || !HOST.equals(u.getHost())) return false;
        String p = u.getPath();
        if (p == null) return false;
        return p.equals("/vault") || p.startsWith("/vault/") || p.startsWith("/go/");
    }

    @Override
    protected void onNewIntent(Intent intent) {
        // BridgeActivity also calls this once at start with the launch intent, so a cold start from a link works too.
        super.onNewIntent(intent);
        if (intent == null || getBridge() == null) return;
        Uri u = intent.getData();
        if (!isAppLink(u)) return;
        final String url = u.toString();
        final WebView web = getBridge().getWebView();
        if (web != null) web.post(() -> web.loadUrl(url));
    }
}
