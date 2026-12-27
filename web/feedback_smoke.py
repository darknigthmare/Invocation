"""Drive the real four-stage HUD at reproducible animation frame times."""
import os
from pathlib import Path
from smoke import controls, run


def journey(page):
    button, click, _, errors = controls(page)
    page.set_default_timeout(120000)
    out = os.environ.get("SCREENSHOTS")

    def snapshot(name):
        if out:
            page.screenshot(path=Path(out) / (name + ".png"), animations="disabled")

    # Keep network, WebGL, the simulation and timers real. Only freeze the
    # frame timestamps at the four inspection points, including on slow CI.
    page.add_init_script("""{
      const request = window.requestAnimationFrame.bind(window)
      window.requestAnimationFrame = fn => request(ms => fn(window.riteTime ?? ms))
    }""")
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
        JSON.stringify({volume:0, quality:'0.55',motion:true}))""")
    page.reload()
    click("open:settings")
    for option in ("captions", "diagnostics", "softFlashes"):
        assert button("toggle:" + option).get_attribute("aria-pressed") == "false"
        click("toggle:" + option)
    for name in ("effects", "ambienceLevel"):
        slider = page.locator(f'[data-range="{name}"]')
        slider.press("End")
        slider.press("ArrowLeft")
        assert slider.input_value() == "99"
    page.reload()
    click("open:settings")
    for option in ("captions", "diagnostics", "softFlashes"):
        assert button("toggle:" + option).get_attribute("aria-pressed") == "true"
    for name in ("effects", "ambienceLevel"):
        assert page.locator(f'[data-range="{name}"]').input_value() == "99"
    page.evaluate("document.fonts.ready")
    snapshot("reglages")
    click("close")
    click("new", "new")
    page.locator("#loading").wait_for(state="hidden")
    assert page.evaluate("""() => {
      const help = document.querySelector('.guide').getBoundingClientRect()
      const nav = document.querySelector('.lower nav').getBoundingClientRect()
      return help.right <= nav.left || help.bottom <= nav.top
    }""")
    page.keyboard.press("3")
    for glyph in ("origin", "form", "stability"):
        click("glyph:" + glyph)
    assert button("invoke").is_enabled()
    page.evaluate("""() => {
      const panel = document.querySelector('#rite')
      window.riteTime = 0
      new MutationObserver(() => {
        if (!window.epoch) window.epoch = performance.now()
      }).observe(panel, {attributes:true, attributeFilter:['data-phase']})
    }""")
    reply = click("invoke", "summon")
    uid = reply["result"]
    rite = page.locator("#rite")
    rite.wait_for()
    assert rite.get_attribute("data-family") == "infernal"
    phases = ["anticipation", "apparition", "stabilisation", "residu"]
    for i, phase in enumerate(phases):
        page.evaluate("ms => window.riteTime = window.epoch + ms", [180, 930, 1910, 2820][i])
        page.locator(f'#rite[data-phase="{phase}"]:visible').wait_for()
        assert rite.locator("i.current").count() == 1
        assert rite.locator("i.complete").count() == i
        assert "Stabilité" in rite.inner_text() and rite.locator("em").inner_text()
        if phase == "stabilisation":
            page.wait_for_timeout(500)
            snapshot("rite")
            page.set_viewport_size(dict(width=390, height=844))
            assert rite.evaluate("el => el.scrollWidth <= el.clientWidth")
            assert page.evaluate("""() => {
              const icons = Array.from(document.querySelectorAll('.lower nav button svg'))
              return icons.length === 10 && icons.every((svg,i) => {
                const b = svg.getBoundingClientRect()
                return Math.abs(b.x + b.width / 2 - (i + .5) * innerWidth / 10) < 2
              })
            }""")
            snapshot("rite-mobile")
    # Transfer is available before the residue finishes.
    page.keyboard.press("e")
    button("move:physical").wait_for()
    assert rite.is_hidden()
    page.evaluate("window.riteTime = undefined")
    moved = click("move:physical", "transfer")
    assert moved["state"]["entities"][uid]["habitat"] == "physical"
    assert "cellule" in page.locator("#audio-caption").text_content()
    assert "Satiété" in page.locator(".quick-needs").inner_text()
    snapshot("besoins")
    page.reload()
    loaded = click("load:auto", "load")["state"]
    assert list(loaded["entities"]) == [uid]
    assert rite.is_hidden() and page.locator("#audio-caption").is_hidden()
    page.set_viewport_size(dict(width=1280, height=800))
    click("go:habitat")
    click("care", "care")
    assert "soin" in page.locator("#audio-caption").text_content()
    assert page.evaluate("document.querySelector('canvas').getContext('webgl2').getError()") == 0
    assert not errors, errors
    print("Four phases, captions on mute, saved mixer, mobile, interrupt, transfer, restore and care OK")


if __name__ == "__main__":
    run(journey, 1280, 900)
