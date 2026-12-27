"""An animated maquette, an uncommitted draft through F2 and one exact birth."""

from smoke import controls, run


def journey(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(120000)
    page.on("pageerror", lambda e: print("ERROR", str(e)))
    page.on("console", lambda m: print("error", m.text[:140]) if m.type == "error" else None)
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
        JSON.stringify({quality:'0.55',manualClock:true,motion:false,cinema:false,volume:0,captions:true}))""")

    def snapshot():
        return page.evaluate("JSON.parse(localStorage.getItem('abyssarium.1.auto'))")

    def field(name):
        return page.locator(f'[data-clay="{name}"]')

    def check():
        bad = page.locator(
            ".clay-top,.clay-grid button,.clay-grid,#clay-tools,.clay-bench,.clay-stage"
        ).evaluate_all(
            """rows=>rows.filter(el=>el.offsetWidth && el.scrollWidth>el.clientWidth+1)
             .map(el=>[el.className,el.textContent.slice(0,20),el.scrollWidth,el.clientWidth])"""
        )
        assert not bad, bad
        assert page.locator("#clay-lens").bounding_box()["height"] > 85

    page.reload()
    click("open:brief")
    click("open:origins")
    click("will-pick:creative")
    before = click("will-start", "new")
    page.wait_for_function("document.querySelector('#loading').hidden")
    click("open:testament")
    click("will-route")
    field("rig").wait_for()
    check()
    field("rig").select_option("flying")
    field("family").select_option("REP-110")
    field("temper").select_option("territorial")
    field("wings").select_option("4")
    field("scale_percent").select_option("150")
    capture("statue")
    click("model-scale")
    gauge = page.locator("#clay-ruler")
    height = gauge.bounding_box()["height"]
    capture("statue-150")
    field("scale_percent").select_option("75")
    assert snapshot()["maquette"]["anatomy"]["scale_percent"] == 75
    assert abs(gauge.bounding_box()["height"] - height) < 0.01
    capture("statue-75")
    click("model-undo")
    click("model-scale")
    assert gauge.is_hidden()
    first = snapshot()["maquette"]
    click("model-surprise")
    second = snapshot()["maquette"]
    assert second != first
    click("model-undo")
    assert snapshot()["maquette"] == first
    click("model-redo")
    assert snapshot()["maquette"] == second
    click("model-undo")
    click("model-part:coat")
    click("model-hue:ivory")
    field("surface").select_option("crystal")
    seed = page.locator("#clay-seed")
    seed.fill(str(2**64))
    assert button("model-birth").is_disabled()
    seed.fill(str(2**64 - 1))
    seed.press("Enter")
    assert not button("model-birth").is_disabled()
    draft = snapshot()
    assert draft["save"] == before["save"]
    model = draft["maquette"]
    assert model["seed"] == str(2**64 - 1)
    assert model["anatomy"]["wings"] == 4 and model["anatomy"]["palette"] == "ivory"
    click("model-voice")
    assert page.locator("#clay-readout").text_content()
    click("model-light")
    click("model-pose")
    b = page.locator("#clay-lens").bounding_box()
    x, y = b["x"] + b["width"] * 0.42, b["y"] + b["height"] * 0.55
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x + 97, y + 65, steps=6)
    page.mouse.up()
    capture("statue-ivoire")
    with page.expect_download() as image:
        page.keyboard.press("F8")
    assert image.value.path().stat().st_size > 10000
    page.keyboard.press("F2")
    with page.expect_download() as transfer:
        click("backup-export")
    with page.expect_file_chooser() as picker:
        click("backup-import")
    picker.value.set_files(transfer.value.path())
    click("backup-confirm")
    page.evaluate("""const k='abyssarium.1.settings'
        localStorage.setItem(k,JSON.stringify({...JSON.parse(localStorage.getItem(k)),textSize:'130',contrast:true}))""")
    page.set_viewport_size(dict(width=320, height=700))
    page.reload()
    click("open:saves")
    click("load:slot1", "load")
    page.wait_for_function("document.querySelector('#loading').hidden")
    assert snapshot()["maquette"] == model
    page.keyboard.press("F3")
    click("model-open")
    field("rig").wait_for()
    assert field("family").input_value() == "REP-110"
    for width, height in ((390, 844), (667, 320), (320, 688)):
        page.set_viewport_size(dict(width=width, height=height))
        check()
    capture("statue-mobile")
    click("model-part:coat")
    check()
    assert seed.input_value() == model["seed"]
    birth = click("model-birth", "imprint")
    uid = birth["result"]
    creature = birth["state"]["entities"][uid]
    assert creature["anatomy"] == model["anatomy"] and creature["genome"]["seed"] == model["seed"]
    assert creature["personality"] == "territorial" and creature["genome"]["family"] == "REP-110"
    assert birth["state"]["inventory"] == before["state"]["inventory"]
    assert birth["state"]["legacy"]["shapes"] == ["flying"]
    page.reload()
    after = click("load:auto", "load")["state"]
    assert after["entities"][uid] == creature
    page.wait_for_function("document.querySelector('#loading').hidden")
    page.keyboard.press("F3")
    after = click("will-claim:0", "unseal")["state"]
    assert after["credits"] == 5045
    click("close")
    click("go:grimoire")
    click("tab:journal")
    click("model-copy:" + uid)
    field("rig").wait_for()
    assert snapshot()["maquette"] == model
    assert not errors, errors
    print("Sculpture: drag, variation, light, F8, 64-bit seed, F2, 4 wings and exact creation OK")


if __name__ == "__main__":
    run(journey, 1136, 780, scale=0.66, software_ui=True)
