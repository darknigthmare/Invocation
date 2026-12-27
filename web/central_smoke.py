"""One incoming call with a hand dial, autosave, free trial and invitation."""

from math import cos, sin, pi
from smoke import controls, run


def journey(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(120000)
    page.on("pageerror", lambda e: print("ERROR", str(e)))
    page.on("console", lambda m: print("ERROR", m.text[:360]) if m.type == "error" else None)

    def preferences(large):
        page.evaluate(
            """large=>localStorage.setItem("abyssarium.1.settings", JSON.stringify({
         quality:'0.55',volume:0,manualClock:true,motion:false,cinema:false,
         captions:true,contrast:large,textSize:large?'130':'100'
        }))""",
            large,
        )

    def fit():
        page.locator("#line-frame").wait_for()
        page.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
        widths = page.locator(
            ".line-grid,.line-right,.line-left,#line-desk,#line-foot,.line-keypad,.line-tabs,.line-rates,.line-strip,.line-collection"
        ).evaluate_all(
            "ns=>ns.filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>[n.id||n.className,n.clientWidth,n.scrollWidth])"
        )
        assert not widths, widths
        assert page.locator(".line-tabs button").evaluate_all(
            "ns=>ns.every(n=>n.scrollWidth<=n.clientWidth+1)"
        )
        assert not errors, errors

    def send(action):
        return click("line-" + action, "exchange")

    def hit(gesture):
        with page.expect_response(
            lambda r: (
                r.url.endswith("/api/action") and r.request.post_data_json["action"] == "exchange"
            )
        ) as event:
            gesture()
        result = event.value.json()
        assert "error" not in result, result
        page.wait_for_function(
            "s=>JSON.parse(localStorage.getItem('abyssarium.1.auto'))?.save===s", arg=result["save"]
        )
        return result["state"]["exchange"]["line"]["digits"]

    def point(d):
        target = page.locator(f'[data-digit="{d}"]').bounding_box()
        return (target["x"] + target["width"] / 2, target["y"] + target["height"] / 2)

    def wind(d, frac=1):
        a, b = point(1), point(7)
        x, y = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        p = point(d)
        dx, dy = p[0] - x, p[1] - y
        page.mouse.move(*p)
        page.mouse.down()
        for i in range(1, 11):
            angle = frac * i / 10 * pi * (d or 10) / 6
            page.mouse.move(
                x + dx * cos(angle) - dy * sin(angle), y + dx * sin(angle) + dy * cos(angle)
            )
        assert page.locator("#line-turn").is_visible()
        page.mouse.up()

    def reload():
        page.reload()
        resumed = click("load:auto", "load")["state"]
        page.wait_for_function("document.querySelector('#loading').hidden")
        assert not errors, errors
        return resumed

    preferences(False)
    page.reload()
    start = click("new", "new")["state"]
    page.wait_for_function("document.querySelector('#loading').hidden")
    click("go:grimoire")
    click("tab:packs")
    enabled = click("pack:DLC10", "set_pack")["state"]["exchange"]
    assert enabled["rate"] == 5
    click("line-open")
    fit()
    click("line-tab:2")
    assert send("rate:100")["state"]["exchange"]["rate"] == 100
    click("close")
    click("close")
    click("open:clock")
    ringing = click("tick:3", "tick")["state"]
    assert ringing["exchange"]["line"]["family"] == "JOK-1"
    click("close")
    capture("standard-hall")
    click("line-open")
    capture("standard-appel")
    line = send("lift")["state"]["exchange"]["line"]
    code = "".join(str(s["digit"]) for s in reversed(line["slip"]))
    fit()
    before = page.evaluate("localStorage.getItem('abyssarium.1.auto')")
    wind(int(code[0]), 0.41)
    assert page.evaluate("localStorage.getItem('abyssarium.1.auto')") == before
    assert hit(lambda: wind(int(code[0]))) == code[:1]
    assert hit(lambda: page.mouse.click(*point(int(code[1])))) == code[:2]
    capture("standard-cadran")
    with page.expect_download() as taken:
        page.keyboard.press("F8")
    assert taken.value.suggested_filename.startswith("Abyssarium-Standard")
    page.keyboard.press("F2")
    page.locator('[data-page="saves"]').wait_for()
    print("Hand wheel, tap, F8 and F2 OK", code)
    preferences(True)
    resumed = reload()
    assert resumed["exchange"]["line"]["digits"] == code[:2]
    click("line-open")
    for w, h in ((390, 844), (667, 320), (320, 720)):
        page.set_viewport_size(dict(width=w, height=h))
        fit()
    capture("standard-mobile")
    assert hit(lambda: page.keyboard.press("Digit" + code[-1])) == code
    paid = send("send")
    assert paid["result"] == {"connected": True, "bonus": 8, "token": True}
    assert paid["state"]["credits"] == start["credits"] + 8
    fit()
    click("line-tab:1")
    fit()
    click("line-tab:2")
    send("rate:0")
    fit()
    click("line-tab:0")
    click("line-again")
    page.locator("#line-caller").select_option("DLC10-B6")
    page.locator("#line-chapter").select_option("7")
    send("demo")
    with page.expect_response(
        lambda r: r.url.endswith("/api/action") and r.request.post_data_json["action"] == "exchange"
    ) as event:
        page.locator("#line-hook").click()
    trial = event.value.json()["state"]["exchange"]["line"]
    assert trial["demo"] and trial["case"] == 7
    fit()
    for _ in range(3):
        send("digit:0")
    assert not send("send")["result"]["connected"]
    for s in trial["slip"]:
        if not s["label"]:
            send("digit:" + str(s["digit"]))
    demo = send("send")
    assert demo["result"] == {"connected": True, "bonus": 0, "token": False}
    assert demo["state"]["credits"] == paid["state"]["credits"]
    click("line-tab:1")
    click("line-page:JOK-1")
    fit()
    capture("standard-objet")
    click("line-invite")
    visit = click("line-invite", "invite")
    uid = visit["result"]
    duck = visit["state"]["entities"][uid]
    assert duck["trust"] == 60 and duck["genome"]["family"] == "JOK-1"
    assert visit["state"]["inventory"]["MIN-001"] == start["inventory"]["MIN-001"] - 1
    assert visit["state"]["exchange"]["keepsakes"] == {"JOK-1": uid}
    loaded = reload()
    assert loaded["entities"][uid] == duck
    assert loaded["exchange"] == visit["state"]["exchange"]
    assert not errors, errors
    print(
        "Full line, repeat, practice, real guest, no duplication, four sizes and 130% captions OK"
    )


if __name__ == "__main__":
    run(journey, 1120, 749, scale=0.55, software_ui=True)
