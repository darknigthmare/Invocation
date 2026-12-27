"""Deferred room geometry, independent opening order and failed-load recovery."""

from collections import Counter
import re
from smoke import controls, run

MODULES = {
    key: key + ("-view" if key not in {"garden", "depot", "myr"} else "")
    for key in [
        "tide",
        "mortar",
        "basket",
        "wing",
        "gantry",
        "crucible",
        "whisper",
        "dream",
        "mirror",
        "garden",
        "depot",
        "myr",
    ]
}


def journey(page):
    button, click, _, errors = controls(page)
    page.set_default_timeout(181000)

    # All Three.js entry points stay off the menu even on a cold launch.
    menu = page.evaluate(
        "performance.getEntriesByType('resource').map(e=>e.name).filter(s=>s.endsWith('.js'))"
    )
    assert not any(
        re.search(r"/assets/(three-|scene-|creatures-|confluence-)", name) for name in menu
    ), menu
    print("Scripts du menu", len(menu))

    def act(action, **args):
        nonlocal save
        response = page.request.post(
            page.url + "api/action", data={"action": action, "args": args, "save": save}
        ).json()
        assert "error" not in response, response
        save = response["save"]
        return response["result"]

    save = None
    act("new")
    act("set_pack", pack="DLC08", enabled=True)
    uid = act("summon", archetype="CHI-1", seed=2, ingredients={"MIN-001": 1})
    act("transfer", uid=uid, habitat="physical")
    page.evaluate(
        """file=>{
       localStorage.setItem('abyssarium.1.auto',JSON.stringify(file))
       localStorage.setItem('abyssarium.1.settings',JSON.stringify({
         quality:'0.55',motion:false,cinema:false,manualClock:true,volume:0,captions:true}))
    }""",
        dict(save=save, uid=uid, place="hall", time=1),
    )
    seen = Counter()

    def observe(request):
        for key, prefix in MODULES.items():
            if re.search("/assets/" + prefix + r"-[A-Za-z0-9_-]{8}\.js$", request.url):
                seen[key] += 1

    page.on("request", observe)

    def home():
        page.reload()
        click("load:auto", "load")
        page.wait_for_function("document.querySelector('#loading').hidden")
        assert not errors, errors

    def ready(name):
        page.wait_for_function(
            "name=>JSON.parse(localStorage.getItem('abyssarium.1.auto')).place===name&&document.querySelector('#loading').hidden",
            arg=name,
        )
        page.evaluate(
            "()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))"
        )
        assert not errors, errors
        print(name, dict(seen), flush=True)

    def saved():
        return page.evaluate("localStorage.getItem('abyssarium.1.auto')")

    def estate(key):
        page.keyboard.press("m")
        click("travel:" + key)
        ready(key)

    home()
    ready("hall")
    assert not seen, seen
    original = saved()
    block = "**/assets/tide-view-*.js"
    page.route(block, lambda route: route.abort())
    page.keyboard.press("f")
    page.wait_for_function(
        "document.querySelector('#toast').textContent.includes('Ouverture de la salle interrompue')"
    )
    assert saved() == original
    assert errors == ["Failed to load resource: net::ERR_FAILED"], errors
    errors.clear()
    assert seen == {"tide": 1}, seen
    estate("garden")
    assert seen == {"tide": 1, "garden": 1}, seen
    garden = saved()
    print("Blocked visit · hall retained and garden reachable")
    # Also fail before installing a saved room. No successful load and
    # no replacement of the prior checkpoint are allowed in this case.
    page.unroute(block)
    block = "**/assets/garden-*.js"
    page.route(block, lambda route: route.abort())
    page.reload()
    click("load:auto")
    page.wait_for_function(
        "document.querySelector('#toast').textContent.includes('Ouverture de la salle interrompue')"
    )
    assert saved() == garden
    assert errors == ["Failed to load resource: net::ERR_FAILED"], errors
    errors.clear()
    assert button("load:auto").is_visible()
    print("Blocked restore · prior checkpoint retained")
    page.unroute(block)
    seen.clear()
    home()
    ready("garden")
    assert seen == {"garden": 1}, seen
    for name in ("tide", "mirror", "crucible", "whisper", "dream", "depot", "wing"):
        estate(name)
    click("go:gantry")
    ready("gantry")
    click("go:wing")
    ready("wing")
    page.keyboard.press("m")
    click("travel:alchemy")
    click("go:mortar")
    ready("mortar")
    page.keyboard.press("m")
    click("travel:grimoire")
    click("tab:packs")
    click("go:basket")
    ready("basket")
    assert seen == Counter(MODULES.keys()), seen
    assert not errors, errors
    print("Eleven rooms and Myr visited · one request per entry, two safe failures")


if __name__ == "__main__":
    run(journey, 1120, 724, scale=0.48, software_ui=True)
