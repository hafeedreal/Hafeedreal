// محل الهزاز — iPhone app for the shop system: the live website inside the app, so the app and the site always show the same data.
import UIKit
import WebKit

@main
class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        window = UIWindow(frame: UIScreen.main.bounds)
        window?.backgroundColor = UIColor(red: 0.06, green: 0.106, blue: 0.176, alpha: 1)
        window?.rootViewController = ShopVC()
        window?.makeKeyAndVisible()
        return true
    }
}

class ShopVC: UIViewController, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    let home = URL(string: "https://app.hazzaz.ly/?app=ios")!
    // the first address still works; used on its own if the new domain cannot be found
    let backup = URL(string: "https://hazzaz-repairs.pages.dev/?app=ios")!
    let hosts: Set<String> = ["app.hazzaz.ly", "hazzaz-repairs.pages.dev"]
    var triedBackup = false
    var web: WKWebView!
    let offline = UIView()
    let navy = UIColor(red: 0.06, green: 0.106, blue: 0.176, alpha: 1)
    var dlFile: URL?

    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = navy
        let cfg = WKWebViewConfiguration()
        cfg.websiteDataStore = .default()
        cfg.allowsInlineMediaPlayback = true
        web = WKWebView(frame: .zero, configuration: cfg)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsBackForwardNavigationGestures = true
        web.backgroundColor = UIColor(red: 0.953, green: 0.961, blue: 0.976, alpha: 1)
        web.isOpaque = false
        web.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(web)
        NSLayoutConstraint.activate([
            web.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            web.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            web.leftAnchor.constraint(equalTo: view.leftAnchor),
            web.rightAnchor.constraint(equalTo: view.rightAnchor)
        ])
        let rc = UIRefreshControl()
        rc.tintColor = .gray
        rc.addTarget(self, action: #selector(pull(_:)), for: .valueChanged)
        web.scrollView.refreshControl = rc
        buildOffline()
        web.load(URLRequest(url: home))
    }

    @objc func pull(_ rc: UIRefreshControl) {
        if web.url == nil { web.load(URLRequest(url: home)) } else { web.reload() }
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) { rc.endRefreshing() }
    }

    func buildOffline() {
        offline.backgroundColor = navy
        offline.isHidden = true
        offline.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(offline)
        let lbl = UILabel()
        lbl.text = "ما فيش اتصال بالنت\nتأكد من النت واضغط عاود"
        lbl.numberOfLines = 0
        lbl.textAlignment = .center
        lbl.textColor = .white
        lbl.font = .boldSystemFont(ofSize: 19)
        let btn = UIButton(type: .system)
        btn.setTitle("عاود", for: .normal)
        btn.titleLabel?.font = .boldSystemFont(ofSize: 18)
        btn.setTitleColor(navy, for: .normal)
        btn.backgroundColor = UIColor(red: 0.95, green: 0.71, blue: 0.17, alpha: 1)
        btn.layer.cornerRadius = 22
        btn.addTarget(self, action: #selector(retry), for: .touchUpInside)
        let st = UIStackView(arrangedSubviews: [lbl, btn])
        st.axis = .vertical; st.spacing = 22; st.alignment = .center
        st.translatesAutoresizingMaskIntoConstraints = false
        offline.addSubview(st)
        NSLayoutConstraint.activate([
            offline.topAnchor.constraint(equalTo: view.topAnchor), offline.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            offline.leftAnchor.constraint(equalTo: view.leftAnchor), offline.rightAnchor.constraint(equalTo: view.rightAnchor),
            st.centerXAnchor.constraint(equalTo: offline.centerXAnchor), st.centerYAnchor.constraint(equalTo: offline.centerYAnchor),
            btn.widthAnchor.constraint(equalToConstant: 160), btn.heightAnchor.constraint(equalToConstant: 46)
        ])
    }

    @objc func retry() { offline.isHidden = true; triedBackup = false; web.load(URLRequest(url: web.url ?? home)) }

    func webView(_ w: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError error: Error) {
        let e = error as NSError
        if e.code == NSURLErrorCancelled || e.code == 102 { return }
        let failed = (e.userInfo[NSURLErrorFailingURLErrorKey] as? URL)?.host
        let domainProblem = [NSURLErrorCannotFindHost, NSURLErrorDNSLookupFailed, NSURLErrorCannotConnectToHost, NSURLErrorSecureConnectionFailed, NSURLErrorServerCertificateUntrusted, NSURLErrorServerCertificateHasBadDate].contains(e.code)
        if domainProblem && failed == home.host && !triedBackup {
            triedBackup = true
            w.load(URLRequest(url: backup))
            return
        }
        offline.isHidden = false
    }
    func webView(_ w: WKWebView, didFinish n: WKNavigation!) { offline.isHidden = true }
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { w.reload() }

    // the system's own pages stay in the app; WhatsApp, phone calls and other sites open outside
    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if #available(iOS 14.5, *), a.shouldPerformDownload { decisionHandler(.download); return }
        guard let u = a.request.url, let s = u.scheme?.lowercased() else { decisionHandler(.allow); return }
        if s == "blob" || s == "data" || s == "about" { decisionHandler(.allow); return }
        if (s == "http" || s == "https") && (hosts.contains(u.host ?? "") || a.targetFrame?.isMainFrame == false) { decisionHandler(.allow); return }
        UIApplication.shared.open(u)
        decisionHandler(.cancel)
    }

    func webView(_ w: WKWebView, decidePolicyFor r: WKNavigationResponse, decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        if #available(iOS 14.5, *), !r.canShowMIMEType { decisionHandler(.download); return }
        decisionHandler(.allow)
    }

    func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let u = a.request.url {
            if hosts.contains(u.host ?? "") { w.load(a.request) } else { UIApplication.shared.open(u) }
        }
        return nil
    }

    // backups and receipts downloaded from the system: save, then the share sheet (Files, WhatsApp...)
    @available(iOS 14.5, *)
    func webView(_ w: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }
    @available(iOS 14.5, *)
    func webView(_ w: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) { download.delegate = self }
    @available(iOS 14.5, *)
    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        let f = dir.appendingPathComponent(suggestedFilename.isEmpty ? "file" : suggestedFilename)
        dlFile = f
        completionHandler(f)
    }
    @available(iOS 14.5, *)
    func downloadDidFinish(_ download: WKDownload) {
        guard let f = dlFile else { return }
        let vc = UIActivityViewController(activityItems: [f], applicationActivities: nil)
        if let p = vc.popoverPresentationController { p.sourceView = view; p.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1) }
        present(vc, animated: true)
    }
    @available(iOS 14.5, *)
    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {}

    // the system's questions (confirm delete, PIN, messages)
    func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let a = UIAlertController(title: nil, message: m, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "تمام", style: .default) { _ in completionHandler() })
        present(a, animated: true)
    }
    func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let a = UIAlertController(title: nil, message: m, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "لا", style: .cancel) { _ in completionHandler(false) })
        a.addAction(UIAlertAction(title: "نعم", style: .default) { _ in completionHandler(true) })
        present(a, animated: true)
    }
    func webView(_ w: WKWebView, runJavaScriptTextInputPanelWithPrompt p: String, defaultText: String?, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        let a = UIAlertController(title: nil, message: p, preferredStyle: .alert)
        a.addTextField { t in t.text = defaultText; t.keyboardType = .numberPad; t.isSecureTextEntry = p.contains("PIN") || p.contains("رمز") || p.contains("كود") }
        a.addAction(UIAlertAction(title: "رجوع", style: .cancel) { _ in completionHandler(nil) })
        a.addAction(UIAlertAction(title: "تمام", style: .default) { _ in completionHandler(a.textFields?.first?.text) })
        present(a, animated: true)
    }
}
