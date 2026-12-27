"""Verify the optical controls, migration of old preferences and F8 output on WebGL 2."""
from smoke import controls, run


def journey(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(180000)
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
      JSON.stringify({quality:'1',motion:false,cinema:true,volume:0}))""")
    page.reload()
    click("open:settings")
    switches = [button("toggle:" + key) for key in ("ao", "reflections", "bloom")]
    assert all(c.get_attribute("aria-pressed") == "true" for c in switches)
    quality = page.locator('[data-field="quality"]')
    for level, allowed in [("0.55", [False]*3), ("0.8", [True, False, True]), ("1.25", [True]*3)]:
        quality.select_option(level)
        assert [c.is_enabled() for c in switches] == allowed
    quality.select_option("1")
    click("toggle:cinema")
    assert all(c.is_disabled() for c in switches)
    click("toggle:cinema")
    page.set_viewport_size({"width": 390, "height": 844})
    click("toggle:bloom")
    capture("surfaces-mobile")
    page.reload()
    click("open:settings")
    assert [c.get_attribute("aria-pressed") for c in switches] == ["true", "true", "false"]
    click("toggle:bloom")
    click("close")
    page.set_viewport_size({"width": 640, "height": 360})
    click("open:estate")
    click("travel:dream", "new")

    def snapshot():
        button("dream-weave").wait_for()
        with page.expect_download() as shot:
            page.keyboard.press("F8")
        data = shot.value.path().read_bytes()
        assert data[:8] == b"\x89PNG\r\n\x1a\n" and len(data) > 40000
        assert page.evaluate("""document.querySelector('#viewport canvas')
            .getContext('webgl2').getError()""") == 0
        return data

    original = snapshot()
    images = {original}
    previous = None
    for key in ("ao", "reflections", "bloom", None):
        page.keyboard.press("Escape")
        click("open:settings")
        if previous:
            click("toggle:" + previous)
        if key:
            click("toggle:" + key)
        click("close")
        result = snapshot()
        if key:
            images.add(result)
        else:
            assert original == result
        print("F8", key, len(result), flush=True)
        previous = key
    assert len(images) == 4
    assert not errors, errors
    print("Three visual effects, four quality levels and restored F8 OK")


if __name__ == "__main__":
    run(journey, 960, 720)
