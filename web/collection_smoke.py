"""Filter a CORE card with a real occupant, change presets, then return to the same resident."""

from smoke import controls, run


def journey(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(120000)
    initial = page.request.post(
        page.url + "api/action", data={"action": "new", "args": {"scenario": "watch"}}
    ).json()
    uid = next(
        k for k, e in initial["state"]["entities"].items() if e["genome"]["family"] == "INF-3"
    )
    result = page.request.post(
        page.url + "api/action",
        data={"action": "rename", "args": {"uid": uid, "name": "Pépin"}, "save": initial["save"]},
    ).json()
    page.evaluate(
        """file=>{
       localStorage.setItem('abyssarium.1.auto',JSON.stringify(file))
       localStorage.setItem('abyssarium.1.settings',JSON.stringify({
         quality:'0.55',motion:false,cinema:false,manualClock:true,volume:0,captions:true,textSize:'130'}))
    }""",
        dict(save=result["save"], uid=uid, place="hall", time=1),
    )
    page.reload()
    click("load:auto", "load")
    page.wait_for_function("document.querySelector('#loading').hidden")
    click("go:grimoire")
    click("tab:heraldry")
    menu = page.locator('select[data-field="folio"]')
    menu.select_option("INF-3")
    before = initial["state"]["entities"][uid]
    masked = click("mask-family:INF-3", "mask_family")["state"]
    assert masked["masked_families"] == ["INF-3"]
    assert masked["entities"][uid]["genome"] == before["genome"]
    assert menu.locator("option").count() == 211
    assert menu.input_value() != "INF-3"
    assert not page.locator('#panel [data-act="target:INF-3"]').count()
    click("tab:packs")
    click("veil:adult", "set_filter")
    choose = page.locator('select[data-field="collectionKey"]')
    assert choose.locator("option").count() == 13
    choose.select_option("comedy")
    page.locator(".veil-presets").evaluate('el=>el.scrollIntoView({block:"start"})')
    capture("profils")
    for width, height in ((390, 844), (667, 320), (320, 720)):
        page.set_viewport_size(dict(width=width, height=height))
        assert page.locator("#panel .body").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
    picked = click("collection:comedy", "set_collection")["state"]
    assert picked["enabled_packs"] == ["CORE", "DLC08", "DLC10"]
    assert picked["masked_families"] == ["INF-3"] and picked["content_filters"] == ["adult"]
    choose.select_option("chaos")
    applied = click("collection:chaos", "set_collection")["state"]
    assert len(applied["enabled_packs"]) == 12 and len(applied["active_packs"]) == 10
    assert "DLC02" not in applied["active_packs"] and "DLC07" not in applied["active_packs"]
    page.set_viewport_size(dict(width=390, height=844))
    button("mask-family:INF-3").evaluate('el=>el.scrollIntoView({block:"center"})')
    capture("profils-mobile")
    page.reload()
    stored = click("load:auto", "load")["state"]
    assert stored["masked_families"] == ["INF-3"]
    page.wait_for_function("document.querySelector('#loading').hidden")
    click("go:habitat")
    assert "Pépin" not in page.locator("#panel").inner_html()
    assert not button("inspect").count()
    click("play", "play")
    click("show-packs")
    unmasked = click("mask-family:INF-3", "mask_family")["state"]
    assert unmasked["entities"][uid]["name"] == "Pépin"
    assert unmasked["entities"][uid]["genome"] == before["genome"]
    assert not unmasked.get("masked_families")
    assert unmasked["content_filters"] == ["adult"]
    click("tab:heraldry")
    menu.select_option("INF-3")
    assert button("target:INF-3").count()
    assert not errors, errors
    print("CORE portrait, profile previews, 12 packs, 2 masks, small screens and autosave OK")


if __name__ == "__main__":
    run(journey, 1120, 784, scale=0.72, software_ui=True)
