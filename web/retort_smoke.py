"""Play all four laboratory desks, including a partial drag and a real reload."""

from math import cos, sin, pi
from smoke import controls, run


def journey(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(120000)
    page.on("pageerror", lambda e: print("ERROR", str(e)))
    page.on("console", lambda m: print("ERROR", m.text[:380]) if m.type == "error" else None)

    def preferences(large):
        page.evaluate(
            """large=>localStorage.setItem("abyssarium.1.settings", JSON.stringify({
         quality:'0.55',volume:0,manualClock:true,motion:false,cinema:false,
         captions:true,contrast:large,textSize:large?'130':'100'
        }))""",
            large,
        )

    def fit():
        button("vat-play").wait_for()
        page.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
        widths = page.locator(
            ".vat-grid,#vat-sheet,#vat-book,#vat-end,#vat-rail,.vat-fork,.vat-dose,.vat-process,.vat-picks,.vat-chain,.vat-left"
        ).evaluate_all(
            "ns=>ns.filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>[n.id||n.className,n.clientWidth,n.scrollWidth])"
        )
        assert not widths, widths
        assert not errors, errors

    def enter():
        page.wait_for_function("document.querySelector('#loading').hidden")
        click("go:alchemy")
        click("vat-open")
        fit()

    def gesture(move):
        with page.expect_response(
            lambda r: (
                r.url.endswith("/api/action") and r.request.post_data_json["action"] == "retort"
            )
        ) as event:
            move()
        data = event.value.json()
        assert "error" not in data, data
        page.wait_for_function(
            "s=>JSON.parse(localStorage.getItem('abyssarium.1.auto'))?.save===s", arg=data["save"]
        )
        return data["state"]

    def drag():
        box = page.locator("[data-mode=pour]").first.bounding_box()
        x, y = box["x"] + box["width"] * 0.5, box["y"] + box["height"] * 0.5
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x, y + 47, steps=3)
        assert page.locator("#vat-bubble").is_visible()
        page.mouse.up()

    def arc():
        box = page.locator("[data-mode=stir]").bounding_box()
        x, y = box["x"] + box["width"] * 0.5, box["y"] + box["height"] * 0.5
        radius = box["width"] * 0.417
        for i in range(9):
            a = pi * 0.5 * i / 8
            page.mouse.move(x + radius * cos(a), y + radius * sin(a))
            if not i:
                page.mouse.down()
        page.mouse.up()

    def play():
        return click("vat-play", "retort")["state"]

    preferences(False)
    page.reload()
    start = click("new", "new")["state"]
    enter()
    assert page.locator("#vat-select").input_value() == "morphogenic_gel"
    play()
    state = gesture(drag)
    q = state["workbench"]["active"]["mixer"]["fill"][0]
    assert 20 <= q <= 85, q
    click("vat-step:1.25", "retort")
    capture("cuve-atelier")
    play()
    play()
    state = gesture(arc)
    angle = state["workbench"]["active"]["mixer"]["gear"][0]
    assert 85 <= angle <= 95, angle
    print("Charge et quart de tour", q, angle)
    click("vat-station:resonator")
    play()
    play()
    play()
    state = click("vat-step:0.1", "retort")["state"]
    assert state["workbench"]["active"]["resonator"]["gear"] == [1, 1, 0]
    capture("cuve-fourches")
    with page.expect_download() as save:
        page.keyboard.press("F8")
    assert "Laboratoire" in save.value.suggested_filename
    preferences(True)
    page.set_viewport_size(dict(width=320, height=700))
    page.reload()
    resumed = click("load:auto", "load")["state"]
    assert resumed["workbench"] == state["workbench"]
    enter()
    click("vat-station:resonator")
    fit()
    capture("cuve-mobile")
    for i in range(3):
        play()
    state = click("vat-step:0.25", "retort")["state"]
    assert state["vials"]["LIQ-002"] == 25
    assert not button("vat-return").count()
    state = play()
    assert state["inventory"]["LIQ-002"] == start["inventory"]["LIQ-002"] + 1
    click("vat-station:mixer")
    fit()
    gesture(lambda: page.keyboard.press("e"))
    play()
    state = play()
    assert state["inventory"]["LIQ-003"] == start["inventory"]["LIQ-003"] + 1
    print("Two stations and shared 25 ml recovered")
    click("vat-station:transmuter")
    page.set_viewport_size(dict(width=667, height=320))
    play()
    play()
    fit()
    capture("cuve-soufflet")
    for i in range(6):
        play()
    state = play()
    assert state["inventory"]["POU-004"] == start["inventory"]["POU-004"] + 1
    page.set_viewport_size(dict(width=390, height=844))
    click("vat-station:assembler")
    fit()
    assert button("vat-play").is_disabled()
    for part in ("BIO-013", "SYN-013"):
        click("shop:" + part)
        click("buy", "trade")
        page.keyboard.press("Escape")
        enter()
        click("vat-station:assembler")
    play()
    play()
    play()
    state = click("vat-step:0.10", "retort")["state"]
    assert state["workbench"]["active"]["assembler"]["gear"] == [0, 10]
    fit()
    for i in range(4):
        play()
    state = play()
    assert state["inventory"]["BIO-019"] == 1
    assert len(state["workbench"]["products"]) == 4
    assert not state["workbench"]["active"]
    assert not errors, errors
    print("Four products, mouse, keyboard, three mobile viewports, contrast, F8 OK")


if __name__ == "__main__":
    run(journey, 1120, 756, scale=0.48, software_ui=True)
