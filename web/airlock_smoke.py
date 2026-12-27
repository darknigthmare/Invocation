"""Cross each door in both directions. Reload when A and B are open."""
import os
from pathlib import Path
from smoke import controls, run


def prepare(page, family="REP-110", seed=12, step=None):
    """Create the subject with the public API. Leave every lock operation to the UI."""
    save = None

    def request(action, **args):
        nonlocal save
        data = page.request.post(page.url+"api/action", data={"action": action, "args": args, "save": save}).json()
        assert "error" not in data, data
        save = data["save"]
        return data

    request("new")
    uid = request("summon", archetype=family, seed=seed, ingredients={"MIN-001": 1})["result"]
    result = request("build_habitat", name="Belvédère", rig="flying")
    if step is not None:
        request("mirror_open", uid=uid, room="Belvédère")
        request("mirror_probe", probe="prism")
        dossier = request("mirror_probe", probe="pulse")["state"]["mirror"]
        request("mirror_choose", side=dossier["readings"].index(dossier["target"]))
        result = request("mirror_flight")
        for i in range(step):
            result = request("mirror_advance", expected=i)
    page.evaluate("""file=>localStorage.setItem('abyssarium.1.auto',JSON.stringify(file))""",
                  {"save": save, "uid": uid, "place": "mirror", "time": 1})
    return uid, result["state"]["entities"][uid]


def journey(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(120000)
    page.on("pageerror", lambda e: print("ERROR", str(e)))
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
        JSON.stringify({quality:'0.55',motion:false,cinema:false,manualClock:true,volume:0}))""")
    uid, resident = prepare(page)
    assert resident["anatomy"]["wings"] == 4 and resident["anatomy"]["scale_percent"] == 150
    page.reload()
    click("load:auto", "load")
    page.wait_for_function("document.querySelector('#loading').hidden")
    click("mirror-open", "mirror_open")
    click("mirror-probe:prism", "mirror_probe")
    m = click("mirror-probe:pulse", "mirror_probe")["state"]["mirror"]
    click("mirror-choose:"+str(m["readings"].index(m["target"])), "mirror_choose")
    state = click("mirror-flight", "mirror_flight")["state"]
    print("Real maximum-scale seed 12, airlock selected")
    for step in range(16):
        m = state["mirror"]
        gates = page.locator(".m-gates")
        assert int(gates.get_attribute("data-z")) == m["airlock"]["z"]
        assert gates.get_attribute("data-gate") == m["airlock"]["gate"]
        assert gates.locator(".opened").count() == int(m["airlock"]["gate"] != "shut")
        assert state["entities"][uid]["habitat"] is None
        if step in (2, 10):
            page.reload()
            loaded = click("load:auto", "load")["state"]
            assert loaded["mirror"] == m and loaded["reports"] == {}
            page.wait_for_function("document.querySelector('#loading').hidden")
            print("Saved lock", m["airlock"], "reloaded")
        if step == 6:
            page.set_viewport_size({"width": 390, "height": 844})
        if step == 7:
            page.set_viewport_size({"width": 1120, "height": 740})
        if step == 8:
            click("mirror-angle")
        if step in (0, 2, 4, 6, 8, 10, 14):
            capture("sas-"+str(step))
            assert page.locator(".m-hall button, .m-line, .m-gates, .m-trip").evaluate_all("""all=>
                all.every(el=>{
                    const b=el.getBoundingClientRect()
                    return b.left>=0 && b.right<=innerWidth && b.top>=0 && b.bottom<=innerHeight
                })""")
        if step == 4 and (folder := os.environ.get("SCREENSHOTS")):
            with page.expect_download() as shot:
                page.keyboard.press("F8")
            shot.value.save_as(Path(folder)/"sas-photo.png")
        state = click("mirror-advance", "mirror_advance")["state"]
        assert not errors, errors
    assert state["mirror"] is None and len(state["reports"]) == 1
    assert state["entities"][uid]["habitat"] == "Belvédère"
    assert state["entities"][uid]["anatomy"] == resident["anatomy"]
    assert not errors, errors
    print("Flight completed, one report, anatomy unchanged")


if __name__ == "__main__":
    run(journey, 1120, 740, scale=.63)
