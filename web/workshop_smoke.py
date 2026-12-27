"""Handle one vial, draw a trefoil, ship a mixed parcel and unpack it after a restart."""
from math import cos, sin, pi
from smoke import controls, run


def journey(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(120000)
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
        JSON.stringify({quality:'0.55',motion:false,cinema:false}))""")
    page.reload()
    click("open:estate")
    click("travel:tide", "new")
    click("tide-take:LIQ-001", "handle_flask")
    zone = page.locator(".t-apparatus")
    box = zone.bounding_box()
    x, y = box["x"] + box["width"] * .3, box["y"] + box["height"] * .18
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x, y + max(100, zone.evaluate("el=>el.clientHeight") * .65) * .5, steps=4)
    with page.expect_response(lambda r: r.url.endswith("/api/action")) as event:
        page.mouse.up()
    assert event.value.json()["state"]["flask"]["poured"] == 50
    capture("dosage")
    dropped = click("tide-drop", "handle_flask")["state"]["flask"]
    assert dropped == dict(liquid="LIQ-001", left=47, poured=50, lost=3, dropped=True)
    page.reload()
    page.set_viewport_size({"width": 390, "height": 844})
    assert click("load:auto", "load")["state"]["flask"] == dropped
    capture("fiole-mobile")
    click("tide-pick", "handle_flask")
    click("tide-pour:10", "handle_flask")
    assert click("tide-return", "handle_flask")["state"]["vials"]["LIQ-001"] == 97
    assert page.locator('.tide input[type="range"]').input_value() == "60"
    click("tide-trace")
    box = page.locator(".t-zone").bounding_box()
    for i in range(49):
        t = i * pi / 48
        r = .40 * cos(3 * t)
        page.mouse.move(box["x"] + box["width"] * (.5 + r*cos(t)),
                        box["y"] + box["height"] * (.5 + r*sin(t)))
        if not i:
            page.mouse.down()
    page.mouse.up()
    assert button("tide-cast").is_enabled()
    capture("trefle-mobile")
    birth = click("tide-cast", "tide_cast")
    assert birth["state"]["entities"][birth["result"]]["tide"]["motif"] == "trefoil"
    assert birth["state"]["vials"]["LIQ-001"] == 37
    click("open:estate")
    click("travel:depot")
    click("desk:new")
    page.locator('[data-field="ingredient"]').select_option("MIN-001")
    page.locator('[data-field="parcelMate"]').select_option("LIQ-001")
    assert page.locator("#panel .body").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
    reply = click("order-group:LIQ-001", "order_group")
    ids = reply["result"]
    later = max(reply["state"]["orders"], key=lambda o: o["remaining"])
    click("shipment:" + later["id"])
    click("tick:" + str(later["remaining"]), "tick")
    previous = click("carry-orders", "carry_orders")["state"]
    assert previous["cargo"] == ids
    click("wing-walk:store", "wing_walk")
    button("wing-unpack").wait_for()
    capture("caisse-mobile")
    page.reload()
    assert click("load:auto", "load")["state"]["cargo"] == ids
    final = click("wing-unpack", "unload_orders")["state"]
    assert "cargo" not in final and final["deliveries"] == 2 and not final["orders"]
    for key in ("MIN-001", "LIQ-001"):
        assert final["inventory"][key] == previous["inventory"][key] + 1
    assert not errors, errors
    print("Vial conservation, real trefoil stroke and mixed delivery after reload OK")


if __name__ == "__main__":
    run(journey)
