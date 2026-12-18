"""Browser acceptance for the actual localhost launcher, including session setup."""
import os
import shutil
import subprocess
import tempfile
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def exercise(browser, url, width):
    context = browser.new_context(
        viewport={"width": width, "height": 850},
        has_touch=width < 800,
        reduced_motion="reduce",
    )
    if width == 320:
        context.add_init_script("window.showSaveFilePicker = undefined")
    if width == 1440:
        context.add_init_script("""window.showSaveFilePicker = async () => ({
          name: 'fixture.txt',
          createWritable: async () => ({
            write: async text => {window.stagedText=text},
            close: async () => {window.savedText=window.stagedText},
            abort: async () => {window.stagedText=null}
          }),
          getFile: async () => new File([window.savedText], 'fixture.txt')
        })""")
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("dialog", lambda dialog: dialog.accept())
    page.set_default_timeout(8000)

    def fits():
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width

    def visit(name):
        if width <= 900:
            page.locator("#menu").click()
        page.locator(f'nav button[data-id="{name}"]').click()
        expect(page.locator("#title")).to_have_text(name)
        fits()

    def send(text):
        expect(page.locator("#goal")).to_be_visible()
        page.locator("#goal").fill(text)
        page.locator("#send").click()
        expect(page.locator("#goal")).to_have_value("")

    film_requests = []
    page.on("request", lambda req: film_requests.append(req.method) if req.url.endswith("/after-dark.mp4") else None)
    if width == 320:
        # Pasting the printed private link into an open locked tab is a fragment navigation.
        page.goto(url.split("#")[0] + "tour")
        expect(page.locator("#lockText")).to_contain_text("private")
    page.goto(url)
    expect(page.locator("#goal")).to_be_visible()
    assert "#" not in page.url
    assert not film_requests
    if width in (320, 1440):
        player = page.locator("#movie")
        page.locator("#filmOpen").click()
        expect(page.locator("#film")).to_be_visible()
        page.wait_for_function("() => document.querySelector('#movie').currentTime > 0")
        assert film_requests and player.evaluate("v => Math.abs(v.duration-40)<0.1 && v.videoHeight>v.videoWidth")
        player.evaluate("v => {v.textTracks[0].mode='showing'; v.currentTime=25}")
        page.wait_for_function("""() => {
          const v=document.querySelector('#movie')
          return v.currentTime>=25 && !v.seeking && v.textTracks[0].cues?.length>5
        }""")
        fits()
        page.keyboard.press("Escape")
        expect(page.locator("#film")).to_be_hidden()
        page.wait_for_function("() => document.querySelector('#movie').paused")
        expect(page.locator("#filmOpen")).to_be_focused()
        if width == 1440:
            page.locator("#filmOpen").click()
            with page.expect_download() as saved:
                page.get_by_role("link", name="Download film").click()
            assert saved.value.suggested_filename == "NotX-After-Dark.mp4"
            assert saved.value.path().stat().st_size == Path("assets/film/after-dark.mp4").stat().st_size
            page.locator("#filmClose").click()
    if width <= 900:
        page.locator("#menu").click()
        expect(page.locator("#new")).to_be_focused()
        page.keyboard.press("Escape")
        expect(page.locator("#menu")).to_be_focused()
    if width == 390:
        # A stale invalid repeat count must not block a one-time or immediate run.
        page.locator("#goal").fill("/calc 1 + 1")
        page.locator("#timer").click()
        page.locator("#repeat").select_option("daily")
        count = page.locator("#count")
        expect(count).to_be_enabled()
        count.fill("1")
        assert not count.evaluate("(input) => input.checkValidity()")
        page.locator("#repeat").select_option("")
        expect(count).to_be_disabled()
        assert page.locator("#composer").evaluate("(form) => form.checkValidity()")
        page.locator("#repeat").select_option("daily")
        expect(count).to_be_enabled()
        page.locator("#timer").click()
        expect(count).to_be_disabled()
        assert page.locator("#composer").evaluate("(form) => form.checkValidity()")
        page.locator("#timer").click()
        expect(count).to_be_enabled()
        expect(count).to_have_value("1")
        page.locator("#repeat").select_option("")
        page.locator("#timer").click()
        page.locator("#goal").fill("")
        page.locator("#menu").tap()
        expect(page.locator("#new")).to_be_focused()
        page.keyboard.press("Escape")
        page.set_viewport_size({"width": 844, "height": 390})
        fits()
        page.set_viewport_size({"width": width, "height": 850})
        expect(page.locator("#goal")).to_be_visible()
        fits()
    if width == 320:
        expect(page.get_by_text("Set up this workspace")).to_be_visible()
        with page.expect_popup() as popup:
            page.get_by_role("link", name="Take a quick tour").click()
        guide = popup.value
        guide.set_default_timeout(8000)
        expect(guide.get_by_role("heading", level=1)).to_contain_text("You set the goal.")
        assert guide.evaluate("document.documentElement.scrollWidth <= innerWidth")
        guide.locator("[data-decision=yes]").click()
        expect(guide.locator(".outcome")).to_contain_text("applied to the sample")
        guide.locator("#reset-demo").click()
        guide.locator("[data-decision=no]").click()
        expect(guide.locator(".outcome")).to_contain_text("Declined")
        guide.locator("#notes").click()
        guide.locator("#note-query").fill("unmatched")
        expect(guide.locator(".empty")).to_contain_text("No matches")
        guide.locator("[aria-controls=stats-panel]").click()
        guide.locator("#draft").fill("Example text")
        expect(guide.locator("output")).to_contain_text("2 words")
        for route in ("providers", "integrations", "settings"):
            guide.locator('a[href="/' + route + '"]').first.click()
            expect(guide.locator("#title")).to_have_text(route.title())
            guide.go_back()
        guide.close()
        page.locator('[data-action="onboard"]').click()
    expect(page.get_by_text("Set up this workspace")).to_be_hidden()
    fits()
    for name in ("Projects", "Knowledge", "Providers", "Integrations",
                 "Settings", "Runs", "Conversations", "Overview"):
        visit(name)
    visit("Runs")
    page.locator('[data-action="runFilter"][data-id="attention"]').click()
    fits()
    visit("Settings")
    page.locator("#voice select[name=tone]").select_option("professional")
    page.get_by_role("button", name="Save style").click()
    expect(page.get_by_text("Response style saved.")).to_be_visible()
    visit("Integrations")
    page.get_by_role("button", name="Connect Telegram").click()
    expect(page.locator("#botModal")).to_be_visible()
    page.locator("#botCancel").click()
    for service in ("Discord", "WhatsApp Business"):
        page.get_by_role("button", name="Connect " + service).click()
        expect(page.locator("#serviceTitle")).to_have_text("Connect " + service)
        if service == "Discord":
            page.locator("#privateChat").check()
            expect(page.locator("#chatFields")).to_be_visible()
        page.locator("#serviceForm [name=token]").fill("private-cancelled-value")
        assert page.locator("#serviceModal").evaluate("el => el.scrollWidth <= el.clientWidth")
        page.keyboard.press("Escape")
        expect(page.locator("#serviceForm [name=token]")).to_have_value("")
        fits()
    visit("Overview")
    page.locator("#file").set_input_files({"name":"notes.txt","mimeType":"text/plain","buffer":b"/save test"})
    expect(page.locator("#attachment")).to_contain_text("notes.txt")
    expect(page.locator("#goal")).to_have_value("")
    page.get_by_role("button", name="Remove attachment").click()
    expect(page.locator("#attachment")).to_be_hidden()
    send("/calc 12 * (3 + 2)")
    expect(page.get_by_text("60", exact=True)).to_be_visible()
    expect(page.locator("details[data-run^=steps-] summary")).to_have_text("Execution · revision 1 · completed")
    if width == 320:
        with page.expect_download() as download:
            page.get_by_role("button", name="Save as text").tap()
        assert download.value.path().read_text() == "60"
    if width == 1440:
        page.get_by_role("button", name="Save on device").click()
        expect(page.locator("#toast")).to_have_text("Text saved and verified.")
        assert page.evaluate("window.savedText") == "60"
        page.evaluate("() => {window.showSaveFilePicker=async()=>{throw new DOMException('cancel','AbortError')}}")
        page.get_by_role("button", name="Save on device").click()
        expect(page.locator("#toast")).to_have_text("Save cancelled.")
    send("/save Note <img src=x> " + str(width))
    expect(page.locator("details[data-run^=steps-] summary").last).to_have_text("Execution · revision 1 · approval")
    page.get_by_role("button", name="Approve once").click()
    expect(page.get_by_text("Note saved to this project.")).to_be_visible()
    visit("Conversations")
    page.locator("#search").fill("Note <img")
    expect(page.locator("#matches button").first).to_be_visible()
    page.locator("#search").fill("unmatched-dummy-search")
    expect(page.locator("#matches")).to_contain_text("No matching")
    visit("Knowledge")
    assert page.locator("#view img").count() == 0
    page.get_by_role("button", name="Edit", exact=True).first.click()
    page.locator("#entry").fill("Updated note " + str(width))
    page.locator("#editor button.primary").click()
    expect(page.get_by_text("Updated note " + str(width), exact=True)).to_be_visible()
    page.reload()
    expect(page.locator("#goal")).to_be_visible()
    send("/shell echo NOTX_TEST")
    page.get_by_role("button", name="Approve once").click()
    expect(page.locator(".copy").last).to_contain_text("Exit 0")
    expect(page.locator(".copy").last).to_contain_text("NOTX_TEST")
    fits()
    visit("Overview")
    send(f"/create sample-{width}.txt\nLocal workspace")
    page.get_by_role("button", name="Approve once").click()
    expect(page.locator(".copy").last).to_contain_text("Created and verified")
    send(f"/edit sample-{width}.txt\nReviewed replacement")
    page.get_by_role("button", name="Approve once").click()
    expect(page.get_by_role("heading", name="Before", exact=True)).to_be_visible()
    expect(page.locator(".review pre").first).to_have_text("Local workspace")
    page.get_by_role("button", name="Approve once").click()
    expect(page.locator(".copy").last).to_contain_text("Replaced and verified")
    visit("Overview")
    page.locator("#stop").click()
    expect(page.locator("#send")).to_be_disabled()
    page.locator("#stop").click()
    expect(page.locator("#send")).to_be_enabled()
    assert not errors, errors
    print(f"PASS: {width}px")
    context.close()


def providers(browser, link, root):
    import json
    import threading
    from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
    calls = []
    keys = [os.urandom(16).hex() for _ in range(4)]

    class Fixture(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def do_POST(self):
            body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            token = self.headers.get("Authorization", "")
            calls.append((token, body))
            answer = json.dumps({"name": "shell", "input": "node --version"})
            if "untrustedToolResult" in str(body):
                answer = "Verified local Node version"
            result = json.dumps({"choices": [{"message": {"content": answer}}]}).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(result)

    server = ThreadingHTTPServer(("127.0.0.1", 0), Fixture)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    context = browser.new_context(viewport={"width": 1280, "height": 850})
    try:
        page = context.new_page()
        assert context.request.get(link.split("#")[0].rstrip("/") + "/state", headers={"X-NotX": "web"}).status == 401
        page.goto(link)
        page.locator('nav button[data-id="Providers"]').click()
        # Refresh rebuilds the provider form. Keep focus on keyboard-operated selects,
        # without calling the text-only selection API on selects or number inputs.
        for field in ("adapter", "mode", "port"):
            control = page.locator(f'#connect [name="{field}"]')
            control.focus()
            page.evaluate("() => refresh(true)")
            expect(control).to_be_focused()
        for i, key in enumerate(keys):
            form = page.locator("#newProvider")
            label = "Fixture " + str(i)
            form.locator("[name=label]").fill(label)
            form.locator("[name=kind]").select_option("Custom")
            form.locator("[name=base]").fill(f"http://127.0.0.1:{server.server_port}/v1")
            form.locator("[name=model]").fill("controlled")
            form.locator("[name=mode]").select_option("tools")
            form.get_by_text("Save configuration").click()
            card = page.locator("section.panel").filter(has=page.get_by_role("heading", name=label))
            card.locator("input[type=password]").fill(key)
            card.get_by_text("Set or replace key").click()
            expect(card).to_contain_text("Session key set")
            card.get_by_text("Use model").click()
            expect(card).to_contain_text("Active")
        assert not calls
        page.locator('nav button[data-id="Overview"]').click()
        page.locator("#goal").fill("Check the installed Node version on this computer.")
        page.locator("#send").click()
        expect(page.locator(".review")).to_contain_text("node --version")
        assert len(calls) == 1
        page.once("dialog", lambda dialog: dialog.accept() if "node --version" in dialog.message else dialog.dismiss())
        page.get_by_text("Approve once", exact=True).click()
        actual = subprocess.check_output(["node", "--version"], text=True).strip()
        expect(page.locator(".review textarea")).to_have_value("Exit 0\n" + actual + "\n")
        page.get_by_text("Send and continue").click()
        expect(page.locator(".copy").last).to_contain_text("Verified local Node version")
        assert len(calls) == 2 and actual in str(calls[-1][1])
        assert all(auth == "Bearer " + keys[-1] for auth, _ in calls)
        data = page.content() + page.evaluate("JSON.stringify([localStorage,sessionStorage])")
        data += (root / "data" / "workspace.json").read_text() + str([body for _, body in calls])
        assert not any(key in data for key in keys)
        print("PASS: private provider switching and approved Node version")
    finally:
        context.close()
        server.shutdown()
        server.server_close()


def messaging(browser, root):
    folder = root / "messaging"
    folder.mkdir()
    fixture = Path(__file__).with_name("browser-messaging.mjs").read_text()
    trace = folder / "calls.txt"
    trace.touch()
    process = subprocess.Popen(
        ["node", "--input-type=module", "--eval", fixture],
        stdout=subprocess.PIPE, text=True, env={**os.environ, "NOTX_BROWSER_TEST_FOLDER": str(folder)},
    )
    context = browser.new_context(viewport={"width": 1120, "height": 840})
    try:
        url = next(line.strip() for line in process.stdout if line.startswith("http"))
        if os.environ.get("GITHUB_ACTIONS"):
            print("::add-mask::" + url.split("#")[1], flush=True)
        page = context.new_page()
        page.set_default_timeout(8000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("dialog", lambda dialog: dialog.accept())
        page.goto(url)
        page.get_by_role("button", name="Connect apps").click()
        page.get_by_role("button", name="Connect Telegram").click()
        secret = "42:" + os.urandom(16).hex()
        page.locator("#botToken").fill(secret)
        page.locator("#pairHelp summary").click()
        command = page.locator("#pairCommand").text_content()
        assert command.startswith("/notx_pair ")
        (folder / "fixture-dm.txt").write_text(command)
        page.locator("#findOwner").click()
        expect(page.locator("#botOwner")).to_have_value("77")
        expect(page.locator("#botModal")).to_be_visible()
        page.locator("#botConnect").click()
        expect(page.locator("#botModal")).to_be_hidden()
        expect(page.locator("#botToken")).to_have_value("")
        page.get_by_role("button", name="Disconnect Telegram").click()
        expect(page.get_by_role("button", name="Connect Telegram")).to_be_visible()
        keys = [secret, command]
        sent = []
        for service, name, destination in (("discord", "Discord", "123456789012345678"),
                                           ("whatsapp", "WhatsApp Business", "12025550123")):
            form = page.locator("#serviceForm")
            page.get_by_role("button", name="Connect " + name).click()
            if service == "discord":
                form.locator("[name=channel]").fill(destination)
                expect(form.locator("#chatFields")).to_be_hidden()
                form.locator("#privateChat").check()
                form.locator("[name=chatOwner]").fill("987654321098765432")
                form.locator("[name=token]").fill("invalid-browser-key")
                form.locator("#serviceConnect").click()
                expect(form.locator("#serviceError")).to_contain_text("Could not verify")
                expect(form.locator("[name=token]")).to_have_value("")
            else:
                form.locator("[name=phoneId]").fill("12345001")
                form.locator("[name=to]").fill(destination)
            keys.append(os.urandom(24).hex())
            form.locator("[name=token]").fill(keys[-1])
            if service == "whatsapp":
                assert not form.evaluate("f => f.checkValidity()")
                form.locator("[name=consent]").check()
            assert form.evaluate("f => f.checkValidity()")
            form.locator("#serviceConnect").click()
            expect(page.locator("#serviceModal")).to_be_hidden()
            expect(form.locator("[name=token]")).to_have_value("")
            expect(page.get_by_text("Verified session", exact=True)).to_be_visible()
            if service == "discord":
                expect(page.locator(".dm")).to_contain_text("Listening for your DMs")
            page.get_by_role("button", name="Draft message").click()
            expect(page.locator("#goal")).to_have_value("/" + service + " ")
            page.locator("#goal").fill("/" + service + " Hello from the browser")
            page.locator("#send").click()
            expect(page.locator(".review")).to_contain_text(destination)
            expect(page.locator(".review")).to_contain_text("Hello from the browser")
            assert trace.read_text().splitlines() == sent
            page.get_by_role("button", name="Approve once").click()
            expect(page.locator(".copy").last).to_contain_text("accepted message")
            sent.append(service)
            assert trace.read_text().splitlines() == sent
            page.locator('nav button[data-id="Integrations"]').click()
            page.get_by_role("button", name="Disconnect", exact=True).click()
            expect(page.get_by_role("button", name="Connect " + name)).to_be_visible()
        data = page.content() + page.evaluate("JSON.stringify([localStorage,sessionStorage])")
        data += (folder / "workspace.json").read_text()
        assert not any(key in data for key in keys)
        assert not errors, errors
        print("PASS: three messaging setups, consent, approvals, disconnect and private credentials")
    finally:
        context.close()
        process.terminate()
        process.wait(timeout=10)


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as directory, sync_playwright() as playwright:
        root = Path(directory)
        process = subprocess.Popen(
            ["node", "server.mjs", "--port", "0", "--terminal", directory, "--files", directory],
            stdout=subprocess.PIPE, text=True,
            env={**os.environ, "NOTX_HOME_DIR": str(root / "data")},
        )
        try:
            link = next(line.strip() for line in process.stdout if line.startswith("http"))
            if os.environ.get("GITHUB_ACTIONS"):
                print("::add-mask::" + link.split("#")[1], flush=True)
            chrome = os.environ.get("CHROME_BIN") or shutil.which("google-chrome")
            browser = playwright.chromium.launch(executable_path=chrome)
            for width in (320, 390, 768, 1024, 1440):
                exercise(browser, link, width)
            providers(browser, link, root)
            messaging(browser, root)
            browser.close()
        finally:
            process.terminate()
            process.wait(timeout=10)
