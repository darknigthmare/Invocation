"""Check the real options, WebGL 2 shader paths and repeatability of F8 exports."""
from smoke import controls, run


def journey(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(120000)
    # Settings from 0.13 omit both new keys. Freeze the same three nests
    # to compare images without camera movement or moving particles.
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
      JSON.stringify({quality:'1',motion:false,cinema:true}))""")
    page.reload()
    click("open:estate")
    click("travel:dream", "new")
    button("dream-weave").wait_for()
    assert page.evaluate("""!!document.querySelector('#viewport canvas')
        .getContext('webgl2').getExtension('EXT_color_buffer_float')""")

    def options():
        page.keyboard.press("Escape")
        click("open:settings")

    def snap():
        button("dream-weave").wait_for()
        with page.expect_download() as shot:
            page.keyboard.press("F8")
        data = shot.value.path().read_bytes()
        assert data[:8] == b"\x89PNG\r\n\x1a\n" and len(data) > 40000
        assert page.evaluate("""document.querySelector('#viewport canvas')
            .getContext('webgl2').getError()""") == 0
        return data

    full = snap()
    shadows, air = button("toggle:shadows"), button("toggle:atmosphere")
    options()
    assert all(c.get_attribute("aria-pressed") == "true" for c in (shadows, air))
    capture("reglages")
    click("toggle:atmosphere")
    click("close")
    shade_only = snap()
    options()
    click("toggle:shadows")
    click("close")
    neither = snap()
    options()
    click("toggle:atmosphere")
    click("close")
    air_only = snap()
    assert len({full, air_only, shade_only, neither}) == 4
    options()
    click("toggle:shadows")
    click("toggle:cinema")
    assert shadows.is_disabled() and air.is_disabled()
    click("toggle:cinema")
    quality = page.locator('[data-field="quality"]')
    quality.select_option("0.55")
    assert shadows.is_disabled() and air.is_disabled()
    click("close")
    assert snap() != full
    options()
    quality.select_option("0.8")
    assert shadows.is_enabled() and air.is_enabled()
    click("close")
    snap()
    options()
    quality.select_option("1.25")
    click("close")
    snap()
    options()
    quality.select_option("1")
    click("close")
    assert snap() == full
    page.set_viewport_size({"width": 360, "height": 780})
    snap()
    options()
    click("toggle:shadows")
    page.reload()
    click("open:settings")
    assert shadows.get_attribute("aria-pressed") == "false"
    assert air.get_attribute("aria-pressed") == "true"
    capture("reglages-mobile")
    assert not errors, [str(e)[:800] for e in errors]
    print("WebGL 2 lighting combinations, quality tiers, F8, mobile and preferences OK")


if __name__ == "__main__":
    run(journey, 800, 500)
