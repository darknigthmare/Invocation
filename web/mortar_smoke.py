"""Partial physical stroke, fresh page, stock conservation, buttons and portrait layout."""
from smoke import controls, run


def journey(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(120000)
    page.on("pageerror", lambda e: print("ERROR", str(e)))
    page.on("console", lambda m: print("ERROR", m.text[:280]) if m.type == "error" else None)
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
        JSON.stringify({quality:'1',manualClock:true,motion:false,cinema:true,volume:0,captions:true}))""")
    page.reload()
    start = click("new", "new")["state"]
    click("go:alchemy")
    click("go:mortar")
    click("mill-load:2", "mill")
    capture("mortier")
    pad = page.locator(".mill-drag")
    box = pad.bounding_box()
    x, y = box["x"]+box["width"]*.5, box["y"]+box["height"]*.48
    with page.expect_response(lambda r: r.url.endswith("/api/action")) as event:
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x, y + 67.2, steps=4)
        page.mouse.up()
    reply = event.value.json()
    state = reply["state"]
    assert abs(state["mortar"]["travel"] - 50) <= 1
    page.wait_for_function(
        "s => JSON.parse(localStorage.getItem('abyssarium.1.auto'))?.save === s", arg=reply["save"])
    page.reload()
    resumed = click("load:auto", "load")["state"]
    assert state["inventory"] == resumed["inventory"] and resumed["mortar"] == state["mortar"]
    page.wait_for_function("document.querySelector('#loading').hidden")
    click("mill-press:" + str(100 - state["mortar"]["travel"]), "mill")
    page.set_viewport_size({"width": 390, "height": 844})
    for _ in range(3):
        state = click("mill-press:100", "mill")["state"]
    assert state["mortar"]["travel"] == 400
    assert page.locator(".mill-row").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
    capture("mortier-mobile")
    end = click("mill-collect", "mill")["state"]
    assert end["inventory"]["ANA-001"] == start["inventory"]["ANA-001"] - 2
    assert end["inventory"]["POU-004"] == start["inventory"]["POU-004"] + 2
    assert not button("mill-collect").count()
    click("mill-load:1", "mill")
    click("mill-press:100", "mill")
    assert click("mill-return", "mill")["state"]["inventory"] == end["inventory"]
    assert not errors, errors
    print("Broyage, demi-course, reprise, bilan des lots, restitution et portrait OK")


if __name__ == "__main__":
    run(journey, 1280, 800, scale=.72)
