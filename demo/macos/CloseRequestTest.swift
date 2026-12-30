// Test the native Close command without showing the window.
// From the repository root, after swift build
// swiftc macos/OsmiumWindows.swift demo/macos/CloseRequestTest.swift -o .build/close-request-test
// .build/close-request-test
import Cocoa

@MainActor
private final class CloseDelegate: NSObject, NSWindowDelegate {
    var allowsClose = false
    var questions = 0

    func windowShouldClose(_ sender: NSWindow) -> Bool {
        questions += 1
        return allowsClose
    }
}

@main
struct CloseRequestTest {
    @MainActor
    static func main() {
        NSApplication.shared.setActivationPolicy(.prohibited)
        let window = OsmiumWindow(contentRect: .zero, styleMask: .borderless,
                                  backing: .buffered, defer: true)
        window.isReleasedWhenClosed = false
        let delegate = CloseDelegate()
        window.delegate = delegate
        var requests = 0
        window.closeRequest = { requests += 1 }

        window.performClose(nil)
        print("Vetoed: delegate calls \(delegate.questions), page requests \(requests)")
        let vetoWorked = delegate.questions == 1 && requests == 0

        delegate.allowsClose = true
        window.performClose(nil)
        print("Allowed: delegate calls \(delegate.questions), page requests \(requests)")
        guard vetoWorked, delegate.questions == 2, requests == 1 else { exit(1) }
    }
}
