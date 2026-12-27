"""Two isolated profiles, live relay, a cut between votes, reconnect and replay."""
import argparse
from functools import partial

from smoke import controls, run


def journey(host, direct=False):
    button, click, capture, errors = controls(host)
    guest = host.context.browser.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=1)
    gbtn, choose, save_guest, guest_errors = controls(guest)
    guest.goto(host.url)
    for page in [host, guest]:
        page.set_default_timeout(90000)
        page.evaluate("""localStorage.setItem('abyssarium.1.settings',
           JSON.stringify({quality:'0.55',manualClock:true,motion:false,cinema:false,volume:0,captions:true}))""")
        page.reload()
    click("open:brief")
    initial = click("watch", "new")["state"]
    uid = next(k for k, e in initial["entities"].items() if e["habitat"] == "spectral")
    before = initial["entities"][uid]["trust"]
    crystals = initial["inventory"]["MIN-002"]
    button("ward:1").wait_for()
    host.keyboard.press("o")
    click("open:duplex")
    choose("open:brief")
    choose("open:duplex")

    def connect():
        if direct:
            click("dx-mode")
            choose("dx-mode")
        click("dx-link")
        host.locator("#dx-out").wait_for()
        guest.locator("#dx-in").fill(host.locator("#dx-out").input_value())
        choose("dx-link")
        if direct:
            guest.locator("#dx-out").wait_for()
            host.locator("#dx-in").fill(guest.locator("#dx-out").input_value())
            click("dx-accept")
        for page in (host, guest):
            page.locator("[data-link=ready]").wait_for()
            assert page.locator(".dx").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
        print("Live channel ready")

    connect()
    pending = click("dx-begin:sun", "duplex_begin")["state"]
    assert pending["duplex"]["outcome"] is None
    assert pending["inventory"] == initial["inventory"]
    gbtn("dx-vote:sun").wait_for()
    save_guest("accord-invite")
    capture("accord-hote")
    choose("dx-cut")
    host.locator("[data-link=lost]").wait_for()
    choose("dx-vote:sun")
    assert not button("dx-confirm").count()
    print("Disconnected, second answer retained on guest only")
    host.reload()
    assert click("load:auto", "load")["state"]["duplex"] == pending["duplex"]
    click("open:duplex")
    guest.reload()
    choose("open:brief")
    choose("open:duplex")
    connect()
    choose("dx-repeat")
    final = click("dx-confirm", "duplex_answer")["state"]
    assert final["inventory"]["MIN-002"] == crystals-1
    assert final["entities"][uid]["trust"] == before + 5
    assert final["entities"][uid]["bond"]["progress"] == 1
    guest.locator(".dx-good").wait_for()
    capture("accord")
    save_guest("accord-mobile")
    expected = host.evaluate("localStorage.getItem('abyssarium.1.auto')")
    replies = []
    host.on("request", lambda r: replies.append(r.url) if r.url.endswith("/api/action") else None)
    for _ in range(3):
        choose("dx-repeat")
    guest.wait_for_timeout(1500)
    assert not replies, replies
    assert host.evaluate("localStorage.getItem('abyssarium.1.auto')") == expected
    assert guest.evaluate("localStorage.getItem('abyssarium.1.auto')") is None
    assert "Solde de J1 · " + str(crystals-1) in guest.locator(".dx-result").inner_text()
    print("3 retries, 1 payment, 1 care action, matching receipts, guest has no world")
    click("dx-cut")
    guest.locator("[data-link=lost]").wait_for()
    click("dx-next")
    need = final["entities"][uid]["bond"]["request"]
    click("dx-begin:" + need, "duplex_begin")
    click("dx-switch")
    choose("dx-switch")

    def send(a, b, use):
        letter = a.locator("#dx-letter").input_value()
        assert letter.startswith("VERRE1.")
        b.locator("#dx-mail").fill(letter)
        use("dx-open")

    send(host, guest, choose)
    choose("dx-vote:" + need)
    send(guest, host, click)
    next_state = click("dx-confirm", "duplex_answer")["state"]
    assert next_state["inventory"]["MIN-002"] == crystals-2
    send(host, guest, choose)
    assert guest.locator(".dx-good").count()
    assert not errors and not guest_errors, (errors, guest_errors)
    guest.close()
    print("Second offering by letters while disconnected, host and guest receipts OK")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--webrtc", action="store_true", help="Use the local WebRTC data channel")
    parser.add_argument("--bundled", action="store_true", help="Use Playwright's own Chromium")
    args = parser.parse_args()
    run(partial(journey, direct=args.webrtc), 1200, 850, scale=.77, bundled=args.bundled)
