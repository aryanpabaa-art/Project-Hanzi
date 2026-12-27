import SwiftUI
import WebKit
#if os(macOS)
import AppKit
#else
import UIKit
#endif

@main
struct HanziApp: App {
    var body: some Scene {
        #if os(macOS)
        Window("Hanzi", id: "study") {
            StudyView().frame(minWidth: 390, minHeight: 520)
        }.defaultSize(width: 1240, height: 850)
        #else
        WindowGroup { StudyView().ignoresSafeArea(.container) }
        #endif
    }
}

@MainActor
final class StudyCoordinator: NSObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    private weak var browser: WKWebView?
    private var source: URL? { Bundle.main.url(forResource: "Hanzi", withExtension: "html") }
    func createView() -> WKWebView {
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .default()
        configuration.userContentController.add(self, name: "saveFile")
        #if os(iOS)
        configuration.allowsInlineMediaPlayback = true
        #endif
        let view = WKWebView(frame: .zero, configuration: configuration)
        view.navigationDelegate = self
        view.uiDelegate = self
        browser = view
        #if os(iOS)
        view.scrollView.contentInsetAdjustmentBehavior = .never
        #endif
        if let source {
            view.loadFileURL(source, allowingReadAccessTo: source)
        } else {
            view.loadHTMLString("<h2>Hanzi.html is missing from the app bundle. Rebuild with npm run offline.</h2>", baseURL: nil)
        }
        return view
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        if let source { webView.loadFileURL(source, allowingReadAccessTo: source) }
    }

    func webView(_ view: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { decisionHandler(.cancel); return }
        if url == source || url.absoluteString == "about:blank" { decisionHandler(.allow); return }
        if url.scheme == "https" && action.navigationType == .linkActivated {
            #if os(macOS)
            NSWorkspace.shared.open(url)
            #else
            UIApplication.shared.open(url)
            #endif
        }
        decisionHandler(.cancel)
    }

    func webView(_ view: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        #if os(macOS)
        let alert = NSAlert()
        alert.messageText = message
        alert.addButton(withTitle: "Continue")
        alert.addButton(withTitle: "Cancel")
        alert.buttons[1].keyEquivalent = "\u{1b}"
        guard let window = view.window else { completionHandler(false); return }
        alert.beginSheetModal(for: window) { reply in
            completionHandler(reply == .alertFirstButtonReturn)
        }
        #else
        guard let root = view.window?.rootViewController else { completionHandler(false); return }
        let alert = UIAlertController(title: "Hanzi", message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(false) })
        alert.addAction(UIAlertAction(title: "Continue", style: .destructive) { _ in completionHandler(true) })
        root.present(alert, animated: true)
        #endif
    }

    #if os(macOS)
    func webView(_ view: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        let panel = NSOpenPanel()
        panel.allowsMultipleSelection = parameters.allowsMultipleSelection
        panel.canChooseFiles = true
        panel.canChooseDirectories = false
        guard let window = view.window else { completionHandler(nil); return }
        panel.beginSheetModal(for: window) { reply in
            completionHandler(reply == .OK ? panel.urls : nil)
        }
    }
    #endif

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "saveFile", message.frameInfo.isMainFrame,
              let source, browser?.url == source,
              let input = message.body as? [String: String], let name = input["name"],
              ["hanzi.apkg", "hanzi-cards.json", "hanzi-backup.json"].contains(name),
              let payload = input["payload"], let data = Data(base64Encoded: payload) else { return }
        #if os(macOS)
        guard let window = browser?.window else { return }
        let panel = NSSavePanel()
        panel.nameFieldStringValue = name
        panel.beginSheetModal(for: window) { reply in
            guard reply == .OK, let target = panel.url else { return }
            do { try data.write(to: target, options: .atomic) }
            catch { NSAlert(error: error).beginSheetModal(for: window) }
        }
        #else
        do {
            guard let view = browser, let root = view.window?.rootViewController else { return }
            let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
            try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
            let file = folder.appendingPathComponent(name)
            try data.write(to: file, options: [.atomic, .completeFileProtection])
            let share = UIActivityViewController(activityItems: [file], applicationActivities: nil)
            share.popoverPresentationController?.sourceView = view
            share.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
            share.completionWithItemsHandler = { _,_,_,_ in try? FileManager.default.removeItem(at: folder) }
            root.present(share, animated: true)
        } catch {
            let alert = UIAlertController(title: "Export failed", message: error.localizedDescription, preferredStyle: .alert)
            alert.addAction(UIAlertAction(title: "OK", style: .default))
            browser?.window?.rootViewController?.present(alert, animated: true)
        }
        #endif
    }
}
#if os(macOS)
struct StudyView: NSViewRepresentable {
    func makeCoordinator() -> StudyCoordinator { StudyCoordinator() }
    func makeNSView(context: Context) -> WKWebView { context.coordinator.createView() }
    func updateNSView(_ view: WKWebView, context: Context) {}
}
#else
struct StudyView: UIViewRepresentable {
    func makeCoordinator() -> StudyCoordinator { StudyCoordinator() }
    func makeUIView(context: Context) -> WKWebView { context.coordinator.createView() }
    func updateUIView(_ view: WKWebView, context: Context) {}
}
#endif
