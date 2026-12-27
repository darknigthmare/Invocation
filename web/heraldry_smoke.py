"""Gamepad, touch, 130% type and a disabled pack on the very same card."""
from smoke import controls, run


def journey(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(120000)
    page.add_init_script("""
      window.pad={connected:true,mapping:'standard',index:0,axes:[0,0,0,0],
        buttons:Array.from({length:16},()=>({pressed:false,value:0}))}
      Object.defineProperty(navigator,'getGamepads',{value:()=>[window.pad]})
    """)
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
        JSON.stringify({quality:'0.55',manualClock:true,motion:false,cinema:false,volume:0,
          textSize:'130',contrast:true}))""")
    page.reload()

    def press(n):
        page.evaluate("""async n=>{
          const frame=()=>new Promise(requestAnimationFrame)
          pad.buttons[n].pressed=true
          await frame()
          await frame()
          pad.buttons[n].pressed=false
          await frame()
        }""", n)

    def bookmark():
        return page.evaluate("JSON.parse(localStorage.getItem('abyssarium.1.auto')).bookmark")

    def fit():
        page.evaluate("document.fonts.ready")
        assert page.locator(".tabs button").evaluate_all(
            "list=>list.every(b=>getComputedStyle(b).whiteSpace==='nowrap'&&b.clientWidth>=b.scrollWidth)"
        )
        for selector in ("#panel .body", ".folio", ".folio-card", ".folio h3", ".folio-switch"):
            assert page.locator(selector).evaluate("e=>e.scrollWidth<=e.clientWidth+1"), selector

    def turn(dx, dy=0):
        emblem = page.locator(".house-emblem")
        emblem.scroll_into_view_if_needed()
        box = emblem.bounding_box()
        x, y = box["x"] + box["width"]/2, box["y"] + box["height"]/2
        client = page.context.new_cdp_session(page)
        for i in range(6):
            client.send("Input.dispatchTouchEvent", {
                "type": "touchEnd" if i == 5 else ("touchStart" if not i else "touchMove"),
                "touchPoints": [] if i == 5 else [{"x": x + i*dx/4, "y": y + i*dy/4}],
            })
        client.detach()
        page.evaluate('new Promise(requestAnimationFrame)')

    click("new", "new")
    click("go:grimoire")
    click("tab:packs")
    click("pack:DLC09", "set_pack")
    click("tab:heraldry")
    menu = page.locator("select[data-field=folio]")
    product = page.locator("select[data-field=yieldId]")
    assert menu.locator("option").count() > 212
    menu.select_option("DLC09-B1")
    product.select_option("BIO-023")
    assert product.input_value() == "BIO-023" and menu.input_value() == "DLC09-B1"
    initial = bookmark()
    press(5)
    assert product.input_value() == "BIO-023" and menu.input_value() != "DLC09-B1"
    press(4)
    assert initial == bookmark()
    press(7)
    assert product.input_value() != "BIO-023"
    press(6)
    assert product.input_value() == "BIO-023"
    menu.select_option("DLC09-B1")
    fit()
    page.locator(".tabs").scroll_into_view_if_needed()
    capture("blason-manette")
    print("Both shoulders and triggers, correct product")
    page.set_viewport_size({"width": 390, "height": 844})
    fit()
    turn(-85)
    assert menu.input_value() != "DLC09-B1"
    turn(85)
    assert bookmark() == initial
    turn(7, -50)
    assert bookmark() == initial
    page.locator(".folio-card").scroll_into_view_if_needed()
    capture("blason-poche")
    print("Two swipes and a vertical movement, no overflow")
    click("tab:packs")
    click("pack:DLC09", "set_pack")
    click("tab:heraldry")
    fallback = bookmark()
    assert fallback["family"] == menu.input_value() and fallback["resource"] == "BIO-023"
    assert not menu.locator("option[value^=DLC09]").count()
    assert button("target:" + fallback["family"]).count()
    fit()
    page.reload()
    click("load:auto", "load")
    click("go:grimoire")
    click("tab:heraldry")
    assert fallback == bookmark() and fallback["family"] == menu.input_value()
    assert product.input_value() == "BIO-023"
    product.select_option("")
    assert menu.locator("option").count() == 212
    assert not errors, errors
    print("DLC09 selection correctly replaced, filter restored after reload")


if __name__ == "__main__":
    run(journey, 1120, 850, scale=.83)
