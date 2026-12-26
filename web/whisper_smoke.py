"""One resident, one offer per agreement and an emergency recall after a reload."""
from smoke import run, controls


def converse(page):
    button, click, capture, errors = controls(page)
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
        JSON.stringify({quality:'0.55',motion:false,cinema:false}))""")
    page.reload()
    click("open:estate")
    click("travel:whisper")
    button("go:ritual").wait_for()
    assert not button("duet").count()
    click("open:brief")
    original = click("watch", "new")["state"]
    uid = next(k for k, e in original["entities"].items() if e["habitat"] == "spectral")
    button("ward:1").wait_for()
    page.keyboard.press("o")
    button("present:sun").wait_for()
    assert "soleil" in page.locator(".w-clue").inner_text()
    assert page.locator("#joystick").is_hidden()
    capture("salon")
    seen = []
    page.on("request", lambda r: seen.append(r.post_data_json["args"])
            if r.url.endswith("/api/action") and r.post_data_json["action"] == "offer" else None)
    # From the projected centre of the right-hand medallion. Dropping
    # outside the halo is reversible, even when the pointer leaves the mesh.
    def drag(x, y):
        page.mouse.move(844, 535)
        page.mouse.down()
        page.mouse.move(x, y, steps=4)
        page.mouse.up()

    drag(1030, 434)
    wrong = click("present:moon", "offer")
    assert wrong["result"] == "wrong" and wrong["state"]["entities"][uid]["trust"] == 50
    assert len(seen) == 1
    page.locator(".w-clue .refused").wait_for()
    with page.expect_response(
        lambda r: r.url.endswith("/api/action") and r.request.post_data_json["action"] == "offer"
    ) as event:
        drag(560, 350)
    result = event.value.json()
    assert result["result"] == "correct"
    assert seen[-1] == {"uid": uid, "step": 0, "charm": "sun"}
    page.locator('.w-jewels[data-progress="1"]').wait_for()
    click("listen:1")
    assert page.locator(".w-jewels").get_attribute("data-progress") == "0"
    click("listen:-1")
    page.keyboard.press("F2")
    click("save:slot1")
    button("load:slot1").wait_for()
    page.reload()
    page.set_viewport_size({"width": 360, "height": 780})
    click("open:saves")
    restored = click("load:slot1", "load")["state"]
    bond = restored["entities"][uid]["bond"]
    assert bond == result["state"]["entities"][uid]["bond"]
    page.locator('.w-jewels[data-progress="1"]').wait_for()
    page.keyboard.press("f")
    page.locator(".w-portrait").wait_for()
    page.mouse.click(233, 345)
    with page.expect_download() as shot:
        page.keyboard.press("F8")
    assert shot.value.suggested_filename.startswith("Abyssarium-Murmures-")
    assert shot.value.path().read_bytes().startswith(b"\x89PNG")
    page.keyboard.press("Escape")
    button("duet").wait_for()
    page.keyboard.press("d")
    button("second:sun").wait_for()
    capture("duo")
    assert page.locator(".whisper").evaluate("e => e.scrollWidth <= e.clientWidth")
    click("present:feather")
    assert button("present:moon").is_disabled()
    click("second:moon")
    assert button("present:moon").is_enabled()
    assert len(seen) == 2
    # Interrupt a half vote, then resume with the second player's keys.
    click("present:moon")
    page.keyboard.press("Escape")
    click("close")
    assert button("present:moon").is_enabled()
    keys = {"sun": "ArrowLeft", "feather": "ArrowRight", "moon": "ArrowDown"}
    page.keyboard.press(keys[bond["request"]])
    assert button("second:sun").is_disabled()
    two = click("present:" + bond["request"], "offer")
    assert two["result"] == "correct" and len(seen) == 3
    last = two["state"]["entities"][uid]["bond"]["request"]
    page.keyboard.press({"sun": "3", "feather": "2", "moon": "1"}[last])
    full = click("second:" + last, "offer")
    assert full["result"] == "bonded" and len(seen) == 4
    assert full["state"]["entities"][uid]["trust"] == 59
    assert full["state"]["cycles"] == restored["cycles"]
    assert full["state"]["breaches"] == restored["breaches"]
    assert [a["step"] for a in seen] == [0, 0, 1, 2]
    capture("lien")
    assert click("claim:bond", "claim")["state"]["credits"] == 485
    assert not button("claim:bond").count()
    page.set_viewport_size({"width": 1120, "height": 720})
    click("visit-ward")
    click("ward-room")
    assert not click("power", "set_power")["state"]["power"]["spectral"]
    escaped = click("tick:3", "tick")["state"]
    assert escaped["entities"][uid]["escaped"]
    click("close")
    page.keyboard.press("o")
    button("recall").wait_for()
    capture("rappel")
    rescued = click("recall", "recall")["state"]
    assert rescued["entities"][uid]["habitat"] is None
    assert not rescued["entities"][uid]["escaped"]
    assert not rescued["entities"][uid]["bond"]["ready"]
    assert rescued["entities"][uid]["bond"]["recalls"] == 1
    assert rescued["breaches"] == escaped["breaches"] and not rescued["power"]["spectral"]
    click("go:habitat")
    click("tab:rooms")
    assert click("power", "set_power")["state"]["power"]["spectral"]
    click("close")
    page.keyboard.press("o")
    click("go:habitat")
    moved = click("move:spectral", "transfer")["state"]
    assert moved["entities"][uid]["bond"]["step"] == 3
    assert moved["entities"][uid]["bond"]["progress"] == 0
    assert not errors, errors
    print("Physical offer, refusal, shared keyboard, one award, mobile reload, escape, recall and return OK")


if __name__ == "__main__":
    run(converse)
