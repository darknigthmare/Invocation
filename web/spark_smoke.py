"""Pay for a single tandem rescue. The lantern fly continues when Myr works alone."""
from smoke import controls, run


def journey(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(120000)
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
        JSON.stringify({quality:'0.75',manualClock:true,motion:false,cinema:false,volume:0,captions:true}))""")
    page.reload()
    click("open:brief")
    before = click("watch", "new")["state"]
    button("ward:1").wait_for()
    page.wait_for_function("document.querySelector('#loading').hidden")
    page.keyboard.press("u")
    click("open:myr")
    click("patrol", "wing_patrol")
    click("support", "wing_orders")
    button("rescue-pair").scroll_into_view_if_needed()
    capture("eclat")
    result = click("rescue-pair", "wing_duet")["state"]
    assert result["cycles"] == before["cycles"] + 1
    assert result["inventory"]["MIN-002"] == before["inventory"]["MIN-002"] - 1
    assert result["wing"]["scout"]["spark"]["duets"] == result["wing"]["scout"]["rescues"] == 1
    assert result["breaches"]["spectral"]["phase"] == "isolated"
    assert not button("rescue-pair").count()
    click("go:gallery")
    click("ward:0")
    click("breach", "start_breach")
    click("close")
    page.keyboard.press("u")
    click("open:myr")
    final = click("tick:1", "tick")["state"]
    assert final["wing"]["scout"]["at"] == "gate"
    assert final["wing"]["scout"]["spark"]["at"] == "store"
    assert final["inventory"]["MIN-002"] == result["inventory"]["MIN-002"]
    page.reload()
    restored = click("load:auto", "load")["state"]
    assert restored["wing"] == final["wing"]
    page.wait_for_function("document.querySelector('#loading').hidden")
    capture("ronde")
    assert not errors, errors
    print("Myr, Éclat, one payment, independent patrol and two saves OK")


if __name__ == "__main__":
    run(journey, 1280, 900, scale=.52)
