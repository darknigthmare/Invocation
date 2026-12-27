"""Find the last verified copy in the real F2 dialog after two bad slots."""
from smoke import controls, run


def journey(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(120000)
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
        JSON.stringify({quality:'0.55',manualClock:true,motion:false,cinema:false,volume:0}))""")
    page.reload()
    click("open:brief")
    click("watch", "new")
    button("ward:1").wait_for()
    page.keyboard.press("u")
    click("open:myr")
    click("patrol", "wing_patrol")
    click("support", "wing_orders")
    expected = click("rescue-pair", "wing_duet")["state"]
    button("rescue-pair").wait_for(state="detached")
    page.evaluate("""()=>{
      localStorage.setItem('abyssarium.1.auto','{broken')
      localStorage.setItem('abyssarium.1.previous',JSON.stringify({save:'missing'}))
    }""")
    page.reload()
    click("open:saves")
    click("backup-check")
    entries = page.locator(".recovery-row")
    entries.first.wait_for()
    assert entries.count() == 2
    assert "Lecture impossible · Automatique, État précédent" in page.locator(".recover").inner_text()
    assert "Cycle 1" in entries.first.inner_text()
    assert "2 cristals" not in entries.first.inner_text()
    capture("secours")
    page.set_viewport_size({"width": 390, "height": 844})
    assert page.locator(".recover").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
    capture("secours-mobile")
    with page.expect_download() as save:
        click("backup-extract:0")
    assert "-secours-" in save.value.suggested_filename
    click("backup-rescue:0")
    click("backup-confirm")
    assert page.evaluate("localStorage.getItem('abyssarium.1.auto')") == "{broken"
    actual = click("load:slot1", "load")["state"]
    assert actual == expected
    assert not errors, errors
    print("Both local slots unreadable, two durable checkpoints, F2 export and recovery OK")


if __name__ == "__main__":
    run(journey, 1200, 900, scale=.74)
