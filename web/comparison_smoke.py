"""Browser regression test for ritual drafts, previous state and the 3D pair."""
from smoke import controls, run


def comparison(page):
    button, click, capture, errors = controls(page)
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
        JSON.stringify({quality:'0.55',motion:false,manualClock:true}))""")
    page.reload()
    start = click("new", "new")["state"]
    click("go:market")
    click("tab:bag")
    click("trade:MIN-002")
    click("hold")
    click("dose:1")
    assert "× 2" in page.locator(".carried").inner_text()
    page.reload()
    click("load:auto", "load")
    assert "× 2" in page.locator(".carried").inner_text()
    click("use")
    click("go:ritual")
    seed = "12345678901234567890"
    page.locator('[data-key="seed"]').fill(seed)
    page.select_option('[data-field="archetype"]', "COS-1")
    for glyph in ("origin", "form", "stability"):
        click("glyph:" + glyph)
    assert button("invoke").is_enabled()
    page.reload()
    restored = click("load:auto", "load")["state"]
    assert restored["inventory"] == start["inventory"]
    click("go:ritual")
    assert page.locator('[data-key="seed"]').input_value() == seed
    assert page.locator('[data-field="archetype"]').input_value() == "COS-1"
    assert button("invoke").is_enabled()
    first = click("invoke", "summon")
    uid = first["result"]
    assert first["state"]["inventory"]["MIN-002"] == start["inventory"]["MIN-002"] - 2
    assert first["state"]["entities"][uid]["genome"]["rig"] == "floating"
    print("Vial, draft, large seed and single deduction OK")

    click("go:ritual")
    click("minus:MIN-002")
    page.select_option('[data-field="archetype"]', "INF-3")
    page.locator('[data-key="seed"]').fill("42")
    for glyph in ("origin", "form", "stability"):
        click("glyph:" + glyph)
    second = click("invoke", "summon")
    click("go:grimoire")
    click("tab:journal")
    click("compare")
    assert page.locator("[data-portrait]").count() == 2
    capture("duo")
    click("pivot:-1")
    click("traits")
    assert page.locator(".trait-sheet .different").count() > 0
    assert "COS-1" in page.locator(".trait-sheet").inner_text()
    assert "INF-3" in page.locator(".trait-sheet").inner_text()
    click("differences")
    assert not page.locator(".trait-sheet tr:not(.different)").count()
    capture("traits")
    page.keyboard.press("Escape")
    assert not page.locator(".trait-sheet").count()
    with page.expect_download() as download:
        page.keyboard.press("F8")
    assert download.value.suggested_filename.startswith("Abyssarium-duo-")
    assert download.value.path().read_bytes().startswith(b"\x89PNG")
    page.set_viewport_size(dict(width=390, height=844))
    capture("duo-mobile")
    page.keyboard.press("Escape")
    assert button("compare").is_visible()
    print("Two rigs, anatomy, comparison filter, photo and mobile OK")

    # A damaged current slot should not hide or overwrite the fallback.
    page.evaluate("""localStorage.setItem('abyssarium.1.auto', '{')""")
    page.reload()
    click("open:saves")
    backup = click("load:previous", "load")["state"]
    assert uid in backup["entities"] and second["result"] not in backup["entities"]
    assert not errors, errors
    print("Previous world accessible after malformed autosave OK")


if __name__ == "__main__":
    run(comparison, 1100, 720, scale=0.65, software_ui=True)
