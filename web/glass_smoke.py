"""Play the broken pane and its three repairs, including a reload."""
from smoke import controls, run


def glass(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(180000)

    def visit():
        # Automatic ticks can replace the HUD button between two animation
        # frames on a software renderer. Activate the current visible node.
        page.wait_for_function("document.querySelector('#loading').hidden")
        button("ward:1").evaluate("node => node.click()")

    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
        JSON.stringify({quality:'0.55',motion:true,cinema:false,volume:0,captions:true}))""")
    page.reload()
    click("open:brief")
    click("watch", "new")
    button("ward:1").wait_for()
    click("open:clock")
    state = click("tick:3", "tick")["state"]
    assert state["breaches"]["spectral"]["aggravated"]
    click("close")
    page.wait_for_function("document.querySelector('#loading').hidden")
    capture("choc")
    visit()
    page.locator('[data-phase="open"]').wait_for()
    click("isolate")
    page.locator('[data-phase="isolated"]').wait_for()
    for i, mark in enumerate(state["breaches"]["spectral"]["target"]):
        state = click(f"mark:{mark}", "press_symbol")["state"]
        if i < 2:
            page.locator(f'[data-progress="{i+1}"]').wait_for()
        if i == 0:
            click("close")
            page.reload()
            click("load:auto", "load")
            button("ward:1").wait_for()
            visit()
            page.locator('[data-progress="1"]').wait_for()
            capture("reparation")
    assert "spectral" not in state["breaches"]
    click("close")
    capture("restauration")
    assert not errors, errors
    print("Breach, three repairs and partial reload OK")


if __name__ == "__main__":
    run(glass, 1060, 720)
