import UIKit
import WebKit
import Capacitor

/// Rx Fingertip for iPhone (Capacitor shell; opens the live site, same Supabase sign-in and data as Android and the web).
/// Links that open the app go straight to their page inside it:
///  • Universal links https://rx-fingertip.lovable.app/vault…, /go/<code>, /rx-desk… (needs the paid Apple Developer
///    membership: Associated Domains capability + apple-app-site-association on the site; NOT set up yet).
///  • rxfingertip://open?p=/vault/saved (works with a free Apple ID; Safari asks "Open in Rx Fingertip?").
/// Only our own host and the paths below are loaded; anything else is ignored.
@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?
    static let host = "rx-fingertip.lovable.app"
    /// Same list as android-shell/native/patch_manifest.py RX_FINGERTIP_LINKS.
    static let exact = ["/vault", "/rx-desk"]
    static let prefixes = ["/vault/", "/go/", "/rx-desk/"]
    private var pending: URL?

    static func allowed(_ path: String) -> Bool {
        exact.contains(path) || prefixes.contains(where: { path.hasPrefix($0) })
    }

    /// The https page a link stands for, or nil when it is not one of ours.
    static func target(for url: URL) -> URL? {
        if url.scheme == "https", url.host == host, allowed(url.path) { return url }
        if url.scheme == "rxfingertip",
           let p = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems?.first(where: { $0.name == "p" })?.value,
           p.hasPrefix("/"), !p.hasPrefix("//") {
            let pathOnly = String(p.split(separator: "?", maxSplits: 1).first ?? "")
            if allowed(pathOnly) { return URL(string: "https://\(host)\(p)") }
        }
        return nil
    }

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        return true
    }

    /// Load the page once the Capacitor web view has started its own first load (tries for about 10 seconds).
    private func openWhenReady(_ url: URL, tries: Int = 0) {
        pending = url
        let vc = window?.rootViewController as? CAPBridgeViewController
        if let web = vc?.bridge?.webView, web.url != nil {
            pending = nil
            web.load(URLRequest(url: url))
            return
        }
        if tries < 40 {
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) { [weak self] in
                guard let self = self, self.pending == url else { return }
                self.openWhenReady(url, tries: tries + 1)
            }
        }
    }

    func application(_ app: UIApplication, open url: URL, options: [UIApplication.OpenURLOptionsKey: Any] = [:]) -> Bool {
        if let t = AppDelegate.target(for: url) { openWhenReady(t) }
        return ApplicationDelegateProxy.shared.application(app, open: url, options: options)
    }

    func application(_ application: UIApplication, continue userActivity: NSUserActivity, restorationHandler: @escaping ([UIUserActivityRestoring]?) -> Void) -> Bool {
        if userActivity.activityType == NSUserActivityTypeBrowsingWeb, let u = userActivity.webpageURL, let t = AppDelegate.target(for: u) {
            openWhenReady(t)
        }
        return ApplicationDelegateProxy.shared.application(application, continue: userActivity, restorationHandler: restorationHandler)
    }
}
