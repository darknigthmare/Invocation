"""Diagnose an imitation, restore a stalled passage and confirm the same resident."""
from smoke import controls, run


def check(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(90000)
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
      JSON.stringify({quality:'0.55',motion:false,cinema:false}))""")
    page.reload()

    def fits():
        assert page.locator(".m-hall button").evaluate_all("""buttons => buttons.every(button => {
          const b = button.getBoundingClientRect()
          return b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight
        })""")

    def respond(operation, gesture):
        with page.expect_response(
            lambda r: r.url.endswith("/api/action") and r.request.post_data_json["action"] == operation
        ) as event:
            gesture()
        result = event.value.json()
        assert "error" not in result, result
        page.wait_for_function(
            "s => JSON.parse(localStorage.getItem('abyssarium.1.auto'))?.save === s", arg=result["save"])
        return result

    click("open:estate")
    initial = click("travel:mirror", "new")["state"]
    button("mirror-first:INF-3").wait_for()
    fits()
    start = click("mirror-first:INF-3", "summon")
    uid = start["result"]
    first = start["state"]["entities"][uid]
    assert initial["inventory"]["MIN-001"] - start["state"]["inventory"]["MIN-001"] == 1
    m = click("mirror-open", "mirror_open")["state"]["mirror"]
    assert m["room"] == "physical" and m["uid"] == uid
    assert all(r == {"symbol": None, "beats": None} for r in m["readings"])
    assert button("mirror-choose:0").is_disabled()
    click("open:estate")
    assert button("travel:mirror").locator("b").inner_text() == "+1"
    click("close")

    def sweep(across):
        page.mouse.move(335, 330)
        page.mouse.down()
        page.mouse.move(772 if across else 472, 352, steps=3)
        page.mouse.up()

    sweep(False)
    m = respond("mirror_probe", lambda: sweep(True))["state"]["mirror"]
    assert m["prism"] and not m["pulse"] and m["readings"][0]["beats"] is None
    assert button("mirror-choose:1").is_disabled()
    m = click("mirror-probe:pulse", "mirror_probe")["state"]["mirror"]
    side = m["readings"].index(m["target"])
    assert side == 0
    miss = click("mirror-choose:1", "mirror_choose")
    assert not miss["result"] and miss["state"]["mirror"]["mistakes"] == 1
    assert miss["state"]["entities"][uid] == first
    respond("mirror_probe", lambda: page.keyboard.press("q"))
    page.keyboard.press("F2")
    click("save:slot1")
    button("load:slot1").wait_for()
    page.reload()
    page.set_viewport_size({"width": 360, "height": 780})
    click("open:saves")
    m = click("load:slot1", "load")["state"]["mirror"]
    assert m["prism"] and not m["pulse"] and m["mistakes"] == 1
    button("mirror-probe:pulse").wait_for()
    respond("mirror_probe", lambda: page.keyboard.press("e"))
    fits()
    capture("indices-mobile")
    assert respond("mirror_choose", lambda: page.keyboard.press("ArrowLeft"))["result"]
    button("mirror-advance").wait_for()
    fits()
    capture("masque-mobile")
    click("mirror-focus:1")
    with page.expect_download() as shot:
        page.keyboard.press("F8")
    assert shot.value.suggested_filename.startswith("Abyssarium-Sas-")
    assert shot.value.path().read_bytes().startswith(b"\x89PNG")
    page.keyboard.press("Escape")
    assert click("mirror-advance", "mirror_advance")["result"] == 1
    halfway = click("mirror-advance", "mirror_advance")["state"]
    assert halfway["mirror"]["step"] == 2 and halfway["entities"][uid]["habitat"] is None
    page.keyboard.press("F2")
    with page.expect_download() as file:
        click("backup-export")
    assert file.value.path().stat().st_size > 1000
    page.reload()
    resumed = click("load:auto", "load")["state"]
    assert resumed["mirror"] == halfway["mirror"]
    button("mirror-advance").wait_for()
    page.keyboard.press("4")
    click("tab:rooms")
    assert not click("power", "set_power")["state"]["power"]["physical"]
    click("close")
    page.keyboard.press("x")
    button("mirror-restore").wait_for()
    assert not button("mirror-advance").count()
    assert click("mirror-restore", "set_power")["state"]["mirror"]["step"] == 2
    assert click("mirror-advance", "mirror_advance")["result"] == 3
    passed = click("mirror-advance", "mirror_advance")["state"]
    assert passed["mirror"] is None and passed["entities"][uid]["habitat"] == "physical"
    assert list(passed["entities"]) == [uid] and passed["entities"][uid]["genome"] == first["genome"]
    report = passed["reports"][uid]
    assert report["side"] == side and report["mistakes"] == 1
    button("claim:mirror").wait_for()
    fits()
    assert click("claim:mirror", "claim")["result"] == 75
    click("mirror-open", "mirror_open")
    cancelled = click("mirror-cancel", "mirror_cancel")["state"]
    assert cancelled["mirror"] is None and cancelled["reports"][uid] == report
    assert not button("claim:mirror").count()
    click("mirror-book")
    panel = page.locator("#panel")
    assert "Billets déchiffrés · 1 / 3" in panel.inner_text()
    assert "soigneurs" in panel.inner_text() and "six ans" not in panel.inner_text()
    click("tab:journal")
    click("tab:investigations")
    click("go:mirror")
    click("go:habitat")
    click("tab:profile")
    assert "Premier passage au sas" in page.locator("#panel").inner_text()
    assert not errors, errors
    print("Both signals, wrong choice, mobile restore, portrait, outage, transfer, reward and cancellation OK")


if __name__ == "__main__":
    run(check)
