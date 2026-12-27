"""An original will, a custom inheritance, a real encounter and a signed letter."""

from smoke import controls, run


def journey(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(120000)
    page.on("pageerror", lambda e: print("ERROR", str(e)))
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
        JSON.stringify({quality:'0.55',manualClock:true,motion:false,cinema:false,volume:0,captions:true}))""")
    page.reload()

    def selector(key):
        return page.locator(f'[data-field="{key}"]')

    def check():
        broken = page.locator(
            "#panel,.body,.will-main,.will-index button,.will-main button"
        ).evaluate_all(
            """rows=>rows.filter(el=>el.offsetWidth && el.scrollWidth > el.clientWidth+1)
             .map(el=>[el.className,el.textContent.slice(0,40),el.scrollWidth,el.clientWidth])"""
        )
        assert not broken, broken
        page.wait_for_function(
            'document.querySelector(".will-illustration img")?.naturalWidth > 100'
        )

    click("open:brief")
    click("open:origins")
    page.locator(".will-index").wait_for()
    actions = page.locator(".will-index button").evaluate_all("bs=>bs.map(b=>b.dataset.act)")
    assert len(actions) == 11
    capture("testaments")
    for action in actions:
        click(action)
        assert page.locator(".will-tasks li").count() == 4
        check()
    click("will-pick:nightmare")
    check()
    capture("testaments-nuit")
    assert "150 crédits" in page.locator(".will-strip").inner_text()
    click("will-pick:custom")
    selector("willStory").select_option("infernal")
    selector("willOrigin").select_option("fire")
    selector("willKit").select_option("rich")
    selector("willPeriod").select_option("6")
    selector("willPacks").select_option("comedy")
    check()
    capture("testaments-clause")
    before = click("will-start", "new")["state"]
    assert before["active_packs"] == ["CORE", "DLC08", "DLC10"]
    assert before["journey"] == dict(
        story="infernal", mode="custom", origin="fire", kit="rich", period=6, stamps=[]
    )
    assert before["legacy"]["next"] == 6 and before["credits"] == 930
    page.wait_for_function("document.querySelector('#loading').hidden")
    click("open:testament")
    check()
    click("will-route")
    click("walk-next")
    pair = page.evaluate("JSON.parse(localStorage.getItem('abyssarium.1.auto')).walk.members")
    for i, uid in enumerate(pair):
        click(f"walk-choose:{i}" + ("0" if before["walkers"][uid]["first"] == "bow" else "1"))
    win = click("walk-next", "meet")["state"]
    assert win["legacy"]["progress"][0] == 2
    click("walk-leave")
    page.keyboard.press("F3")
    result = click("will-claim:0", "unseal")["state"]
    assert result["journey"]["stamps"] == [0] and result["credits"] == 975
    assert len(result["legacy"]["letters"]) == 1
    capture("testaments-lettre")
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
        JSON.stringify({quality:'0.55',manualClock:true,motion:false,cinema:false,volume:0,textSize:'130',contrast:true}))""")
    page.reload()
    stored = click("load:auto", "load")["state"]
    assert stored["journey"] == result["journey"] and stored["legacy"] == result["legacy"]
    page.wait_for_function("document.querySelector('#loading').hidden")
    click("open:pause")
    click("open:testament")
    assert not button("will-claim:0").count()
    for width, height in ((390, 844), (667, 320), (320, 688)):
        page.set_viewport_size(dict(width=width, height=height))
        check()
    capture("testaments-mobile")
    click("will-route")
    page.locator('#panel[data-page="habitat"]').wait_for()
    click("close")
    click("open:pause")
    click("home")
    click("new")
    click("open:origins")
    selector("will").select_option("custom")
    selector("willPacks").select_option("chaos")
    assert page.locator(".will-warn").is_visible()
    for width, height in ((320, 688), (390, 844), (667, 320), (1024, 728)):
        page.set_viewport_size(dict(width=width, height=height))
        check()
    assert not errors, errors
    print("11 modes, live two-way greeting, one stamp, reload, custom packs and mobile OK")


if __name__ == "__main__":
    run(journey, 1256, 810, scale=0.82, software_ui=True)
