import AppKit
import Foundation

// Secure on-device input for the existing server-only verifier. No arguments or
// shell interpolation for the credential. The verifier saves only after success.
let app = NSApplication.shared
app.setActivationPolicy(.regular)
let mainMenu = NSMenu()
let item = NSMenuItem()
mainMenu.addItem(item)
let menu = NSMenu(title: "小芽")
menu.addItem(withTitle: "退出验证", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
item.submenu = menu
app.mainMenu = mainMenu
final class Delegate: NSObject, NSApplicationDelegate {
  func applicationDidFinishLaunching(_ notification: Notification) {
    DispatchQueue.main.async { self.present() }
  }
  func present() {
    let win = NSAlert()
    win.messageText = "小芽 · 验证百炼"
    win.informativeText = "北京地域 API Key 仅发送给阿里云百炼。使用合成记录校验 qwen-plus，成功后保存至小芽的本机私有目录。"
    let secret = NSSecureTextField(frame: NSRect(x: 0, y: 0, width: 350, height: 30))
    secret.placeholderString = "百炼 API Key"
    secret.setAccessibilityLabel("百炼 API Key")
    win.accessoryView = secret
    win.addButton(withTitle: "验证并保存")
    win.addButton(withTitle: "取消")
    win.window.initialFirstResponder = secret
    app.activate(ignoringOtherApps: true)
    guard win.runModal() == .alertFirstButtonReturn else { exit(2) }
    let key = Data(secret.stringValue.utf8)
    secret.stringValue = ""
    guard key.count > 12 && key.count < 520 else { exit(3) }
    let verify = Process()
    verify.executableURL = URL(fileURLWithPath: CommandLine.arguments[1])
    verify.currentDirectoryURL = URL(fileURLWithPath: CommandLine.arguments[2])
    verify.arguments = ["scripts/bailian.cjs", "--save"]
    let pipe = Pipe()
    verify.standardInput = pipe
    do { try verify.run() } catch { exit(4) }
    pipe.fileHandleForWriting.write(key)
    pipe.fileHandleForWriting.closeFile()
    verify.waitUntilExit()
    exit(verify.terminationStatus)

  }
}
let delegate = Delegate()
app.delegate = delegate
app.run()
