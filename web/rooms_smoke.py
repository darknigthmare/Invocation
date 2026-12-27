"""Portable room and draft continuity between two HTTP browser profiles."""

from smoke import controls, run

SETTINGS = """localStorage.setItem('abyssarium.1.settings',JSON.stringify({
  motion:false,cinema:false,quality:'0.55',manualClock:true,volume:0,captions:true}))"""


def seed(source, place):
    save = None

    def send(action, **args):
        nonlocal save
        data = source.request.post(
            source.url + "api/action", data={"action": action, "args": args, "save": save}
        ).json()
        assert "error" not in data, data
        save = data["save"]
        return data.get("result")

    return dict(scenario(send, place), save=save)


def scenario(send, place):
    send("new")
    file = {"place": place, "time": 100000}
    if place == "gantry":
        ids = send("order_group", items={"MIN-001": 2, "LIQ-001": 1})
        send("tick", count=10)
        send("carry_orders", ids=ids)
        send("place_orders", ids=ids, pose=dict(room="gate", x=0, z=5201, turn=767))
        file["gantryPose"] = dict(x=0, z=6296 / 1000, pitch=-0.884, yaw=0)
    elif place == "basket":
        send("set_pack", pack="DLC08", enabled=True)
        uid = send("summon", archetype="CHI-1", seed=2, ingredients={"MIN-001": 1})
        send("transfer", uid=uid, habitat="physical")
        send("basket_begin", uid=uid, serial=0)
        send("basket_search", serial=1, step=0, site=0)
        file["uid"] = uid
    else:
        file["walk"] = dict(members=[], gestures=["bow", None], stop=1, overhead=True, side=-1)
    return file


def journey(page):
    _, click, _, errors = controls(page)
    page.set_default_timeout(180000)
    page.add_init_script(SETTINGS)
    for place in ["gantry", "basket", "gallery"]:
        fixture = seed(page, place)
        page.evaluate("o=>localStorage.setItem('abyssarium.1.auto',JSON.stringify(o))", fixture)
        page.reload()
        previous = click("load:auto", "load")["state"]
        page.wait_for_function("document.querySelector('#loading').hidden")
        page.keyboard.press("F2")
        with page.expect_download() as save:
            click("backup-export")
        browser = page.context.browser
        context = browser.new_context(
            viewport={"width": 390, "height": 844}, device_scale_factor=0.49
        )
        try:
            other = context.new_page()
            other.add_init_script(SETTINGS)
            button, press, capture, mobile_errors = controls(other)
            other.set_default_timeout(180000)
            other.goto(page.url)
            press("open:saves")
            with other.expect_file_chooser() as picker:
                press("backup-import")
            picker.value.set_files(save.value.path())
            press("backup-confirm")
            current = press("load:slot1", "load")["state"]
            other.wait_for_function("document.querySelector('#loading').hidden")
            assert current["inventory"] == previous["inventory"]
            assert current["cycles"] == previous["cycles"]
            file = other.evaluate("JSON.parse(localStorage.getItem('abyssarium.1.auto'))")
            assert file["place"] == place
            if place == "gantry":
                assert (
                    current["crate"] == previous["crate"] and current["cargo"] == previous["cargo"]
                )
                assert file["gantryPose"] == fixture["gantryPose"]
                capture("fret-transfert")
                press("gantry-lift", "lift_orders")
                press("gantry-guide")
                final = press("gantry-unpack", "unload_orders")["state"]
                assert final["deliveries"] == 2
                for k, n in {"MIN-001": 2, "LIQ-001": 1}.items():
                    assert final["inventory"][k] == previous["inventory"][k] + n
            elif place == "basket":
                assert current["basket"] == previous["basket"]
                button("basket-search:2").wait_for()
                assert other.locator(".desk-clue").inner_text() == "2 pas"
                assert press("basket-search:2", "basket_search")["result"] == 0
            else:
                assert file["walk"] == fixture["walk"]
                press("walk-choose:11")
                assert not button("walk-next").is_disabled()
            assert not mobile_errors, mobile_errors
            assert not errors, errors
            print(
                place,
                "position, inventory, clock and next action after F2 transfer OK",
                flush=True,
            )
        finally:
            context.close()


if __name__ == "__main__":
    run(journey, 860, 604, scale=0.48, software_ui=True)
