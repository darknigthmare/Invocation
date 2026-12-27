"""Fictional assembler. Pointer capture, live circuit, transfer and paid ignition."""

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
        page.locator("#coil-frame").wait_for()
        page.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
        widths = page.locator(
            ".coil-grid,.coil-ledger,#coil-book,#coil-pages,#coil-foot,.coil-flow,.coil-group,.coil-turn,.coil-stock,.coil-fit,.coil-record"
        ).evaluate_all(
            "ns=>ns.filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>[n.id||n.className,n.clientWidth,n.scrollWidth])"
        )
        assert not widths, widths
        assert page.locator("#coil-pages button").evaluate_all(
            "ns=>ns.every(n=>n.scrollWidth<=n.clientWidth+1)"
        )
        assert not errors, errors

    def send(action):
        return click("dynamo-" + action, "fit_machine")["state"]["armature"]

    def hit(gesture):
        with page.expect_response(
            lambda r: (
                r.url.endswith("/api/action")
                and r.request.post_data_json["action"] == "fit_machine"
            )
        ) as event:
            gesture()
        result = event.value.json()
        assert "error" not in result, result
        page.wait_for_function(
            "s=>JSON.parse(localStorage.getItem('abyssarium.1.auto'))?.save===s", arg=result["save"]
        )
        return result["state"]["armature"]

    def resume():
        page.reload()
        resumed = click("load:auto", "load")["state"]
        page.wait_for_function("document.querySelector('#loading').hidden")
        assert not errors, errors
        return resumed

    def point(kind, n):
        return page.locator(f'#coil-pins [data-{kind}="{n}"]').evaluate("""o=>{
            let r=o.parentElement.getBoundingClientRect()
            return [r.left+parseFloat(o.style.left),r.top+parseFloat(o.style.top)]
        }""")

    def fit_first(cancel=False):
        x, y = point("part", 0)
        a, b = point("seat", 0)
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(a, b, steps=6)
        if cancel:
            page.keyboard.press("Escape")
        page.mouse.up()

    def turn_first():
        x, y = point("seat", 0)
        radius = (point("seat", 1)[0] - x) * 0.31
        page.mouse.move(x + radius, y)
        page.mouse.down()
        for i in range(1, 9):
            angle = pi * i / 8
            page.mouse.move(x + radius * cos(angle), y + radius * sin(angle))
        page.mouse.up()

    preferences(False)
    page.reload()
    start = click("new", "new")["state"]
    page.wait_for_function("document.querySelector('#loading').hidden")
    click("go:grimoire")
    click("tab:packs")
    sky = click("pack:DLC09", "set_pack")["state"]["armature"]
    assert sky["board"]["turns"] == [1, 0, 2, 1]
    click("dynamo-open")
    fit()
    capture("atelier-dynamo")
    before = page.evaluate("localStorage.getItem('abyssarium.1.auto')")
    fit_first(cancel=True)
    assert page.evaluate("localStorage.getItem('abyssarium.1.auto')") == before
    assert hit(fit_first)["board"]["seats"] == [0, None, None, None]
    assert hit(turn_first)["links"] == 1
    print("Physical fit and turn, escape, no early fee OK")
    page.locator("#coil-family").select_option("DLC09-A2")
    click("dynamo-cancel")
    assert page.locator("#coil-family").input_value() == "CYB-1"
    assert hit(lambda: page.keyboard.press("Shift+Digit2"))["board"]["seats"] == [0, 1, None, None]
    saved = hit(lambda: page.keyboard.press("ArrowLeft"))
    assert saved["links"] == 2
    capture("atelier-moitié")
    with page.expect_download() as taken:
        page.keyboard.press("F8")
    assert taken.value.suggested_filename.startswith("Abyssarium-Forge")
    page.keyboard.press("F2")
    page.locator('[data-page="saves"]').wait_for()
    preferences(True)
    loaded = resume()
    assert loaded["armature"] == saved
    assert loaded["inventory"] == start["inventory"]
    click("go:alchemy")
    click("dynamo-open")
    click("dynamo-guide")
    print("F8, F2, keyboard placement, plan cancellation and reload preserved two contacts OK")
    for w, h in ((390, 844), (667, 320), (320, 720)):
        page.set_viewport_size(dict(width=w, height=h))
        fit()
        click("dynamo-view:1")
        fit()
        click("dynamo-view:0")
        fit()
    capture("atelier-dynamo-mobile")
    click("dynamo-pick:2")
    assert send("fit:2")["links"] == 2
    assert send("turn:1")["links"] == 2
    assert send("turn:1")["links"] == 3
    assert send("fit:3")["links"] == 4
    capture("atelier-conducteur")
    click("dynamo-view:1")
    click("dynamo-call")
    assert button("dynamo-ignite").is_disabled()
    spent = click("dynamo-buy:BIO-002", "trade")["state"]
    assert spent["inventory"]["BIO-002"] == 1
    assert spent["credits"] == start["credits"] - 20
    click("dynamo-ignite")
    page.keyboard.press("Escape")
    assert "Allumer" in button("dynamo-ignite").inner_text()
    click("dynamo-ignite")
    fired = click("dynamo-ignite", "ignite_machine")
    uid = fired["result"]
    first = fired["state"]
    e = first["entities"][uid]
    assert e["genome"]["family"] == "CYB-1" and e["genome"]["seed"] == "7966139598270839774"
    assert e["anatomy"]["legs"] == 0 and e["anatomy"]["arms"] == 0
    assert (
        first["inventory"]["BIO-002"] == 0
        and first["inventory"]["LIQ-002"] == start["inventory"]["LIQ-002"] - 1
    )
    assert uid in first["armature"]["records"] and not first["armature"]["links"]
    restored = resume()
    assert restored["armature"] == first["armature"]
    assert restored["entities"] == first["entities"]
    assert not errors, errors
    print(
        "One live market purchase, single ignition, one portable projection, four sizes and 130% captions OK"
    )


if __name__ == "__main__":
    run(journey, 1120, 749, scale=0.55, software_ui=True)
