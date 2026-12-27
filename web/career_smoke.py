"""Promote in the grimoire and transfer a balanced ledger to a different profile."""
from smoke import controls, run


def journey(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(120000)
    settings = """localStorage.setItem('abyssarium.1.settings',
        JSON.stringify({quality:'0.55',manualClock:true,motion:false,cinema:false,volume:0}))"""
    page.evaluate(settings)
    page.reload()
    start = click("new", "new")["state"]
    click("go:market")
    click("trade:MIN-002")
    final = click("buy", "trade")["state"]
    click("close")
    click("go:alchemy")
    click("craft", "transform")
    click("close")
    page.keyboard.press("k")
    assert page.locator(".career-current h3").inner_text() == "Initié"
    assert page.locator(".career li").count() == 10
    page.locator(".career summary").last.click()
    capture("comptes")
    click("close")
    page.keyboard.press("F2")
    with page.expect_download() as save:
        click("backup-export")
    context = page.context.browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=.78)
    try:
        mobile = context.new_page()
        mobile.add_init_script(settings)
        button, click, capture, other_errors = controls(mobile)
        mobile.set_default_timeout(120000)
        mobile.goto(page.url)
        click("open:saves")
        with mobile.expect_file_chooser() as picker:
            click("backup-import")
        picker.value.set_files(save.value.path())
        click("backup-confirm")
        resumed = click("load:slot1", "load")["state"]
        assert resumed["credits"] == final["credits"]
        mobile.wait_for_function("document.querySelector('#loading').hidden")
        mobile.keyboard.press("k")
        assert mobile.locator(".career-current h3").inner_text() == "Initié"
        mobile.locator(".career summary").first.click()
        assert mobile.locator("#panel .body").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
        capture("rangs")
        active = mobile.evaluate("JSON.parse(localStorage.getItem('abyssarium.1.auto')).career")
        assert active["spent"] == start["credits"]-final["credits"]
        assert active["dates"][1] == [0, final["credits"], 2]
        assert not errors + other_errors, errors + other_errors
        print("Rank, budget, unlock, books and cross-profile import OK")
    finally:
        context.close()


if __name__ == "__main__":
    run(journey, 1200, 900, scale=.61)
