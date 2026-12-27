"""Carry a mixed shipment by hand through the reconstructed wing. No simulation time skip en route."""

from smoke import controls, run


def journey(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(160000)
    save = None

    def request(action, **args):
        nonlocal save
        data = page.request.post(
            page.url + "api/action", data={"action": action, "args": args, "save": save}
        ).json()
        assert "error" not in data, data
        save = data["save"]
        return data

    request("new")
    request("order_group", items={"MIN-001": 2, "LIQ-001": 1})
    request("tick", count=10)
    request("wing_move", room="lab", slot=1)
    first = request("wing_move", room="lab", slot=4)["state"]
    page.evaluate(
        """file=>{
       localStorage.setItem('abyssarium.1.auto',JSON.stringify(file))
       localStorage.setItem('abyssarium.1.settings',JSON.stringify({
         quality:'0.55',motion:false,cinema:false,manualClock:true,volume:0,captions:true}))
    }""",
        dict(save=save, place="depot", time=1),
    )

    def resume():
        page.reload()
        state = click("load:auto", "load")["state"]
        page.wait_for_function("document.querySelector('#loading').hidden")
        assert not errors, errors
        return state

    def in_bounds():
        boxes = page.locator(".gantry button").evaluate_all("""buttons=>buttons.map(b=>{
          const r=b.getBoundingClientRect()
          return [b.dataset.act,Math.round(r.x),Math.round(r.y),Math.round(r.right),Math.round(r.bottom),
                  document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===b]
        })""")
        print(page.viewport_size, boxes, flush=True)
        assert len(boxes) >= 6
        for _, x, y, right, bottom, ok in boxes:
            assert (
                x >= 0
                and y >= 0
                and right <= page.viewport_size["width"]
                and bottom <= page.viewport_size["height"]
            )
            assert ok and right - x >= 35 and bottom - y >= 35

    resume()
    click("desk:track")
    state = click("carry-gantry", "carry_orders")["state"]
    assert state["inventory"] == first["inventory"]
    button("gantry-place").wait_for()
    in_bounds()
    capture("passerelle")
    assert not errors, errors
    off = click("gantry-power", "wing_power")["state"]
    assert not off["wing"]["power"]
    click("gantry-power", "wing_power")
    grounded = click("gantry-place", "place_orders")["state"]
    assert grounded["crate"]["room"] == "gate"
    button("gantry-turn").wait_for()
    with page.expect_response(
        lambda r: (
            r.url.endswith("/api/action") and r.request.post_data_json["action"] == "turn_orders"
        )
    ) as event:
        page.keyboard.press("KeyR")
    turned = event.value.json()
    assert turned["state"]["crate"]["turn"] == (grounded["crate"]["turn"] + 900) % 3600
    page.wait_for_function(
        "s=>JSON.parse(localStorage.getItem('abyssarium.1.auto')).save===s", arg=turned["save"]
    )
    page.evaluate("""const k='abyssarium.1.settings'
        localStorage.setItem(k, JSON.stringify({...JSON.parse(localStorage.getItem(k)),textSize:'130',contrast:true}))""")
    page.set_viewport_size(dict(width=320, height=686))
    state = resume()
    assert state["crate"] == turned["state"]["crate"]
    button("gantry-lift").wait_for()
    in_bounds()
    capture("passerelle-sol")
    click("go:wing")
    click("go:gantry")
    state = click("gantry-lift", "lift_orders")["state"]
    assert "crate" not in state
    button("gantry-throw").wait_for()
    in_bounds()
    capture("passerelle-mobile")
    page.set_viewport_size(dict(width=667, height=320))
    in_bounds()
    thrown = click("gantry-throw", "place_orders")["state"]
    assert thrown["crate"]["z"] < grounded["crate"]["z"]
    button("gantry-guide").wait_for()
    click("gantry-guide")
    button("gantry-lift").wait_for()
    click("gantry-lift", "lift_orders")
    page.set_viewport_size(dict(width=390, height=844))
    button("gantry-guide").wait_for()
    rooms = []

    def on_response(r):
        if r.url.endswith("/api/action") and r.request.post_data_json["action"] == "wing_walk":
            rooms.append(r.request.post_data_json["args"]["room"])

    page.on("response", on_response)
    click("gantry-guide")
    button("gantry-unpack").wait_for()
    assert rooms == ["lab", "store"], rooms
    in_bounds()
    capture("passerelle-reserve")
    state = resume()
    assert state["inventory"] == first["inventory"] and state["wing"]["at"] == "store"
    final = click("gantry-unpack", "unload_orders")["state"]
    assert "cargo" not in final and "crate" not in final
    assert final["inventory"]["MIN-001"] == first["inventory"]["MIN-001"] + 2
    assert final["inventory"]["LIQ-001"] == first["inventory"]["LIQ-001"] + 1
    assert final["cycles"] == first["cycles"] and final["deliveries"] == 2
    button("gantry-seed").wait_for()
    assert not errors, errors
    print(
        "Gantry · rotated, reloaded, thrown, retrieved and delivered once via glasshouse",
        flush=True,
    )


if __name__ == "__main__":
    run(journey, 1120, 760, scale=0.48, software_ui=True)
