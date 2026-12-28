"""Play the House of Pearl across a reload, a birth and an illustrated reward."""

from smoke import controls, run


def journey(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(90000)
    page.on("pageerror", lambda e: print("ERROR", str(e)))
    page.on("console", lambda m: print("ERROR", m.text[:360]) if m.type == "error" else None)

    def preferences(large):
        page.evaluate(
            """large=>localStorage.setItem("abyssarium.1.settings", JSON.stringify({
         quality:'0.55',volume:0,manualClock:true,motion:false,cinema:false,
         captions:true,contrast:large,textSize:large?'130':'100'
        }))""",
            large,
        )

    def fit():
        page.locator("#pearl-frame").wait_for()
        page.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
        widths = page.locator(
            ".pearl-grid,.pearl-panel,#pearl-book,#pearl-pages,#pearl-foot,.pearl-stock,.pearl-row,.pearl-pair,.pearl-specimen,.pearl-panel button"
        ).evaluate_all(
            "ns=>ns.filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>[n.id||n.className,n.clientWidth,n.scrollWidth,n.innerText.slice(0,36)])"
        )
        assert not widths, widths
        assert not errors, errors

    def send(action):
        return click("pearl-" + action, "pearl_step")

    def hit(fn):
        with page.expect_response(
            lambda r: (
                r.url.endswith("/api/action") and r.request.post_data_json["action"] == "pearl_step"
            )
        ) as post:
            fn()
        result = post.value.json()
        assert "error" not in result, result
        page.wait_for_function(
            "s=>JSON.parse(localStorage.getItem('abyssarium.1.auto'))?.save===s", arg=result["save"]
        )
        return result["state"]["nacre"]["trial"]

    def drag(board, cancel):
        move = board["hint"]
        who = move // 4
        pin = page.locator(f'#pearl-signs [data-pos="{board["pos"][who]}"]').bounding_box()
        x, y = pin["x"] + pin["width"] * 0.5, pin["y"] + pin["height"] * 0.5
        a, b = ((0, -1), (1, 0), (0, 1), (-1, 0))[move % 4]
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x + pin["width"] * a, y + pin["height"] * b, steps=5)
        if cancel:
            page.keyboard.press("Escape")
        page.mouse.up()

    def finish(trial):
        while not trial["ready"]:
            move = trial["hint"]
            assert move is not None
            if not button("pearl-surge:" + str(move)).is_visible():
                click("pearl-take:" + str(move // 4))
            trial = send("surge:" + str(move))["state"]["nacre"]["trial"]
        assert trial["moves"] == trial["min"]
        fit()
        if not trial["plan"]["members"]:
            return send("finish")
        click("pearl-finish")
        fit()
        if trial["preview"]:
            assert page.locator(".pearl-specimen").count() == len(trial["preview"])
            page.keyboard.press("ArrowRight")
            click("pearl-call:0")
        capture("nacre-" + trial["plan"]["kind"] + "-accord")
        result = send("confirm")
        for uid, expected in zip(result["result"], trial["preview"]):
            e = result["state"]["entities"][uid]
            assert e["genome"] == expected["genome"]
            assert e["anatomy"] == expected["anatomy"]
        fit()
        print(trial["plan"]["kind"], trial["moves"], "moves, saved")
        return result

    def open_cell(uid, name):
        click("pearl-home:" + uid)
        click("tab:build")
        page.locator("#roomName").fill(name)
        click("build", "build_habitat")
        moved = click("move:" + name, "transfer")["state"]
        assert moved["entities"][uid]["habitat"] == name
        click("go:habitat")
        click("tab:evolve")
        click("pearl-open")
        fit()

    preferences(False)
    page.reload()
    click("open:brief")
    before = click("watch", "new")["state"]
    page.wait_for_function("document.querySelector('#loading').hidden")
    print("Watch", before["credits"], len(before["entities"]))
    page.keyboard.press("Escape")
    click("pearl-open")
    fit()
    click("pearl-tab:1")
    click("pearl-voice:0")
    assert not page.locator(".pearl-print").count()
    click("pearl-tab:0")
    first = click("pearl-begin", "pearl_begin")["state"]["nacre"]["trial"]
    click("pearl-guide:on")
    fit()
    baseline = page.evaluate("localStorage.getItem('abyssarium.1.auto')")
    drag(first, True)
    assert page.evaluate("localStorage.getItem('abyssarium.1.auto')") == baseline
    one = hit(lambda: drag(first, False))
    assert one["moves"] == 1
    assert hit(lambda: page.keyboard.press("Backspace")) == first
    keyboard = hit(
        lambda: page.keyboard.press(
            ("ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft")[first["hint"] % 4]
        )
    )
    assert keyboard == one
    click("pearl-cancel")
    page.keyboard.press("Escape")
    with page.expect_download() as taken:
        page.keyboard.press("F8")
    assert taken.value.suggested_filename.startswith("Abyssarium-Chambre")
    page.keyboard.press("F2")
    page.locator('[data-page="saves"]').wait_for()
    print("Drag, escape, keyboard, undo, F8 and F2 OK")
    preferences(True)
    page.set_viewport_size(dict(width=320, height=700))
    page.reload()
    loaded = click("load:auto", "load")["state"]
    page.wait_for_function("document.querySelector('#loading').hidden")
    assert loaded["nacre"]["trial"] == one and loaded["inventory"] == before["inventory"]
    page.keyboard.press("Escape")
    click("pearl-open")
    fit()
    capture("nacre-reprise")
    click("pearl-tab:1")
    fit()
    capture("nacre-vision")
    click("pearl-tab:0")
    born = finish(one)
    (child,) = born["result"]
    print("Newborn", born["state"]["entities"][child]["genome"]["family"])
    assert born["state"]["inventory"]["LIQ-003"] == 3
    page.set_viewport_size(dict(width=667, height=320))
    fit()
    capture("nacre-paysage")
    page.set_viewport_size(dict(width=1120, height=720))
    open_cell(child, "Récif")
    click("pearl-kind:split")
    board = click("pearl-begin", "pearl_begin")["state"]["nacre"]["trial"]
    assert board["plan"]["members"] == [child]
    split = finish(board)
    left, right = split["result"]
    assert [
        split["state"]["entities"][uid]["anatomy"]["scale_percent"] for uid in (left, right)
    ] == [75, 125]
    capture("nacre-fratrie")
    open_cell(left, "Anse")
    click("pearl-kind:borrow")
    exchange = click("pearl-begin", "pearl_begin")["state"]["nacre"]["trial"]
    recipient, donor = exchange["plan"]["members"]
    trait = exchange["plan"]["choice"]
    after = finish(exchange)["state"]
    assert (
        after["entities"][recipient]["anatomy"][trait] == after["entities"][donor]["anatomy"][trait]
    )
    click("pearl-tab:0")
    click("pearl-kind:link")
    link = click("pearl-begin", "pearl_begin")["state"]["nacre"]["trial"]
    paired = finish(link)["state"]["nacre"]
    assert len(paired["paired"]) == 2 and len(paired["history"]) == 4
    click("pearl-untie:3")
    freed = send("confirm")["state"]
    assert not freed["nacre"]["paired"]
    click("pearl-tab:1")
    fit()
    with page.expect_download() as reward:
        page.locator(".pearl-print").click()
    assert reward.value.path().read_bytes()[8:12] == b"WEBP"
    capture("nacre-recompense")
    click("pearl-tab:0")
    click("pearl-kind:split")
    exercise = click("pearl-practice", "pearl_begin")["state"]["nacre"]["trial"]
    end = finish(exercise)["state"]
    assert end["inventory"] == freed["inventory"] and end["entities"] == freed["entities"]
    assert sum(bool(n) for n in end["nacre"]["best"]) == 4
    assert not errors, errors
    print("Two generations, borrowing, pairing, release, four schools, print, free practice OK")


if __name__ == "__main__":
    run(journey, 1120, 720, scale=0.65, software_ui=True)
