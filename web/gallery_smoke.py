"""Containment gallery, concurrent breaches and resuming a partial seal."""
from smoke import controls, run


def journey(page):
    """Use only the player interface. Works with both web editions."""
    button, click, capture, errors = controls(page)

    def save():
        return page.evaluate("JSON.parse(localStorage.getItem('abyssarium.1.auto'))")

    def fit(selector):
        assert page.locator(selector).evaluate("e => e.scrollWidth <= e.clientWidth+1"), selector

    def phase(name, progress=0):
        page.locator(f'[data-phase="{name}"][data-progress="{progress}"]').wait_for()

    def marks():
        phase("isolated", 0)
        return page.locator(".sequence [data-mark]").evaluate_all("els=>els.map(e=>Number(e.dataset.mark))")

    def summon(family, room):
        click("go:ritual")
        page.locator('[data-field="archetype"]').select_option(family)
        for symbol in ("origin", "form", "stability"):
            click("glyph:" + symbol)
        click("invoke")
        click("use")
        if room == "Cellule 3":
            click("tab:build")
            click("build")
        click("move:" + room)
        button("go:gallery").wait_for()
        return save()["uid"]

    click("new")
    button("go:gallery").wait_for()
    click("open:estate")
    capture("plan-galerie")
    click("travel:gallery")
    click("use")
    assert button("go:ritual").is_visible() and not button("breach").count()
    click("close")
    click("sanctuary")
    uids = [summon(*pair) for pair in [
        ("INF-3", "physical"), ("SPE-1", "spectral"), ("INF-4", "Cellule 3"),
    ]]
    assert len(set(uids)) == save()["total"] == 3
    page.keyboard.press("Digit0")
    button("ward:2").wait_for()
    assert save()["place"] == "gallery"
    capture("galerie")
    desktop = page.viewport_size
    # The spectral cell occupies the middle of the gallery on a wide display.
    page.mouse.click(desktop["width"] / 2, desktop["height"] / 2)
    button("breach").wait_for()
    assert "Chambre spectrale" in page.locator(".ward-head").inner_text()
    capture("veille")
    click("breach")
    phase("warning")
    click("close")
    capture("alerte")
    click("ward:0")
    click("breach")
    phase("warning")
    click("isolate")
    first = marks()
    click("mark:" + str(first[0]))
    phase("isolated", 1)
    click("close")
    click("open:clock")
    click("tick:3")
    page.locator('.alarm[data-act="ward:1"]:has-text("Faille ouverte")').wait_for()
    click("close")
    capture("failles")
    with page.expect_download() as download:
        click("photo")
    assert download.value.suggested_filename.startswith("Abyssarium-galerie-")
    page.keyboard.press("F2")
    click("save:slot1")
    page.reload()
    click("open:saves")
    click("load:slot1")
    button("ward:2").wait_for()
    assert save()["ward"] == "physical"
    click("use")
    phase("isolated", 1)
    capture("verrous")
    click("mark:" + str(first[0]))
    assert marks() == first
    page.set_viewport_size({"width": 360, "height": 780})
    fit("#panel .body")
    capture("mobile-sceau")
    for i, symbol in enumerate(first):
        phase("isolated", i)
        page.keyboard.press("Digit" + str(symbol+1))
    button("breach").wait_for()
    click("close")
    fit(".ward-rail")
    capture("mobile-galerie")
    click("open:log")
    click("ward:1")
    phase("open")
    page.set_viewport_size(desktop)
    capture("choc")
    click("isolate")
    for i,symbol in enumerate(marks()):
        phase("isolated", i)
        click("mark:" + str(symbol))
    button("breach").wait_for()
    click("ward-wash")
    page.locator('.stat:has-text("Contamination") b:text-is("0 %")').wait_for()
    click("close")
    assert not page.locator("#hud .alarm").count()
    before = save()["credits"]
    page.keyboard.press("KeyC")
    click("claim:warden")
    page.locator('[data-act="claim:warden"]:disabled').wait_for()
    assert save()["credits"] == before + 40
    click("close")
    click("sanctuary")
    assert save()["place"] == "hall"
    assert not errors, errors
    print("Three residents, picking, two breaches, timed shock, save/load, mobile, seal and reward OK")


def gallery(page):
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
        JSON.stringify({quality:'0.55',motion:false}))""")
    page.reload()
    journey(page)


if __name__ == "__main__":
    run(gallery)
