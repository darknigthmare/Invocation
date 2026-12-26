"""Visit the three relics, forge the hourglass and verify its lasting effect."""
from smoke import controls, run


def relics(page):
    button, click, capture, errors = controls(page)
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
        JSON.stringify({quality:'0.55',motion:false}))""")
    page.reload()
    start = click("new", "new")["state"]
    click("go:alchemy")
    click("tab:relics")
    for item in ("ring", "mirror", "hourglass"):
        click("relic:" + item)
        assert button("forge").is_enabled() == (item == "hourglass")
        click("admire")
        capture(item)
        page.keyboard.press("Escape")
    created = click("forge", "craft_relic")["state"]
    assert created["credits"] == start["credits"] - 25
    assert created["inventory"]["MIN-001"] == start["inventory"]["MIN-001"] - 2
    assert created["inventory"]["POU-004"] == start["inventory"]["POU-004"] - 1
    assert created["relics"] == ["hourglass"] and not created["equipped"]
    assert click("equip", "equip_relic")["state"]["equipped"] == "hourglass"
    capture("atelier")
    print("Three models, material cost and equipment OK")
    click("close")
    page.keyboard.press("7")
    click("bed:0")
    boosted = click("sow:moon", "sow")["state"]["plots"][0]
    assert boosted["boosted"] and boosted["remaining"] == 3
    click("close")
    page.keyboard.press("2")
    click("tab:relics")
    assert click("equip", "equip_relic")["state"]["equipped"] is None
    click("close")
    page.reload()
    saved = click("load:auto", "load")["state"]
    assert saved["plots"][0]["boosted"] and saved["relics"] == ["hourglass"]
    page.keyboard.press("7")
    click("bed:1")
    normal = click("sow:moon", "sow")["state"]["plots"][1]
    assert not normal.get("boosted")
    assert normal["remaining"] == 4
    click("bed:0")
    plots = click("tick:3", "tick")["state"]["plots"]
    assert plots[0]["ready"] and not plots[1]["ready"]
    assert not errors, errors
    print("Saved boost limited to planting while equipped OK")


if __name__ == "__main__":
    run(relics, 1100, 720)
