"""Resolve a returning voice across reloads while two broken cells remain accessible."""
from smoke import controls, run


def journey(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(150000)
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
        JSON.stringify({quality:'0.8',motion:false,cinema:false,volume:0,captions:true}))""")
    page.reload()
    click("open:brief")
    page.locator(".relief summary").click()
    page.select_option("#relief-count", "2")
    click("relief", "new")
    button("ward:1").wait_for()
    page.wait_for_function("document.querySelector('#loading').hidden")
    click("ward:1")
    for _ in range(3):
        state = click("tick:1", "tick")["state"]
    case = state["voices"]["groups"]["0"]
    first, second = [str(n["mark"]) for n in case["voices"]]
    assert len(page.locator(".voice-row").all()) == 2
    click("close")
    button("testimony").wait_for()
    capture("voix-galerie")
    click("testimony")
    capture("voix")
    assert click("voice:" + first, "answer_voice")["result"] == "wrong"
    assert click("voice:" + second, "answer_voice")["result"] == "correct"
    page.reload()
    state = click("load:auto", "load")["state"]
    assert state["voices"]["groups"]["0"]["step"] == 1
    page.wait_for_function("document.querySelector('#loading').hidden")
    page.set_viewport_size({"width": 390, "height": 844})
    click("testimony")
    assert page.locator(".voice-row.answered").count() == 1
    assert page.locator("#panel .body").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
    capture("voix-mobile")
    reply = click("voice:" + first, "answer_voice")
    assert reply["result"] == "silence"
    assert reply["state"]["breaches"] == state["breaches"]
    assert reply["state"]["voices"]["groups"]["0"]["resolved"] == 1
    assert button("isolate").is_enabled()
    click("close")
    assert not button("testimony").count()
    assert not errors, errors
    print("Two witnesses, wrong sign, saved response, mobile, free isolation OK")


if __name__ == "__main__":
    run(journey, 1200, 800, scale=.72)
