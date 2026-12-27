"""Physical targets, resumed hints and exactly one real reward for a DLC08 helper."""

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
    request("set_pack", pack="DLC08", enabled=True)
    args = dict(archetype="CHI-1", seed=2, ingredients={"MIN-001": 1})
    uid = request("summon", **args)["result"]
    request("rename", uid=uid, name="Prunelle")
    first = request("transfer", uid=uid, habitat="physical")["state"]
    page.evaluate(
        """file=>{
       localStorage.setItem('abyssarium.1.auto',JSON.stringify(file))
       localStorage.setItem('abyssarium.1.settings',JSON.stringify({
         quality:'0.55',motion:false,cinema:false,manualClock:true,volume:0,captions:true}))
    }""",
        dict(save=save, uid=uid, place="hall", time=1, journal=[dict(uid=uid, cycle=0, args=args)]),
    )

    def resume():
        page.reload()
        state = click("load:auto", "load")["state"]
        page.wait_for_function("document.querySelector('#loading').hidden")
        assert not errors, errors
        return state

    def key(n, action):
        with page.expect_response(
            lambda r: r.url.endswith("/api/action") and r.request.post_data_json["action"] == action
        ) as event:
            page.keyboard.press("Digit" + str(n))
        response = event.value.json()
        assert "error" not in response, response
        page.wait_for_function(
            "s=>JSON.parse(localStorage.getItem('abyssarium.1.auto')).save===s",
            arg=response["save"],
        )
        return response

    def check_targets():
        page.evaluate(
            "()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))"
        )
        geometry = page.locator(".desk-pin").evaluate_all("""buttons=>buttons.map(b=>{
          const r=b.getBoundingClientRect()
          return [b.dataset.act,Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height),
                  document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===b]
        })""")
        print(page.viewport_size, geometry, flush=True)
        assert len(geometry) == 6
        for _, x, y, w, h, top in geometry:
            assert (
                x >= -1
                and y >= -1
                and x + w <= page.viewport_size["width"] + 1
                and y + h <= page.viewport_size["height"] + 1
            )
            assert top and w >= 36 and h >= 36
        assert page.locator(".desk-panel").evaluate("el=>el.scrollWidth<=el.clientWidth+1")

    resume()
    click("go:grimoire")
    click("tab:packs")
    click("go:basket")
    assert "Prunelle" in page.locator(".desk-person").inner_text()
    click("basket-begin", "basket_begin")
    check_targets()
    capture("bureau-piste")
    miss = click("basket-search:0", "basket_search")
    assert miss["result"] == 2
    assert "deux pas" in page.locator(".desk-panel p").inner_text()
    assert button("basket-search:0").is_disabled()
    page.evaluate("""const k='abyssarium.1.settings'
        localStorage.setItem(k, JSON.stringify({...JSON.parse(localStorage.getItem(k)),textSize:'130',contrast:true}))""")
    state = resume()
    assert state["trail"]["echoes"] == {"0": 2}
    assert "deux pas" in page.locator(".desk-panel p").inner_text()
    for w, h in ((320, 686), (390, 844), (667, 320)):
        page.set_viewport_size(dict(width=w, height=h))
        capture("bureau-" + str(w))
        check_targets()
        assert page.locator(".desk-clue").is_visible()
        assert page.locator(".desk-clue").inner_text() == "2 pas"
    assert key(3, "basket_search")["result"] == 0
    assert button("basket-search:2").is_disabled()
    assert key(4, "basket_search")["result"] == 0
    page.set_viewport_size({"width": 390, "height": 844})
    complete = click("basket-search:4", "basket_search")["state"]
    assert complete["trail"]["caught"] == [2, 3, 4]
    assert complete["entities"][uid]["energy"] == 100
    assert button("basket-finish:wash").is_disabled()
    capture("bureau-choix")
    state = resume()
    assert state["basket"] == complete["basket"]
    result = click("basket-finish:sow", "basket_finish")["state"]
    assert result["plots"][0]["kind"] == "star" and result["plots"][1] is None
    assert result["inventory"] == first["inventory"] and result["credits"] == first["credits"]
    assert result["basket"]["jobs"] == {"gather": 0, "sow": 1, "wash": 0}
    assert result["basket"]["best"] == 4 and result["entities"][uid]["energy"] == 90
    button("basket-finish:sow").wait_for(state="detached")
    click("basket-care")
    click("go:basket")
    assert "6 h" in page.locator(".desk-panel").inner_text()
    assert not errors, errors
    print("Basket · one hint, one resume, three finds, four views and one planted star OK")


if __name__ == "__main__":
    run(journey, 1120, 760, scale=0.65, software_ui=True)
