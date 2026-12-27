"""A departure, a fresh browser profile, a restored echo. Build HTTP dist before the test."""
from smoke import controls, run


def journey(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(180000)
    settings = """localStorage.setItem('abyssarium.1.settings',
      JSON.stringify({quality:'0.55',motion:false,cinema:false,volume:0}))"""
    page.evaluate(settings)
    page.reload()
    click("open:brief")
    state = click("watch", "new")["state"]
    uid = next(k for k, e in state["entities"].items() if e["habitat"] == "physical")
    button("ward:1").wait_for()
    page.wait_for_function("document.querySelector('#loading').hidden")
    click("open:estate")
    click("travel:crypt")
    click("use")
    click("attune:" + uid, "attune")
    click("engrave:" + uid, "engrave")
    page.locator(".echo-plate summary").click()
    start = click("farewell:" + uid, "farewell")["state"]
    capture("ambre")
    assert start["plates"][uid]["departed"] == start["cycles"] == start["plates"][uid]["recorded"]
    assert start["entities"][uid]["habitat"] is None
    click("imprint:first", "imprint")
    click("close")
    page.keyboard.press("F2")
    with page.expect_download() as save:
        click("backup-export")
    context = page.context.browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=.6)
    try:
        mobile = context.new_page()
        mobile.add_init_script(settings)
        button, click, capture, other_errors = controls(mobile)
        mobile.set_default_timeout(180000)
        mobile.goto(page.url)
        click("open:saves")
        with mobile.expect_file_chooser() as picker:
            click("backup-import")
        picker.value.set_files(save.value.path())
        click("backup-confirm")
        resumed = click("load:slot1", "load")["state"]
        assert resumed["inventory"] == start["inventory"]
        assert resumed["crypt"]["imprint"] == "first"
        click("use")
        for i, n in enumerate(resumed["crypt"]["target"]):
            for _ in range(min(n, 6-n)):
                click(("reverse:" if n > 3 else "forward:") + str(i), "turn_ring")
        assert button("restore").is_enabled()
        assert mobile.locator("#panel .body").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
        capture("ambre-mobile")
        reply = click("restore", "restore_echo")
        echo = reply["state"]["entities"][reply["result"]]
        assert echo["echo_of"] == uid and not echo["memory"]
        mobile.locator("#veil").wait_for(state="hidden")
        mobile.keyboard.press("l")
        mobile.locator(".kin-up").wait_for()
        assert button("kincompare:" + uid).is_visible()
        assert not errors + other_errors, errors + other_errors
        print("Amber record, safe departure, cross-profile restoration and lineage OK")
    finally:
        context.close()


if __name__ == "__main__":
    run(journey, scale=.48)
