"""Hand alignment, non-destructive impressions and one real multiverse visitor."""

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
        page.locator("#sky-frame").wait_for()
        page.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
        widths = page.locator(
            ".night-grid,.sky-view,.sky-ledger,.sky-tabs,#sky-book,.sky-prints,.sky-recipe,#sky-control,#sky-foot"
        ).evaluate_all(
            "ns=>ns.filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>[n.id||n.className,n.clientWidth,n.scrollWidth])"
        )
        assert not widths, widths
        assert page.locator(".sky-tabs button").evaluate_all(
            "ns=>ns.every(n=>n.scrollWidth<=n.clientWidth+1)"
        )
        assert not errors, errors

    def send(action):
        return click("sky-" + action, "observe_sky")["state"]["observatory"]

    def hit(gesture):
        with page.expect_response(
            lambda r: (
                r.url.endswith("/api/action")
                and r.request.post_data_json["action"] == "observe_sky"
            )
        ) as event:
            gesture()
        result = event.value.json()
        assert "error" not in result, result
        page.wait_for_function(
            "s=>JSON.parse(localStorage.getItem('abyssarium.1.auto'))?.save===s", arg=result["save"]
        )
        return result["state"]["observatory"]

    def resume():
        page.reload()
        resumed = click("load:auto", "load")["state"]
        page.wait_for_function("document.querySelector('#loading').hidden")
        assert not errors, errors
        return resumed

    def drag(wind=False, cancel=False):
        box = page.locator("#sky-ring").bounding_box()
        r = box["width"] / 2
        x, y = box["x"] + r, box["y"] + r
        if wind:
            page.mouse.move(x + r, y)
            page.mouse.down()
            for j in range(1, 6):
                a = j * pi / 20
                page.mouse.move(x + r * cos(a), y + r * sin(a))
        else:
            d = r * 1.093 / 1.711 / 6
            page.mouse.move(x, y)
            page.mouse.down()
            page.mouse.move(x + 2 * d, y - d, steps=4)
        if cancel:
            page.keyboard.press("Escape")
        page.mouse.up()

    preferences(False)
    page.reload()
    start = click("new", "new")["state"]
    page.wait_for_function("document.querySelector('#loading').hidden")
    click("go:grimoire")
    click("tab:packs")
    sky = click("pack:DLC11", "set_pack")["state"]["observatory"]
    assert sky["needle"] == [2, 1, 1]
    click("sky-open")
    fit()
    capture("nef-lunette")
    click("sky-guide")
    assert button("sky-capture").is_disabled()
    before = page.evaluate("localStorage.getItem('abyssarium.1.auto')")
    drag(cancel=True)
    assert page.evaluate("localStorage.getItem('abyssarium.1.auto')") == before
    assert hit(drag)["needle"] == [0, 0, 1]
    assert hit(lambda: drag(wind=True))["strength"] == 100
    print("Hand controls, cancel, coupled preview OK")
    capture("nef-net")
    with page.expect_download() as taken:
        page.keyboard.press("F8")
    assert taken.value.suggested_filename.startswith("Abyssarium-Parallaxes")
    db = hit(lambda: page.keyboard.press("e"))
    assert db["relics"] == [0] and db["diaries"]["0"]
    fit()
    click("sky-want:CAM-1")
    click("sky-call")
    assert send("stamp:0")["slate"] == [0]
    assert send("undo")["slate"] == []
    saved = send("stamp:0")
    fit()
    capture("nef-empreinte")
    page.keyboard.press("F2")
    page.locator('[data-page="saves"]').wait_for()
    preferences(True)
    assert resume()["observatory"] == saved
    click("open:pause")
    click("sky-open")
    print("F8, F2, first impression and reload OK")
    for w, h in ((390, 844), (667, 320), (320, 720)):
        page.set_viewport_size(dict(width=w, height=h))
        fit()
        for i in [1, 2, 0]:
            click(f"sky-tab:{i}")
            fit()
    click("sky-tab:2")
    assert page.locator("#sky-visitor").input_value() == "CAM-1"
    assert hit(lambda: page.locator("#sky-rank").select_option("0"))["rank"] == 0
    assert page.locator("#sky-visitor option").count() == 2
    fit()
    title = page.locator(".sky-status strong")
    assert title.is_visible() and "extradimensionnel" in title.inner_text().lower()
    capture("nef-mobile")
    click("sky-cross")
    click("sky-cancel")
    click("sky-cross")
    cross = click("sky-cross", "parallax")
    uid = cross["result"]
    first = cross["state"]
    e = first["entities"][uid]
    assert e["genome"]["family"] == "CAM-1" and e["trust"] == 58
    assert first["inventory"]["MIN-002"] == start["inventory"]["MIN-002"] - 1
    assert first["observatory"]["crossings"] == {"CAM-1": uid}
    assert first["observatory"]["relics"] == [0] and not first["observatory"]["slate"]
    restored = resume()
    assert restored["observatory"] == first["observatory"]
    click("open:pause")
    click("sky-open")
    click("sky-tab:2")
    assert not button("sky-cross").count()
    click("sky-select")
    page.locator('[data-page="grimoire"]').wait_for()
    assert not errors, errors
    print("Filter, paid passage, reload, no replay, four sizes and 130% captions OK")


if __name__ == "__main__":
    run(journey, 1120, 749, scale=0.55, software_ui=True)
