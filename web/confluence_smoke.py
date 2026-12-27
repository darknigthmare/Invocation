"""One real encounter, a saved choice, a restored answer and a free rehearsal."""
from smoke import controls, run


def journey(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(120000)
    page.on("pageerror", lambda e: print("ERROR", str(e)))
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
        JSON.stringify({quality:'0.55',manualClock:true,motion:false,cinema:false,volume:0,captions:true}))""")
    page.reload()
    click("open:brief")
    before = click("watch", "new")["state"]
    button("ward:1").wait_for()
    page.wait_for_function("document.querySelector('#loading').hidden")
    assert len(before["walkers"]) == 2

    def position():
        return page.evaluate("JSON.parse(localStorage.getItem('abyssarium.1.auto')).walk")

    def fit():
        gone = page.locator(".walk-top button,.walk-rail,.walk-rail button,.walk-signal").evaluate_all("""all=>
          all.filter(el=>{
           const b=el.getBoundingClientRect()
           return b.left<0 || b.right>innerWidth || b.top<0 || b.bottom>innerHeight || el.scrollWidth>el.clientWidth+1
          }).map(el=>[el.className,el.textContent,el.clientWidth,el.scrollWidth])
        """)
        assert not gone, gone

    click("walk-enter")
    fit()
    pair = position()["members"]
    assert set(pair) == before["walkers"].keys()
    click("walk-side")
    click("walk-next")
    keys = [str(i)+("0" if before["walkers"][uid]["first"] == "bow" else "1")
            for i, uid in enumerate(pair)]
    assert button("walk-next").is_disabled()
    click("walk-choose:"+keys[0])
    assert button("walk-next").is_disabled()
    draft = position()
    assert draft["stop"] == 1 and draft["side"] == -1
    capture("rencontre")
    print("First gesture", draft["gestures"])
    page.reload()
    click("load:auto", "load")
    page.wait_for_function("document.querySelector('#loading').hidden")
    assert position() == draft
    for width in (320,390):
        page.set_viewport_size({"width":width,"height":808})
        fit()
    click("walk-choose:"+keys[1])
    capture("rencontre-mobile")
    fit()
    result = click("walk-next","meet")
    assert result["result"] == [True, True]
    after = result["state"]
    for uid in pair:
        e, r = before["entities"][uid], after["entities"][uid]
        assert r["trust"] == e["trust"]+1 and r["habitat"] == e["habitat"]
        assert after["walkers"][uid]["rest"] == 4
    assert after["inventory"] == before["inventory"]
    assert position()["stop"] == 2
    print("Both residents responded", list(after["companions"].values())[0]["welcomed"])
    click("walk-angle")
    page.set_viewport_size({"width":1120,"height":720})
    capture("banc")
    page.reload()
    loaded = click("load:auto", "load")["state"]
    page.wait_for_function("document.querySelector('#loading').hidden")
    assert position()["stop"] == 2 and position()["overhead"]
    assert loaded["companions"] == after["companions"]
    click("walk-next")
    click("walk-next")
    assert not button("walk-next").count()
    click("walk-practice")
    assert not position()["members"]
    click("walk-next")
    click("walk-choose:00")
    click("walk-choose:11")
    click("walk-next")
    assert position()["stop"] == 2
    capture("rencontre-essai")
    assert page.evaluate("JSON.parse(localStorage.getItem('abyssarium.1.auto')).save") == result["save"]
    page.keyboard.press("Escape")
    button("walk-enter").wait_for()
    assert position() is None
    assert not errors, errors
    print("Recovered twice, one encounter, free rehearsal, return to gallery")


if __name__ == "__main__":
    run(journey,1120,720,scale=.65)
