// من هذا اللاعب — iPhone app. The game is inside the app, so it opens at once;
// a newer copy found on hazzaz.ly/player is saved and used the next time the app opens.
import UIKit
import WebKit

@main
class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        window = UIWindow(frame: UIScreen.main.bounds)
        window?.backgroundColor = GameVC.green
        window?.rootViewController = GameVC()
        window?.makeKeyAndVisible()
        return true
    }
}

class GameVC: UIViewController, WKNavigationDelegate, WKUIDelegate {
    static let green = UIColor(red: 13/255, green: 59/255, blue: 44/255, alpha: 1)
    let home = URL(string: "https://hazzaz.ly/player/")!
    var web: WKWebView!

    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    var savedCopy: URL {
        let d = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true)
        return d.appendingPathComponent("game.html")
    }
    func bundled(_ name: String, _ ext: String) -> String? {
        guard let u = Bundle.main.url(forResource: name, withExtension: ext) else { return nil }
        return try? String(contentsOf: u, encoding: .utf8)
    }
    // 0 = not a complete copy of the game
    func version(_ html: String?) -> Int {
        guard let h = html, h.contains("const CLUBS="), h.contains("</html>"),
              let a = h.range(of: "name=\"app-version\" content=\"") else { return 0 }
        return Int(h[a.upperBound...].prefix { $0.isNumber }) ?? 0
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = GameVC.green
        let cfg = WKWebViewConfiguration()
        cfg.websiteDataStore = .default()
        var js = "window.__APP=1;"
        if let list = bundled("players", "txt"), list.hasPrefix("{") { js += "window.__PL=" + list + ";" }
        cfg.userContentController.addUserScript(WKUserScript(source: js, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        web = WKWebView(frame: view.bounds, configuration: cfg)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.navigationDelegate = self
        web.uiDelegate = self
        web.isOpaque = false
        web.backgroundColor = GameVC.green
        web.scrollView.backgroundColor = GameVC.green
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.keyboardDismissMode = .interactive
        view.addSubview(web)
        show()
        lookForNewer()
    }

    func show() {
        let own = bundled("index", "html"), saved = try? String(contentsOf: savedCopy, encoding: .utf8)
        web.loadHTMLString((version(saved) > version(own) ? saved : own) ?? "", baseURL: home)
    }

    func lookForNewer() {
        var r = URLRequest(url: home, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 30)
        r.httpMethod = "GET"
        URLSession.shared.dataTask(with: r) { [weak self] d, resp, _ in
            guard let self = self, let d = d, (resp as? HTTPURLResponse)?.statusCode == 200,
                  resp?.url?.host == self.home.host, let h = String(data: d, encoding: .utf8) else { return }
            DispatchQueue.main.async {
                let have = max(self.version(self.bundled("index", "html")), self.version(try? String(contentsOf: self.savedCopy, encoding: .utf8)))
                if self.version(h) > have { try? d.write(to: self.savedCopy, options: .atomic) }
            }
        }.resume()
    }

    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { show() }

    // links (the photo's source) open in Safari
    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if a.navigationType == .linkActivated, let u = a.request.url, u.scheme == "https" {
            UIApplication.shared.open(u)
            decisionHandler(.cancel)
            return
        }
        decisionHandler(.allow)
    }
    func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let u = a.request.url, u.scheme == "https" { UIApplication.shared.open(u) }
        return nil
    }
}
