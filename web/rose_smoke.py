"""Rejoin a freehand circuit, transfer a reserved dose, then reproduce a signed figure."""

from smoke import controls, run


def journey(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(120000)

    def preferences(large):
        page.evaluate(
            """large=>localStorage.setItem('abyssarium.1.settings',JSON.stringify({
          volume:0, quality:'0.55', motion:false, cinema:false, manualClock:true,
          contrast:large, textSize:large?'130':'100', captions:true
        }))""",
            large,
        )

    def file():
        return page.evaluate("JSON.parse(localStorage.getItem('abyssarium.1.auto'))")

    def fit():
        page.locator("#rose-pad").wait_for()
        page.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
        widths = page.locator(
            ".rose-book,.rose-leaf,.rose-stones,.rose-tabs,.rose-turn,.rose-floor,.rose-desk"
        ).evaluate_all(
            "ns=>ns.filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>[n.className,n.scrollWidth,n.clientWidth])"
        )
        assert not widths, widths
        assert not errors, errors

    def begin():
        page.wait_for_function("document.querySelector('#loading').hidden")
        click("go:ritual")
        click("rose-open")
        fit()

    def leave():
        page.keyboard.press("Escape")
        button("rose-open").wait_for()
        click("close")
        page.wait_for_function("document.querySelector('#veil').hidden")

    def act(key, command=None):
        value = click("rose-" + key, command)
        fit()
        return value

    def projection(point):
        rect = page.locator("#rose-pad").bounding_box()
        size = min(rect["width"], rect["height"])
        return tuple(
            rect[k] + rect[axis] * 0.5 + (v - 500) * size * 0.0042 / 5.22
            for k, axis, v in zip(("x", "y"), ("width", "height"), point[:2])
        )

    def drag(a, b):
        page.mouse.move(*projection(a))
        page.mouse.down()
        page.mouse.move(*projection(b), steps=6)
        page.mouse.up()
        fit()

    preferences(False)
    page.reload()
    start = click("new", "new")["state"]
    initial_save = file()["save"]
    begin()
    capture("rose-originale")
    act("flat")
    nodes = file()["rosette"]["plan"]["nodes"]
    drag(nodes[1], [549, 148])
    after = file()["rosette"]["plan"]["nodes"]
    assert abs(after[1][0] - 549) <= 3 and abs(after[1][1] - 148) <= 3, after
    page.keyboard.press("r")
    assert file()["rosette"]["plan"]["nodes"][1][2] == (nodes[1][2] + 1) % 8
    act("undo")
    page.keyboard.press("ArrowRight")
    assert file()["rosette"]["plan"]["nodes"][1][0] == after[1][0] + 17
    act("tool:supply")
    act("stone:2")
    page.locator("select[data-rose=cup]").select_option("LIQ-003")
    act("dose:1")
    assert file()["rosette"]["plan"]["bowls"][2] == ["LIQ-003", 2]
    act("stone:5")
    page.locator("select[data-rose=cup]").select_option("MIN-002")
    assert "Facette" in page.locator(".rose-leaf").text_content()
    act("tool:trace")
    drag(nodes[0], [348, 230])
    partial = file()
    assert len(partial["rosette"]["stroke"]) > 1 and not partial["rosette"]["plan"]["edges"]
    assert partial["save"] == initial_save
    print("Physical drag, rotation, dose and half-stroke", partial["rosette"]["stroke"])
    capture("rose-liaison")
    page.reload()
    loaded = click("load:auto", "load")["state"]
    assert start["inventory"] == loaded["inventory"]
    begin()
    assert file()["rosette"] == partial["rosette"]
    act("flat")
    p = file()["rosette"]
    drag(p["stroke"][-1], p["plan"]["nodes"][1])
    assert len(file()["rosette"]["plan"]["edges"]) == 1
    page.keyboard.press("3")
    assert len(file()["rosette"]["plan"]["edges"]) == 2
    act("erase")
    act("stencil")
    act("align")
    complete = file()["rosette"]["plan"]
    assert len(complete["edges"]) == 6
    capture("rose-ouverte")
    act("tool:bind")
    act("mode:target")
    page.locator("select[data-rose=target]").select_option("INF-3")
    page.locator("input[data-rose=seed]").fill("18446744073709551615")
    angle = file()["rosette"]["plan"]["nodes"][5][2] % 4
    active = ("Braise purificatrice", "Aura thermique")[angle // 2]
    assert active in page.locator(".rose-leaf").text_content()
    first = act("arm", "rose_arm")["state"]
    assert first["rose"]["record"]["facet"] == angle and first["inventory"]["MIN-002"] == 2
    assert first["inventory"]["MIN-001"] == 4 and first["inventory"]["LIQ-003"] == 3
    refund = act("cancel", "rose_step")["state"]
    assert refund["inventory"] == loaded["inventory"]
    act("arm", "rose_arm")
    mid = act("beat:cool", "rose_step")["state"]
    assert mid["rose"]["record"]["beats"] == [0]
    leave()
    page.keyboard.press("F2")
    with page.expect_download() as save:
        click("backup-export")
    with page.expect_file_chooser() as picker:
        click("backup-import")
    picker.value.set_files(save.value.path())
    click("backup-confirm")
    preferences(True)
    page.set_viewport_size(dict(width=320, height=700))
    page.reload()
    click("open:saves")
    after = click("load:slot1", "load")["state"]
    assert after["inventory"] == mid["inventory"] and after["rose"] == mid["rose"]
    begin()
    capture("rose-reprise")
    page.set_viewport_size(dict(width=667, height=320))
    fit()
    act("beat:flare", "rose_step")
    page.set_viewport_size(dict(width=390, height=844))
    fit()
    with page.expect_download() as shot:
        page.keyboard.press("F8")
    assert "Rose-des-liens" in shot.value.suggested_filename
    first = click("rose-finish", "rose_step")
    uid = first["result"]
    result = first["state"]
    a = result["entities"][uid]
    assert a["powers"] == [
        f"ABL-INF-{1 + angle // 2}",
        f"ABL-INF-{3 + 2 * (angle % 2)}",
        "ABL-INF-4",
    ]
    assert a["genome"]["version"] == 10 and a["genome"]["family"] == "INF-3"
    assert result["figures"][uid]["plan"]["seed"] == "18446744073709551615"
    assert result["inventory"] == mid["inventory"] and "rose" not in result
    assert "rosette" not in file()
    print("Restored payment and F8", uid, a["genome"])
    page.set_viewport_size(dict(width=1100, height=736))
    click("go:grimoire")
    click("tab:journal")
    capture("rose-journal")
    click("rose-copy:" + uid)
    fit()
    act("arm", "rose_arm")
    assert button("rose-beat:flare").is_disabled()
    act("beat:cool", "rose_step")
    assert button("rose-beat:cool").is_disabled()
    act("beat:flare", "rose_step")
    replay = click("rose-finish", "rose_step")
    other = replay["result"]
    b = replay["state"]["entities"][other]
    assert uid != other and a == b
    page.reload()
    final = click("load:auto", "load")["state"]
    assert (
        set(final["entities"]) == {uid, other} and final["figures"][uid] == final["figures"][other]
    )
    assert not errors, errors
    print("Two identical births with distinct IDs, replay, physical trace, refund, F2 and F8 OK")


if __name__ == "__main__":
    run(journey, 1120, 756, scale=0.51, software_ui=True)
