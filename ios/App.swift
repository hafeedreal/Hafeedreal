// Hafeed Lwila IPTV — iPhone / iPad app: a full-screen web view around the same app used on LG, Samsung and Android.
import UIKit
import WebKit

@main
class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        window = UIWindow(frame: UIScreen.main.bounds)
        window?.backgroundColor = .black
        window?.rootViewController = WebVC()
        window?.makeKeyAndVisible()
        return true
    }
}

class WebVC: UIViewController, WKScriptMessageHandler, WKNavigationDelegate, WKUIDelegate {
    var web: WKWebView!

    override func loadView() {
        let cfg = WKWebViewConfiguration()
        cfg.allowsInlineMediaPlayback = true
        cfg.mediaTypesRequiringUserActionForPlayback = []
        cfg.preferences.setValue(true, forKey: "allowFileAccessFromFileURLs")
        cfg.setValue(true, forKey: "allowUniversalAccessFromFileURLs")
        cfg.userContentController.add(self, name: "hlnet")
        cfg.userContentController.add(self, name: "hlplay")
        web = WKWebView(frame: .zero, configuration: cfg)
        web.isOpaque = false
        web.backgroundColor = .black
        web.scrollView.backgroundColor = .black
        web.scrollView.isScrollEnabled = false
        web.scrollView.bounces = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.navigationDelegate = self
        web.uiDelegate = self
        view = web
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        if let dir = Bundle.main.url(forResource: "web", withExtension: nil) {
            web.loadFileURL(dir.appendingPathComponent("index.html"), allowingReadAccessTo: dir)
        }
        UIApplication.shared.isIdleTimerDisabled = true
        Relay.shared.start()
    }

    // movies open in the app's own player (VLC engine inside the app: MKV, Dolby, DTS...)
    func openPlayer(_ d: [String: Any]) {
        guard let us = d["u"] as? String, !us.isEmpty else { return }
        let vc = PlayerVC()
        vc.source = us
        vc.startMs = (d["p"] as? NSNumber)?.intValue ?? 0
        vc.titleText = (d["t"] as? String) ?? ""
        vc.onClose = { [weak self] pos, dur, end in
            self?.web.evaluateJavaScript("window.HL&&HL.player&&HL.player.nativeDone&&HL.player.nativeDone(\(pos),\(dur),\(end))", completionHandler: nil)
        }
        vc.onProgress = { [weak self] pos, dur in
            UserDefaults.standard.set(["u": us, "p": pos, "d": dur, "t": Date().timeIntervalSince1970 * 1000], forKey: "hlpos")
            self?.call("nativeProgress", [us, pos, dur])
        }
        vc.modalPresentationStyle = .fullScreen
        present(vc, animated: true)
    }

    private func call(_ fn: String, _ args: [Any]) {
        guard let d = try? JSONSerialization.data(withJSONObject: args), let s = String(data: d, encoding: .utf8) else { return }
        web.evaluateJavaScript("window.HL&&HL.player&&HL.player.\(fn)&&HL.player.\(fn).apply(null,\(s))", completionHandler: nil)
    }

    // the app was closed while watching: put back the last place the player wrote
    func webView(_ w: WKWebView, didFinish navigation: WKNavigation!) {
        guard let k = UserDefaults.standard.dictionary(forKey: "hlpos"), let u = k["u"] as? String else { return }
        call("nativeRestore", [u, k["p"] as? Int ?? 0, k["d"] as? Int ?? 0, k["t"] as? Double ?? 0])
    }

    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .allButUpsideDown }

    // network requests from the page go through the app (no browser limits on IPTV servers)
    func userContentController(_ uc: WKUserContentController, didReceive message: WKScriptMessage) {
        if message.name == "hlplay" { if let d = message.body as? [String: Any] { openPlayer(d) }; return }
        guard let d = message.body as? [String: Any], let id = d["id"] as? String,
              let us = d["url"] as? String, let url = URL(string: us) else { return }
        var req = URLRequest(url: url)
        req.httpMethod = (d["method"] as? String) ?? "GET"
        req.timeoutInterval = (d["timeout"] as? Double) ?? 25
        if let h = d["headers"] as? [String: Any] { for (k, v) in h { req.setValue("\(v)", forHTTPHeaderField: k) } }
        if let b = d["body"] as? String, !b.isEmpty { req.httpBody = b.data(using: .utf8) }
        URLSession.shared.dataTask(with: req) { data, resp, err in
            let status = err == nil ? ((resp as? HTTPURLResponse)?.statusCode ?? 0) : 0
            var text = ""
            if let data = data { text = String(data: data, encoding: .utf8) ?? String(data: data, encoding: .isoLatin1) ?? "" }
            let payload: [Any] = [id, status, text]
            guard let json = try? JSONSerialization.data(withJSONObject: payload),
                  let js = String(data: json, encoding: .utf8) else { return }
            DispatchQueue.main.async { self.web.evaluateJavaScript("HL._netcb.apply(null," + js + ")", completionHandler: nil) }
        }.resume()
    }

    // links that leave the app (WhatsApp, websites) open outside; hl:exit does nothing on iPhone
    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if let u = a.request.url, let s = u.scheme?.lowercased(), s != "file", s != "about", s != "blob", s != "data" {
            if s != "hl" { UIApplication.shared.open(u) }
            decisionHandler(.cancel); return
        }
        decisionHandler(.allow)
    }

    func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let u = a.request.url { UIApplication.shared.open(u) }
        return nil
    }
}
