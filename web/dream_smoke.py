"""Incubate three cocoons, resume, hatch, house and reunite their butterflies."""
from smoke import controls, run


def journey(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(120000)
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
      JSON.stringify({quality:'0.55',motion:false,cinema:false}))""")
    page.reload()

    def draft():
        return page.evaluate("JSON.parse(localStorage.getItem('abyssarium.1.auto')).dream")

    def fit():
        assert page.locator(".dream button:visible, .dream input").evaluate_all("""items=>items.every(el=>{
          const b=el.getBoundingClientRect()
          return b.left>=0 && b.right<=innerWidth && b.top>=0 && b.bottom<=innerHeight &&
            el.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2))
        })"""), page.locator(".dream").inner_text()

    def move(left):
        page.mouse.move(170, 375)
        page.mouse.down()
        page.mouse.move(170 + (-80 if left else 80),375,steps=2)
        page.mouse.up()

    click("open:estate")
    initial = click("travel:dream", "new")["state"]
    button("dream-weave").wait_for()
    fit()
    seed = page.locator(".d-seed input")
    seed.fill("18446744073709551616")
    seed.press("Enter")
    page.keyboard.press("e")
    assert button("dream-weave").is_disabled() and draft()["seed"] == "42"
    seed.fill("18446744073709551615")
    for i, kind in enumerate(("moon", "sun", "star")):
        if i:
            page.keyboard.press(str(i + 1))
            button("dream-weave").wait_for()
        assert draft()["kind"] == kind
        s = click("dream-weave", "dream_weave")["state"]
        assert s["inventory"]["ORG-002"] == 2-i and s["inventory"]["LIQ-003"] == 4-i
    fit()
    page.keyboard.press("a")
    page.locator('.d-note:has-text("Chemin le plus court")').wait_for()
    click("dream-tip")
    for expected in ([1, 1, 1], [1, 1, 2]):
        s = click("dream-hour", "tick")["state"]
        assert [p["step"] for p in s["dream"]["nests"]] == expected
    assert button("dream-hour").is_disabled()
    page.keyboard.press("F2")
    click("save:slot1")
    button("load:slot1").wait_for()
    page.reload()
    page.set_viewport_size({"width": 360, "height": 780})
    click("open:saves")
    restored = click("load:slot1", "load")["state"]
    assert s["dream"] == restored["dream"] and draft()["index"] == 2
    button("dream-turn:-1").wait_for()
    fit()
    for target in (2,1):
        with page.expect_response(lambda r:r.url.endswith("/api/action") and
                                  r.request.post_data_json["action"] == "dream_turn") as turned:
            move(True)
        assert turned.value.json()["state"]["dream"]["prism"] == target
        page.locator('[data-act="dream-hour"]:enabled').wait_for()
        if target == 2:
            capture("nids-mobile")
        s = click("dream-hour", "tick")["state"]
    assert [p["step"] for p in s["dream"]["nests"]] == [3,3,3] and s["cycles"] == 4
    click("dream-slot:0")
    for i, kind in enumerate(("moon","sun","star")):
        if i:
            click("dream-return")
        button("dream-hatch").wait_for()
        assert draft()["index"] == i
        born = click("dream-hatch","dream_hatch")
        uid = born["result"]
        e = born["state"]["entities"][uid]
        assert e["genome"]["version"] == 8 and e["dream"]["kind"] == kind
        assert born["state"]["dream"]["nests"][i] is None
        button("dream-zoom").wait_for()
        if i == 0:
            first = uid
            assert e["dream"]["seed"] == "18446744073709551615"
            fit()
            with page.expect_download() as shot:
                page.keyboard.press("F8")
            assert shot.value.suggested_filename.startswith("Abyssarium-Songes-")
            assert click("claim:dream","claim")["result"] == 95
            click("dream-build","build_habitat")
            s = click("dream-house","transfer")["state"]
            assert s["credits"] == initial["credits"] - 5 and s["entities"][uid]["habitat"]
        else:
            assert not button("claim:dream").count()
    capture("ailes-mobile")
    fit()
    click("dream-flight")
    button("dream-back").wait_for()
    fit()
    page.keyboard.press("Escape")
    click("dream-notes")
    page.locator('#panel:has-text("Pages dévoilées · 4 / 4")').wait_for()
    click("dream-visit:" + first)
    button("dream-zoom").wait_for()
    assert draft()["uid"] == first
    click("dream-notes")
    click("dream-copy:" + first)
    assert draft()["seed"] == "18446744073709551615" and draft()["uid"] is None
    page.locator('.dream [data-act="go:market"]').wait_for()
    page.keyboard.press("F2")
    with page.expect_download() as saved:
        click("backup-export")
    assert saved.value.path().stat().st_size > 1000
    assert not errors, errors
    print("Three cocoons, four hours, saved prism, mobile swipe, sole reward, portrait and flight OK")


if __name__ == "__main__":
    run(journey)
