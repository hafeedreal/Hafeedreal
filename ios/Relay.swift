// Hafeed Lwila — tiny local relay for the movie player.
// The player asks 127.0.0.1; every request (also each seek) goes to the original server address again,
// so short-lived links still work, and the old request is closed first (subscriptions that allow one device).
import Foundation
import Network

final class Relay: NSObject, URLSessionDataDelegate {
    static let shared = Relay()
    private let q = DispatchQueue(label: "hl.relay")
    private var listener: NWListener?
    private var ready = false
    private var port: UInt16 = 47123
    private var session: URLSession!
    private var conns: [Int: Link] = [:]
    private var current: Link?

    final class Link {
        let c: NWConnection
        var task: URLSessionDataTask?
        var head = Data()
        var pending = 0
        var suspended = false
        var sentHeader = false
        var isHead = false
        var closed = false
        init(_ c: NWConnection) { self.c = c }
    }

    func start() {
        if listener != nil { return }
        let oq = OperationQueue()
        oq.maxConcurrentOperationCount = 1
        oq.underlyingQueue = q
        let cfg = URLSessionConfiguration.default
        cfg.timeoutIntervalForRequest = 30
        cfg.requestCachePolicy = .reloadIgnoringLocalCacheData
        cfg.urlCache = nil
        session = URLSession(configuration: cfg, delegate: self, delegateQueue: oq)
        listen(on: port, tries: 5)
    }

    private func listen(on p: UInt16, tries: Int) {
        guard let np = NWEndpoint.Port(rawValue: p) else { return }
        let params = NWParameters.tcp
        params.allowLocalEndpointReuse = true
        params.requiredLocalEndpoint = NWEndpoint.hostPort(host: .ipv4(.loopback), port: np)
        guard let l = try? NWListener(using: params) else {
            if tries > 0 { listen(on: p + 1, tries: tries - 1) }
            return
        }
        listener = l
        l.newConnectionHandler = { [weak self] c in self?.accept(c) }
        l.stateUpdateHandler = { [weak self] st in
            guard let self = self else { return }
            switch st {
            case .ready: self.port = p; self.ready = true
            case .failed(_):
                self.ready = false; self.listener?.cancel(); self.listener = nil
                if tries > 0 { self.q.async { self.listen(on: p + 1, tries: tries - 1) } }
            default: break
            }
        }
        l.start(queue: q)
    }

    func url(for source: String) -> URL? {
        guard ready, source.hasPrefix("http") else { return nil }
        var comp = URLComponents()
        comp.scheme = "http"; comp.host = "127.0.0.1"; comp.port = Int(port); comp.path = "/v"
        comp.queryItems = [URLQueryItem(name: "u", value: source)]
        return comp.url
    }

    func stopAll() { q.async { for (_, l) in self.conns { self.close(l) }; self.conns = [:]; self.current = nil } }

    private func accept(_ c: NWConnection) {
        let l = Link(c)
        c.stateUpdateHandler = { [weak self] st in
            switch st {
            case .failed(_), .cancelled: self?.close(l)
            default: break
            }
        }
        c.start(queue: q)
        readHead(l)
    }

    private func readHead(_ l: Link) {
        l.c.receive(minimumIncompleteLength: 1, maximumLength: 16384) { [weak self] data, _, done, err in
            guard let self = self else { return }
            if let d = data { l.head.append(d) }
            if let r = l.head.range(of: Data("\r\n\r\n".utf8)) {
                self.handle(l, String(decoding: l.head.subdata(in: 0..<r.lowerBound), as: UTF8.self))
            } else if err != nil || done || l.head.count > 32768 {
                self.close(l)
            } else {
                self.readHead(l)
            }
        }
    }

    private func handle(_ l: Link, _ head: String) {
        let lines = head.components(separatedBy: "\r\n")
        let parts = (lines.first ?? "").components(separatedBy: " ")
        guard parts.count >= 2, let comp = URLComponents(string: "http://x" + parts[1]),
              let src = comp.queryItems?.first(where: { $0.name == "u" })?.value, let target = URL(string: src) else {
            reply(l, "HTTP/1.1 400 Bad Request\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"); return
        }
        l.isHead = parts[0].uppercased() == "HEAD"
        var req = URLRequest(url: target)
        req.setValue("HafeedLwila/3 (iPhone) VLC", forHTTPHeaderField: "User-Agent")
        for line in lines.dropFirst() {
            let kv = line.split(separator: ":", maxSplits: 1).map { String($0).trimmingCharacters(in: .whitespaces) }
            if kv.count == 2 && kv[0].lowercased() == "range" { req.setValue(kv[1], forHTTPHeaderField: "Range") }
        }
        // one server connection at a time: the newest request (a seek) closes the older one
        if let old = current, old !== l { close(old) }
        current = l
        let t = session.dataTask(with: req)
        l.task = t
        conns[t.taskIdentifier] = l
        t.resume()
    }

    private func reply(_ l: Link, _ s: String) {
        l.c.send(content: Data(s.utf8), contentContext: .finalMessage, isComplete: true, completion: .contentProcessed { _ in l.c.cancel() })
    }

    private func close(_ l: Link) {
        if l.closed { return }
        l.closed = true
        l.task?.cancel()
        if let t = l.task { conns[t.taskIdentifier] = nil }
        l.c.cancel()
        if current === l { current = nil }
    }

    func urlSession(_ s: URLSession, dataTask: URLSessionDataTask, didReceive response: URLResponse, completionHandler: @escaping (URLSession.ResponseDisposition) -> Void) {
        guard let l = conns[dataTask.taskIdentifier], !l.closed else { completionHandler(.cancel); return }
        let h = response as? HTTPURLResponse
        let code = h?.statusCode ?? 200
        var out = "HTTP/1.1 \(code) \(code == 206 ? "Partial Content" : (code == 200 ? "OK" : "Status"))\r\n"
        let ct = h?.value(forHTTPHeaderField: "Content-Type") ?? "video/mp4"
        out += "Content-Type: \(ct)\r\n"
        if let v = h?.value(forHTTPHeaderField: "Content-Length") { out += "Content-Length: \(v)\r\n" }
        if let v = h?.value(forHTTPHeaderField: "Content-Range") { out += "Content-Range: \(v)\r\n" }
        out += "Accept-Ranges: bytes\r\nConnection: close\r\n\r\n"
        l.sentHeader = true
        l.c.send(content: Data(out.utf8), completion: .contentProcessed { _ in })
        if l.isHead {
            completionHandler(.cancel)
            reply(l, "")
            return
        }
        completionHandler(.allow)
    }

    func urlSession(_ s: URLSession, dataTask: URLSessionDataTask, didReceive data: Data) {
        guard let l = conns[dataTask.taskIdentifier], !l.closed else { dataTask.cancel(); return }
        let n = data.count
        l.pending += n
        l.c.send(content: data, completion: .contentProcessed { [weak self] err in
            l.pending -= n
            if err != nil { self?.close(l); return }
            if l.suspended && l.pending < 1_000_000 { l.suspended = false; l.task?.resume() }
        })
        if !l.suspended && l.pending > 6_000_000 { l.suspended = true; dataTask.suspend() }
    }

    func urlSession(_ s: URLSession, task: URLSessionTask, didCompleteWithError error: Error?) {
        guard let l = conns[task.taskIdentifier] else { return }
        conns[task.taskIdentifier] = nil
        if l.closed { return }
        if !l.sentHeader {
            reply(l, "HTTP/1.1 502 Bad Gateway\r\nContent-Length: 0\r\nConnection: close\r\n\r\n")
        } else {
            l.c.send(content: nil, contentContext: .finalMessage, isComplete: true, completion: .contentProcessed { _ in l.c.cancel() })
        }
        if current === l { current = nil }
    }
}
