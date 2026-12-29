// Hafeed Lwila — full-screen movie player for iPhone/iPad, built on the VLC engine (plays MKV, AVI, Dolby, DTS, TrueHD, subtitles).
import UIKit
import MobileVLCKit

class PlayerVC: UIViewController {
    var source = ""
    var startMs = 0
    var titleText = ""
    var onClose: ((Int, Int, Bool) -> Void)?
    private var finished = false
    var onProgress: ((Int, Int) -> Void)?
    private var lastKeep = Date()

    private let mp = VLCMediaPlayer()
    private let stage = UIView()
    private let video = UIView()
    private let catcher = UIView()
    private let overlay = UIView()
    private let spinner = UIActivityIndicatorView(style: .large)
    private let playBtn = UIButton(type: .system)
    private let slider = UISlider()
    private let curLbl = UILabel()
    private let durLbl = UILabel()
    private let msgLbl = UILabel()
    private var timer: Timer?
    private var hideAt = Date()
    private var dragging = false
    private var closed = false
    private var lastMs = 0
    private var lenMs = 0
    private var userPaused = false
    private var lastMove = Date()
    private var lastSeen = -1
    private let gold = UIColor(red: 0.95, green: 0.73, blue: 0.2, alpha: 1)

    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .landscape }
    override var preferredInterfaceOrientationForPresentation: UIInterfaceOrientation { .landscapeRight }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        if startedPlay { return }
        startedPlay = true
        let relayed = Relay.shared.url(for: source)
        usingRelay = relayed != nil
        open(relayed ?? URL(string: source), from: startMs)
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black
        // the picture lives in its own box under everything; the VLC engine may add its own view there,
        // and a clear "touch layer" above it always gets the taps
        stage.frame = view.bounds
        stage.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        stage.isUserInteractionEnabled = false
        stage.backgroundColor = .black
        view.addSubview(stage)
        video.backgroundColor = .black
        video.frame = stage.bounds
        video.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        video.isUserInteractionEnabled = false
        stage.addSubview(video)
        catcher.frame = view.bounds
        catcher.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        catcher.backgroundColor = .clear
        view.addSubview(catcher)

        spinner.color = gold
        spinner.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(spinner)
        spinner.startAnimating()

        msgLbl.textColor = .white
        msgLbl.font = .boldSystemFont(ofSize: 18)
        msgLbl.textAlignment = .center
        msgLbl.numberOfLines = 0
        msgLbl.isHidden = true
        msgLbl.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(msgLbl)

        buildOverlay()
        NSLayoutConstraint.activate([
            spinner.centerXAnchor.constraint(equalTo: view.centerXAnchor),
            spinner.centerYAnchor.constraint(equalTo: view.centerYAnchor),
            msgLbl.centerXAnchor.constraint(equalTo: view.centerXAnchor),
            msgLbl.centerYAnchor.constraint(equalTo: view.centerYAnchor, constant: 60),
            msgLbl.widthAnchor.constraint(lessThanOrEqualTo: view.widthAnchor, multiplier: 0.8)
        ])
        catcher.addGestureRecognizer(UITapGestureRecognizer(target: self, action: #selector(showTap)))
        let hideTap = UITapGestureRecognizer(target: self, action: #selector(hideTap(_:)))
        hideTap.cancelsTouchesInView = false
        overlay.addGestureRecognizer(hideTap)
        for v in [catcher, overlay] {
            let swipe = UISwipeGestureRecognizer(target: self, action: #selector(closeTapped))
            swipe.direction = .down
            v.addGestureRecognizer(swipe)
        }

        mp.drawable = video
        dbg.textColor = UIColor(white: 1, alpha: 0.45)
        dbg.font = .monospacedDigitSystemFont(ofSize: 10, weight: .regular)
        dbg.translatesAutoresizingMaskIntoConstraints = false
        overlay.addSubview(dbg)
        NSLayoutConstraint.activate([
            dbg.leftAnchor.constraint(equalTo: overlay.safeAreaLayoutGuide.leftAnchor, constant: 20),
            dbg.topAnchor.constraint(equalTo: overlay.safeAreaLayoutGuide.topAnchor, constant: 62)
        ])
        timer = Timer.scheduledTimer(withTimeInterval: 0.5, repeats: true) { [weak self] _ in
            guard let self = self else { return }
            self.beats += 1
            let b = Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? "?"
            self.dbg.text = "b\(b) • \(self.beats / 2)s • \(self.lastState) • \(self.lastMs / 1000)s • \(self.usingRelay ? "R" : "D")\(self.reading ? "…" : "")"
            self.tick()
        }
        showOverlay()
        // leaving the app in any way: keep the position first
        for n in [UIApplication.willResignActiveNotification, UIApplication.didEnterBackgroundNotification, UIApplication.willTerminateNotification] {
            NotificationCenter.default.addObserver(self, selector: #selector(keepNow), name: n, object: nil)
        }
    }

    @objc private func keepNow() {
        if closed || lastMs < 1000 { return }
        lastKeep = Date()
        onProgress?(lastMs, lenMs)
    }

    // every call into the VLC engine runs here, never on the screen's thread (VLC also waits for the screen while it draws)
    private let vq = DispatchQueue(label: "hl.vlc")
    private var reading = false
    private var playing = false
    private var seekedStart = false
    private let dbg = UILabel()
    private var beats = 0
    private var lastState = "-"
    private var startedPlay = false
    private var usingRelay = false
    private var retried = false
    private let started = Date()

    private func open(_ url: URL?, from ms: Int) {
        guard let u = url else { return }
        let m = VLCMedia(url: u)
        m.addOption(":network-caching=4000")
        m.addOption(":http-reconnect")
        if ms > 0 { m.addOption(":start-time=\(Double(ms) / 1000.0)") }
        let p = mp
        vq.async { p.media = m; p.play() }
    }

    private func button(_ title: String, size: CGFloat, action: Selector) -> UIButton {
        let b = UIButton(type: .system)
        b.setTitle(title, for: .normal)
        b.titleLabel?.font = .boldSystemFont(ofSize: size)
        b.tintColor = .white
        b.setTitleColor(.white, for: .normal)
        b.addTarget(self, action: action, for: .touchUpInside)
        b.translatesAutoresizingMaskIntoConstraints = false
        return b
    }

    private func buildOverlay() {
        overlay.frame = view.bounds
        overlay.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        overlay.backgroundColor = UIColor(white: 0, alpha: 0.45)
        view.addSubview(overlay)

        let close = button("✕", size: 26, action: #selector(closeTapped))
        let title = UILabel()
        title.text = titleText
        title.textColor = .white
        title.font = .boldSystemFont(ofSize: 18)
        title.textAlignment = .right
        title.translatesAutoresizingMaskIntoConstraints = false
        let back = button("⟲ 10", size: 22, action: #selector(back10))
        let fwd = button("10 ⟳", size: 22, action: #selector(fwd10))
        playBtn.setTitle("❚❚", for: .normal)
        playBtn.titleLabel?.font = .boldSystemFont(ofSize: 34)
        playBtn.setTitleColor(.black, for: .normal)
        playBtn.backgroundColor = gold
        playBtn.layer.cornerRadius = 36
        playBtn.addTarget(self, action: #selector(togglePlay), for: .touchUpInside)
        playBtn.translatesAutoresizingMaskIntoConstraints = false
        let tracks = button("الصوت والترجمة", size: 15, action: #selector(showTracks))
        tracks.layer.borderColor = UIColor(white: 1, alpha: 0.5).cgColor
        tracks.layer.borderWidth = 1
        tracks.layer.cornerRadius = 16
        tracks.contentEdgeInsets = UIEdgeInsets(top: 6, left: 14, bottom: 6, right: 14)

        slider.semanticContentAttribute = .forceLeftToRight
        slider.minimumTrackTintColor = gold
        slider.maximumTrackTintColor = UIColor(white: 1, alpha: 0.3)
        slider.thumbTintColor = gold
        slider.translatesAutoresizingMaskIntoConstraints = false
        slider.addTarget(self, action: #selector(sliderDown), for: .touchDown)
        slider.addTarget(self, action: #selector(sliderMove), for: .valueChanged)
        slider.addTarget(self, action: #selector(sliderUp), for: [.touchUpInside, .touchUpOutside, .touchCancel])
        for l in [curLbl, durLbl] {
            l.textColor = .white
            l.font = .monospacedDigitSystemFont(ofSize: 14, weight: .bold)
            l.text = "0:00"
            l.translatesAutoresizingMaskIntoConstraints = false
        }
        [close, title, back, fwd, playBtn, tracks, slider, curLbl, durLbl].forEach { overlay.addSubview($0) }
        let g = overlay.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            close.topAnchor.constraint(equalTo: g.topAnchor, constant: 10),
            close.leftAnchor.constraint(equalTo: g.leftAnchor, constant: 16),
            close.widthAnchor.constraint(equalToConstant: 48), close.heightAnchor.constraint(equalToConstant: 48),
            title.centerYAnchor.constraint(equalTo: close.centerYAnchor),
            title.rightAnchor.constraint(equalTo: g.rightAnchor, constant: -20),
            title.leftAnchor.constraint(equalTo: close.rightAnchor, constant: 16),
            playBtn.centerXAnchor.constraint(equalTo: overlay.centerXAnchor),
            playBtn.centerYAnchor.constraint(equalTo: overlay.centerYAnchor),
            playBtn.widthAnchor.constraint(equalToConstant: 72), playBtn.heightAnchor.constraint(equalToConstant: 72),
            back.centerYAnchor.constraint(equalTo: playBtn.centerYAnchor),
            back.rightAnchor.constraint(equalTo: playBtn.leftAnchor, constant: -50),
            fwd.centerYAnchor.constraint(equalTo: playBtn.centerYAnchor),
            fwd.leftAnchor.constraint(equalTo: playBtn.rightAnchor, constant: 50),
            curLbl.leftAnchor.constraint(equalTo: g.leftAnchor, constant: 20),
            curLbl.bottomAnchor.constraint(equalTo: g.bottomAnchor, constant: -18),
            durLbl.rightAnchor.constraint(equalTo: g.rightAnchor, constant: -20),
            durLbl.centerYAnchor.constraint(equalTo: curLbl.centerYAnchor),
            slider.leftAnchor.constraint(equalTo: curLbl.rightAnchor, constant: 12),
            slider.rightAnchor.constraint(equalTo: durLbl.leftAnchor, constant: -12),
            slider.centerYAnchor.constraint(equalTo: curLbl.centerYAnchor),
            tracks.bottomAnchor.constraint(equalTo: slider.topAnchor, constant: -14),
            tracks.rightAnchor.constraint(equalTo: g.rightAnchor, constant: -20)
        ])
    }

    private func fmt(_ ms: Int) -> String {
        let s = max(0, ms / 1000), h = s / 3600, m = (s % 3600) / 60, ss = s % 60
        return h > 0 ? String(format: "%d:%02d:%02d", h, m, ss) : String(format: "%d:%02d", m, ss)
    }

    private func tick() {
        if reading || closed { return }
        reading = true
        let p = mp
        vq.async {
            let st = p.state
            let t = Int(p.time.intValue)
            let len = Int(p.media?.length.intValue ?? 0)
            let pl = p.isPlaying
            DispatchQueue.main.async { self.reading = false; self.update(st, t, len, pl) }
        }
    }

    private func update(_ st: VLCMediaPlayerState, _ t: Int, _ len: Int, _ pl: Bool) {
        if closed { return }
        keepOnTop()
        lastState = ["stopped", "opening", "buffering", "ended", "error", "playing", "paused", "esAdded"][min(7, max(0, st.rawValue))]
        playing = pl
        if t > 0 { lastMs = t }
        if len > 0 { lenMs = len }
        // every 5 seconds, so the place is never lost
        if pl && (seekedStart || startMs == 0) && Date().timeIntervalSince(lastKeep) > 5 { keepNow() }
        // keep watching from where you stopped (if the engine ignored the start time)
        if pl && !seekedStart {
            seekedStart = true
            if startMs > 5000 && t < startMs - 5000 { seek(to: startMs) }
        }
        if pl || st == .paused { spinner.stopAnimating() } else if st == .opening || st == .buffering { spinner.startAnimating() }
        if st == .error {
            spinner.stopAnimating()
            msgLbl.text = "الفيلم ما اشتغلش — ممكن السيرفر واقف، جرّب مرة تانية"
            msgLbl.isHidden = false
        }
        if st == .ended { finished = true; closeTapped(); return }
        // nothing came through the relay: try the server address directly, once
        if usingRelay && !retried && lastMs == 0 && Date().timeIntervalSince(started) > 12 {
            retried = true; usingRelay = false
            Relay.shared.stopAll()
            let p = mp, src = source, from = startMs
            vq.async {
                p.stop()
                DispatchQueue.main.async { if !self.closed { self.open(URL(string: src), from: from) } }
            }
            return
        }
        if t != lastSeen { lastSeen = t; lastMove = Date(); if msgLbl.text?.hasPrefix("السيرفر") == true { msgLbl.isHidden = true } }
        else if !userPaused && st != .error && Date().timeIntervalSince(lastMove) > 15 {
            msgLbl.text = "السيرفر وقف يبعت في الفيلم — اضغط ✕ وعاود افتحه"
            msgLbl.isHidden = false
        }
        playBtn.setTitle(pl ? "❚❚" : "▶", for: .normal)
        if !dragging {
            curLbl.text = fmt(lastMs)
            durLbl.text = fmt(lenMs)
            slider.value = lenMs > 0 ? Float(lastMs) / Float(lenMs) : 0
        }
        if !overlay.isHidden && !dragging && !userPaused && Date() > hideAt {
            UIView.animate(withDuration: 0.25, animations: { self.overlay.alpha = 0 }) { _ in if self.overlay.alpha == 0 { self.overlay.isHidden = true } }
        }
    }

    private func showOverlay() {
        keepOnTop()
        overlay.isHidden = false
        overlay.alpha = 1
        hideAt = Date().addingTimeInterval(4)
    }

    @objc private func showTap() { showOverlay() }
    @objc private func hideTap(_ g: UITapGestureRecognizer) {
        let p = g.location(in: overlay)
        if let hit = overlay.hitTest(p, with: nil), hit !== overlay { return }
        overlay.isHidden = true
    }

    // keep the touch layer and the controls above anything the VLC engine puts on the screen
    private func keepOnTop() {
        for v in [catcher, spinner, msgLbl, overlay] as [UIView] { view.bringSubviewToFront(v) }
    }

    @objc private func togglePlay() {
        let p = mp
        if playing { userPaused = true; playing = false; vq.async { p.pause() } } else { userPaused = false; playing = true; vq.async { p.play() } }
        playBtn.setTitle(playing ? "❚❚" : "▶", for: .normal)
        showOverlay()
    }
    @objc private func back10() { seek(to: lastMs - 10000) }
    @objc private func fwd10() { seek(to: lastMs + 10000) }

    private func seek(to ms: Int) {
        var v = max(0, ms)
        if lenMs > 0 { v = min(v, lenMs - 1000) }
        let p = mp, tv = VLCTime(int: Int32(v))
        vq.async { p.time = tv }
        lastMs = v
        showOverlay()
    }

    @objc private func sliderDown() { dragging = true; showOverlay() }
    @objc private func sliderMove() {
        curLbl.text = fmt(Int(Float(lenMs) * slider.value))
        hideAt = Date().addingTimeInterval(4)
    }
    @objc private func sliderUp() {
        dragging = false
        if lenMs > 0 { seek(to: Int(Float(lenMs) * slider.value)) }
    }

    @objc private func showTracks() {
        let p = mp
        vq.async {
            let an = (p.audioTrackNames as? [String]) ?? [], ai = (p.audioTrackIndexes as? [NSNumber]) ?? []
            let sn = (p.videoSubTitlesNames as? [String]) ?? [], si = (p.videoSubTitlesIndexes as? [NSNumber]) ?? []
            let ca = p.currentAudioTrackIndex, cs = p.currentVideoSubTitleIndex
            DispatchQueue.main.async { self.presentTracks(an, ai, sn, si, ca, cs) }
        }
        showOverlay()
    }

    private func presentTracks(_ an: [String], _ ai: [NSNumber], _ sn: [String], _ si: [NSNumber], _ ca: Int32, _ cs: Int32) {
        if closed { return }
        let p = mp
        let a = UIAlertController(title: "الصوت والترجمة", message: nil, preferredStyle: .actionSheet)
        for (i, n) in an.enumerated() where i < ai.count {
            let idx = ai[i].int32Value
            if idx < 0 { continue }
            a.addAction(UIAlertAction(title: "🔊 " + n + (idx == ca ? " ✓" : ""), style: .default) { _ in self.vq.async { p.currentAudioTrackIndex = idx } })
        }
        for (i, n) in sn.enumerated() where i < si.count {
            let idx = si[i].int32Value
            let name = idx < 0 ? "بلا ترجمة" : n
            a.addAction(UIAlertAction(title: "💬 " + name + (idx == cs ? " ✓" : ""), style: .default) { _ in self.vq.async { p.currentVideoSubTitleIndex = idx } })
        }
        a.addAction(UIAlertAction(title: "رجوع", style: .cancel, handler: nil))
        if let pop = a.popoverPresentationController { pop.sourceView = view; pop.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.maxY - 60, width: 1, height: 1) }
        present(a, animated: true)
    }

    @objc private func closeTapped() {
        if closed { return }
        closed = true
        timer?.invalidate()
        let pos = lastMs, dur = lenMs
        let p = mp
        Relay.shared.stopAll()
        vq.async { p.stop() }
        dismiss(animated: true) { self.onClose?(pos, dur, self.finished) }
    }
}
