"""Operate a flying lineage by hand, suspend and export, then pay once for the exact body."""

from smoke import controls, run


def journey(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(120000)
    save = None

    def send(action, **args):
        nonlocal save
        data = page.request.post(
            page.url + "api/action", data={"action": action, "args": args, "save": save}
        ).json()
        assert "error" not in data, data
        save = data["save"]
        return data.get("result")

    def snapshot():
        return page.evaluate("JSON.parse(localStorage.getItem('abyssarium.1.auto'))")

    def ready():
        page.wait_for_function("document.querySelector('#loading').hidden")
        assert not errors, errors

    def inspect():
        page.locator(".loom-row").first.wait_for(timeout=45000)
        widths = page.locator(
            ".loom,.loom-book,.loom-sheet,.loom-row,.loom-faces,.loom-hem"
        ).evaluate_all(
            "ns=>ns.filter(n=>n.scrollWidth-n.clientWidth>2).map(n=>[n.className,n.scrollWidth,n.clientWidth])"
        )
        assert not widths, widths
        assert not errors, errors

    send("new")
    ids = []
    for i, (fam, n) in enumerate([("REP-110", 12), ("INS-103", 3)]):
        u = send("summon", archetype=fam, seed=n, ingredients={"MIN-001": 1})
        send("build_habitat", name="Aile " + str(i), rig="flying")
        send("transfer", uid=u, habitat="Aile " + str(i))
        send("rename", uid=u, name=["Opale", "Moires"][i])
        ids.append(u)
    page.evaluate(
        """file=>{
       localStorage.setItem('abyssarium.1.auto',JSON.stringify(file))
       localStorage.setItem('abyssarium.1.settings',JSON.stringify({
         quality:'0.55',motion:false,cinema:false,manualClock:true,volume:0,captions:true}))
    }""",
        dict(save=save, place="hall", uid=ids[0], time=2),
    )

    page.reload()
    start = click("load:auto", "load")["state"]
    ready()
    click("go:habitat")
    click("tab:evolve")
    click("loom-open")
    inspect()
    capture("trame-debut")
    assert button("loom-finish").is_disabled()
    keys = page.locator(".loom-row").evaluate_all("ns=>ns.map(n=>n.dataset.trait)")
    assert len(keys) >= 5
    b = page.locator(".loom-stage canvas").bounding_box()
    y = b["y"] + 0.625 * b["height"]
    page.mouse.move(b["x"] + 0.1065 * b["width"], y)
    page.mouse.down()
    page.mouse.move(b["x"] + 0.51 * b["width"], y, steps=4)
    page.mouse.up()
    page.wait_for_function(
        "Object.keys(JSON.parse(localStorage.getItem('abyssarium.1.auto')).weft.choices).length===1"
    )
    assert snapshot()["weft"]["choices"] == {keys[0]: ids[0]}
    click("loom-undo")
    assert not snapshot()["weft"]["choices"]
    click("loom-root:1")
    page.keyboard.press("a")
    click("loom-pick:" + keys[1] + "1")
    click("loom-view:0")
    assert "Parent A" in page.locator("#loom-mode").text_content()
    page.keyboard.press("3")
    assert "Parent B" in page.locator("#loom-mode").text_content()
    page.keyboard.press("2")
    before = snapshot()
    assert before["weft"]["choices"] == {keys[0]: ids[0], keys[1]: ids[1]}
    assert before["save"] == save
    page.keyboard.press("Escape")
    button("loom-resume").wait_for()
    click("close")
    page.keyboard.press("F2")
    with page.expect_download() as transfer:
        click("backup-export")
    with page.expect_file_chooser() as picker:
        click("backup-import")
    picker.value.set_files(transfer.value.path())
    click("backup-confirm")
    page.evaluate("""const k='abyssarium.1.settings'
        localStorage.setItem(k,JSON.stringify({...JSON.parse(localStorage.getItem(k)),textSize:'130',contrast:true}))""")
    page.set_viewport_size(dict(width=320, height=700))
    page.reload()
    click("open:saves")
    after = click("load:slot1", "load")["state"]
    ready()
    assert snapshot()["weft"] == before["weft"] and after["inventory"] == start["inventory"]
    click("go:habitat")
    click("tab:evolve")
    click("loom-resume")
    inspect()
    capture("trame-reprise")
    for i, key in enumerate(keys[2:], 2):
        click("loom-pick:" + key + str(i % 2))
    assert not button("loom-finish").is_disabled()
    inspect()
    capture("trame-final")
    page.set_viewport_size(dict(width=667, height=320))
    inspect()
    page.set_viewport_size(dict(width=390, height=844))
    inspect()
    reply = click("loom-finish", "weave")
    end, uid = reply["state"], reply["result"]
    child = end["entities"][uid]
    assert end["inventory"]["LIQ-003"] == start["inventory"]["LIQ-003"] - 3
    assert len(end["entities"]) == 3 and child["genome"]["family"] == "INS-103"
    assert child["genome"]["version"] == 9 and child["genome"]["seed"] == "42"
    for i, key in enumerate(keys):
        assert child["anatomy"][key] == end["entities"][ids[i % 2]]["anatomy"][key]
    assert "weft" not in snapshot()
    page.reload()
    resumed = click("load:auto", "load")["state"]
    ready()
    assert (
        resumed["inventory"] == end["inventory"]
        and resumed["transmissions"] == end["transmissions"]
    )
    click("go:grimoire")
    click("tab:lineage")
    page.locator(".kin-inheritance").wait_for()
    assert "Métier des lignées" in page.locator(".kin-inheritance").text_content()
    assert "Moires" in page.locator(".kin-inheritance").text_content()
    page.keyboard.press("Escape")
    page.keyboard.press("F2")
    with page.expect_download():
        click("backup-export")
    assert not errors, errors
    print(
        "Hand-picked appearance of the flying child, F2, drag, undo, keyboard, 3 gels, parents and receipt OK"
    )


if __name__ == "__main__":
    run(journey, 1120, 760, scale=0.65, software_ui=True)
