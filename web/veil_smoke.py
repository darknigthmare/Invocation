"""Reversible theme filters on the live catalog and a previously summoned resident."""

from smoke import controls, run


def journey(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(120000)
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
    for pack in ("DLC02", "DLC07", "DLC08"):
        request("set_pack", pack=pack, enabled=True)
    args = dict(archetype="CHI-1", seed=18, ingredients={"MIN-001": 1})
    uid = request("summon", **args)["result"]
    request("rename", uid=uid, name="Prunelle")
    request("annotate", uid=uid, note="Souvenir lilas")
    before = request("transfer", uid=uid, habitat="physical")["state"]["entities"][uid]
    journal = [dict(uid=uid, cycle=0, args=args)]
    page.evaluate(
        """file=>{
       localStorage.setItem('abyssarium.1.auto',JSON.stringify(file))
       localStorage.setItem('abyssarium.1.settings',JSON.stringify({
         quality:'0.55',motion:false,cinema:false,manualClock:true,volume:0,captions:true,textSize:'130'}))
    }""",
        dict(save=save, uid=uid, place="hall", time=1, journal=journal),
    )
    page.reload()
    click("load:auto", "load")
    page.wait_for_function("document.querySelector('#loading').hidden")
    click("go:grimoire")
    click("tab:heraldry")
    menu = page.locator('select[data-field="folio"]')
    menu.select_option("CHI-1")
    click("tab:packs")
    page.set_viewport_size({"width": 390, "height": 844})
    hidden = click("veil:adult", "set_filter")["state"]
    assert hidden["active_packs"] == ["CORE", "DLC08"]
    assert len(hidden["enabled_packs"]) == 4
    capture("voiles-collection")
    for width in (320, 390):
        page.set_viewport_size({"width": width, "height": 780})
        assert page.locator("#panel .body").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
    hidden = click("veil:chibi", "set_filter")["state"]
    assert (
        hidden["active_packs"] == ["CORE"] and hidden["entities"][uid]["genome"] == before["genome"]
    )
    assert button("pack:DLC08").get_attribute("aria-pressed") == "true"

    def redacted():
        text = page.locator("#panel").inner_html().lower()
        assert not any(
            part in text
            for part in ("chi-1", "prunelle", "mini cerbère", "souvenir lilas", "kaw-1")
        ), text[:250]

    for tab in ("grimoire", "heraldry", "journal", "lineage"):
        click("tab:" + tab)
        redacted()
        if tab == "heraldry":
            assert menu.input_value() != "CHI-1"
    page.reload()
    loaded = click("load:auto", "load")["state"]
    assert loaded["content_filters"] == ["adult", "chibi"]
    page.wait_for_function("document.querySelector('#loading').hidden")
    click("go:habitat")
    for tab in ("profile", "evolve", "rooms", "habitat"):
        click("tab:" + tab)
        redacted()
    assert not button("inspect").count()
    recovered = click("play", "play")["state"]
    assert recovered["entities"][uid]["energy"] < before["energy"]
    redacted()
    capture("voiles-soins")
    click("show-packs")
    click("pack:DLC02", "set_pack")
    resumed = click("veil:adult", "set_filter")["state"]
    assert resumed["active_packs"] == ["CORE", "DLC07"]
    restored = click("veil:chibi", "set_filter")["state"]
    assert restored["entities"][uid]["genome"] == before["genome"]
    assert restored["active_packs"] == ["CORE", "DLC07", "DLC08"]
    click("tab:journal")
    assert "Prunelle" in page.locator("#panel").text_content()
    click("close")
    click("go:habitat")
    click("tab:profile")
    assert page.locator("#nickname").input_value() == "Prunelle"
    assert page.locator("#field-note").input_value() == "Souvenir lilas"
    click("close")
    click("open:pause")
    click("home")
    click("open:grimoire")
    click("tab:heraldry")
    redacted()
    assert menu.locator("option").count() == 212
    click("tab:packs")
    assert button("pack:DLC08").get_attribute("aria-pressed") == "false"
    assert not errors, errors
    print(
        "Filters, eight panels, room care, mobile sizing, restored journal, notes and identity OK"
    )


if __name__ == "__main__":
    run(journey, 1120, 720, scale=0.65, software_ui=True)
