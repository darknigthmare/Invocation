"""Brass dial, freehand seal, partial save, first housing, shoal and recipe replay."""
from math import cos, sin, tau

from smoke import controls, run


def journey(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(120000)
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
      JSON.stringify({quality:'0.55',motion:false,cinema:false}))""")
    page.reload()

    def draft():
        return page.evaluate("JSON.parse(localStorage.getItem('abyssarium.1.auto')).tide")

    def fit():
        assert page.locator(".tide button,.tide input").evaluate_all("""items=>items.every(el=>{
          const b=el.getBoundingClientRect()
          return b.left>=0 && b.right<=innerWidth && b.top>=0 && b.bottom<=innerHeight
        })""")

    def stroke(points):
        b = page.locator(".t-zone").bounding_box()
        for i, (x, y) in enumerate(points):
            page.mouse.move(b["x"]+b["width"]*x, b["y"]+b["height"]*y)
            if not i:
                page.mouse.down()
        page.mouse.up()

    click("open:estate")
    initial = click("travel:tide", "new")["state"]
    button("tide-trace").wait_for()
    fit()
    page.locator('.tide input[type="range"]').fill("70")
    stroke([(.5+.32*cos(i*tau/10), .5+.32*sin(i*tau/10)) for i in range(7)])
    assert draft()["turns"] == 0
    stroke([(.5+.32*cos(i*tau/10), .5+.32*sin(i*tau/10)) for i in range(11)])
    assert draft()["turns"] == 1 and draft()["ichor"] == 70
    click("tide-trace")
    curve = [(.5+.37*cos(tau*i/32), .5+.28*sin(tau*i/16)) for i in range(33)]
    stroke(curve[:14])
    assert button("tide-cast").is_disabled()
    partial = draft()
    assert partial["path"]
    page.keyboard.press("F2")
    click("save:slot1")
    button("load:slot1").wait_for()
    page.reload()
    page.set_viewport_size({"width": 360, "height": 780})
    click("open:saves")
    original = click("load:slot1", "load")["state"]
    button("tide-cast").wait_for()
    assert draft() == partial and original["inventory"] == initial["inventory"]
    stroke(curve[13:])
    assert button("tide-cast").is_enabled()
    fit()
    capture("trace-mobile")
    seed = page.locator(".t-seed input")
    seed.focus()
    seed.fill("1844674407370955161")
    seed.press("6")
    seed.press("Enter")
    page.keyboard.press("e")
    assert seed.input_value() == "18446744073709551616"
    assert draft()["seed"] == "42" and button("tide-cast").is_disabled()
    seed.fill("18446744073709551615")
    assert draft()["seed"] == "18446744073709551615"
    born = click("tide-cast", "tide_cast")
    uid = born["result"]
    first = born["state"]["entities"][uid]
    assert first["tide"]["motif"] == "eight" and first["tide"]["pollution"] == 30
    assert first["anatomy"]["eyes"] == 4 and first["anatomy"]["scale_percent"] == 125
    assert born["state"]["vials"] == {"LIQ-001": 30, "LIQ-002": 70}
    button("tide-zoom").wait_for()
    fit()
    capture("raie-mobile")
    click("tide-zoom")
    with page.expect_download() as shot:
        page.keyboard.press("F8")
    assert shot.value.suggested_filename.startswith("Abyssarium-Marees-")
    assert shot.value.path().read_bytes().startswith(b"\x89PNG")
    page.keyboard.press("Escape")
    assert click("claim:tide", "claim")["result"] == 85
    click("tide-build", "build_habitat")
    placed = click("tide-house", "transfer")["state"]
    e = placed["entities"][uid]
    assert e["tidePlaced"] and e["contamination"] == first["contamination"] + 30
    assert placed["credits"] == initial["credits"] + 5
    click("tide-new")
    page.locator('.tide input[type="range"]').fill("30")
    for _ in range(4):
        click("tide-turn:1")
    page.keyboard.press("e")
    page.keyboard.press("1")
    button("tide-cast").wait_for()
    second = click("tide-cast", "tide_cast")["state"]
    assert second["vials"] == {"LIQ-001": 0, "LIQ-002": 0}
    assert len(second["entities"]) == 2
    assert second["inventory"]["LIQ-001"] == placed["inventory"]["LIQ-001"]
    click("tide-shoal")
    button("tide-back").wait_for()
    click("tide-notes")
    page.locator('#panel:has-text("Observations · 2 / 4")').wait_for()
    click("tide-copy:" + uid)
    assert draft()["path"] == first["tide"]["path"]
    replay = click("tide-cast", "tide_cast")
    assert replay["state"]["entities"][replay["result"]]["genome"] == first["genome"]
    page.keyboard.press("F2")
    with page.expect_download() as saved:
        click("backup-export")
    assert saved.value.path().stat().st_size > 1000
    assert not errors, errors
    print("Brass wheel, interrupted freehand seal, mobile, shared vials, portrait, shoal and v7 replay OK")


if __name__ == "__main__":
    run(journey)
