"""The optional shift can be played to completion with no other save."""
from smoke import controls, run


def shift(page):
    button, click, capture, errors = controls(page)

    def save():
        return page.evaluate("JSON.parse(localStorage.getItem('abyssarium.1.auto'))")

    capture("menu")
    click("open:brief")
    capture("garde")
    assert not save()
    page.wait_for_function("()=>document.querySelector('.garde-art img')?.naturalWidth>0")
    click("watch")
    button("ward:1").wait_for()
    info = save()
    assert (info["total"], info["credits"], info["scenario"],info["ward"]) == (3,430,"watch","spectral")
    assert len(info["journal"]) == 3
    capture("premiere-garde")
    click("open:report")
    assert not page.locator(".shift-list .done").count()
    click("ward:1")
    click("isolate")
    click("mark:5")
    page.locator('[data-progress="1"]').wait_for()
    click("close")
    page.reload()
    click("load:auto")
    button("ward:1").wait_for()
    click("use")
    page.locator('[data-progress="1"]').wait_for()
    click("mark:0")
    page.locator('[data-progress="2"]').wait_for()
    click("mark:1")
    button("breach").wait_for()
    click("ward-feed")
    page.locator('#hud .shift-link:has-text("2 / 3")').wait_for(state="attached")
    click("close")
    click("open:report")
    assert page.locator(".shift-list .done").count() == 2
    click("open:contracts")
    click("claim:warden")
    page.locator('#panel[data-page="report"]').wait_for()
    assert page.locator(".shift-list .done").count() == 3
    assert save()["credits"] == 470
    capture("releve")
    click("close")
    click("open:pause")
    click("home")
    click("open:brief")
    assert page.locator('.overwrite').is_visible()
    click("close")
    assert save()["credits"] == 470
    click("load:auto")
    assert "Garde accomplie" in button("open:report").inner_text()
    click("ward:2")
    click("ward-room")
    click("tab:build")
    page.locator("#roomName").fill("Vivarium")
    old = save()["credits"]
    click("build")
    page.wait_for_function("old=>JSON.parse(localStorage.getItem('abyssarium.1.auto')).credits<old", arg=old)
    click("close")
    click("go:gallery")
    click("aisle:1")
    click("ward:3")
    assert "Vivarium" in page.locator(".ward-head").inner_text()
    assert save()["ward"] == "Vivarium"
    page.keyboard.press("ArrowLeft")
    assert "Enclos des braises" in page.locator(".ward-head").inner_text()
    assert not errors, errors
    print("First shift, journal, mission, resumed seal, stipend, cancellation, free play and multiple aisles OK")


def test_shift(page):
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
        JSON.stringify({quality:'0.55',motion:false}))""")
    page.reload()
    shift(page)


if __name__ == "__main__":
    run(test_shift)
