"""Rearrange the glass wing, keep the way home and harvest in a resumed game."""
from smoke import controls, run


def journey(page):
    button, click, capture, errors = controls(page)
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
        JSON.stringify({quality:'0.55',motion:false,cinema:false}))""")
    page.reload()

    def here(room):
        page.locator(f'.wing-bottom[data-room="{room}"]').wait_for()

    def save():
        return page.evaluate("JSON.parse(localStorage.getItem('abyssarium.1.auto'))")

    click("open:estate")
    capture("plan-aile")
    click("travel:wing")
    here("gate")
    assert save()["place"] == "wing"
    capture("aile")
    click("open:blueprint")
    assert page.locator(".wing-grid .mineral").inner_text().startswith("C3")
    click("wing-build")
    assert not button("wing-slot:0").count()
    page.keyboard.press("1")
    assert "chemin" in page.locator("#toast").inner_text()
    page.keyboard.press("Escape")
    assert button("wing-power").is_visible()

    # Start over the conservatory roof and cross the board to the vein.
    page.mouse.move(366, 291)
    page.mouse.down()
    page.mouse.move(490, 342)
    button("wing-slot:8").wait_for()
    capture("amenager")
    page.mouse.move(777, 477)
    page.mouse.up()
    page.locator(".vein.active").wait_for()
    assert "C3" in button("wing-walk:dome").inner_text()
    # Both modules now have a direct bridge to the gate.
    page.mouse.click(560, 313)
    here("store")
    page.keyboard.press("e")
    page.locator(".wing-crop:has-text('Graine')").wait_for()
    click("wing-walk:dome")
    assert "sas" in page.locator("#toast").inner_text()
    page.keyboard.press("ArrowDown")
    here("gate")
    page.keyboard.press("ArrowRight")
    here("dome")
    planted = click("wing-plant", "wing_plant")["state"]["wing"]
    assert planted["growth"] == 0 and not planted["seed"]
    capture("orchidee")
    page.keyboard.press("r")
    page.keyboard.press("7")
    page.locator('.wing-route .here:has-text("A3")').wait_for()
    here("dome")
    page.keyboard.press("ArrowRight")
    here("gate")
    cut = click("wing-power", "wing_power")["state"]["wing"]
    assert not cut["power"] and cut["rooms"]["dome"] == 6
    click("open:clock")
    frozen = click("tick:3", "tick")["state"]["wing"]
    assert frozen == cut
    click("close")
    click("wing-walk:dome")
    here("dome")
    page.keyboard.press("F2")
    click("save:slot1")
    button("load:slot1").wait_for()
    page.reload()
    page.set_viewport_size({"width": 360, "height": 780})
    click("open:saves")
    restored = click("load:slot1", "load")["state"]["wing"]
    assert restored == dict(frozen, at="dome")
    here("dome")
    capture("mobile-coupure")
    click("wing-walk:gate")
    here("gate")
    click("wing-power", "wing_power")
    click("open:clock")
    state = click("tick:3", "tick")["state"]
    assert state["wing"]["growth"] == 3
    click("close")
    click("wing-edit:dome")
    click("wing-slot:8", "wing_move")
    click("wing-walk:dome")
    here("dome")
    capture("mobile-fleur")
    result = click("wing-harvest", "wing_harvest")
    assert result["result"]["quantity"] == 3
    assert result["state"]["inventory"]["MIN-001"] == 8
    assert "B1" in button("open:blueprint").inner_text()
    click("open:contracts")
    assert click("claim:architect", "claim")["state"]["credits"] == 545
    assert button("claim:architect").is_disabled()
    click("close")
    click("wing-edit:dome")
    click("wing-edit:store")
    click("wing-slot:8", "wing_move")
    page.locator('.wing-route .here:has-text("B2")').wait_for()
    click("sanctuary")
    button("go:ritual").wait_for()
    page.keyboard.press("u")
    here("dome")
    assert not errors, errors
    print("Glass wing, picking, drag, keyboard, outage, manual save, harvest, claim, swap and exit OK")


if __name__ == "__main__":
    run(journey)
