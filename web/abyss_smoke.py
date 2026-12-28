"""Vérification WebGL des deux directions artistiques. Construire dist avant le test."""

from pathlib import Path
import os

from smoke import run, controls


def verify(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(145000)
    resources = set()
    page.on(
        "request",
        lambda r: resources.add(r.url.split("/abime/")[-1]) if "/abime/" in r.url else None,
    )
    page.evaluate("""() => localStorage.setItem('abyssarium.1.settings', JSON.stringify({
         quality:'0.55', motion:false, cinema:false, manualClock:true, volume:0
    }))""")
    page.reload()
    click("open:settings")
    assert button("look:legacy").get_attribute("aria-pressed") == "true"
    for width, height in [(320, 640), (390, 844), (844, 390), (1120, 720)]:
        page.set_viewport_size({"width": width, "height": height})
        page.evaluate("document.fonts.ready")
        page.wait_for_function("""() => document.querySelectorAll('.art-option').length === 2 &&
          [...document.querySelectorAll('.art-option')].every(b=>{
           const r=b.getBoundingClientRect()
           return r.left>=0 && r.right<=innerWidth && b.scrollWidth<=b.clientWidth+1
             && b.scrollHeight<=b.clientHeight+1
          })""")
    capture("choix-de-lumiere")
    click("close")
    initial = click("new", "new")["save"]
    page.wait_for_function("document.querySelector('#loading').hidden")

    def saved():
        return page.evaluate("JSON.parse(localStorage.getItem('abyssarium.1.auto')).save")

    def picture(name):
        page.evaluate("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
        with page.expect_download() as shot:
            page.keyboard.press("F8")
        blob = shot.value.path().read_bytes()
        if "SCREENSHOTS" in os.environ:
            (Path(os.environ["SCREENSHOTS"]) / (name + ".png")).write_bytes(blob)
        assert blob.startswith(b"\x89PNG")
        return blob

    def settings():
        page.keyboard.press("Escape")
        click("open:settings")

    def select(look, state):
        click("look:" + look)
        assert button("look:" + look).get_attribute("aria-pressed") == "true"
        page.wait_for_function("s=>document.body.dataset.lens===s", arg=state)
        assert saved() == initial

    soft = picture("avant-style")
    assert not resources, resources
    print("Lueurs", len(soft), flush=True)
    settings()
    select("abyss", "ready")
    assert len(resources) == 21, resources
    page.locator('[data-field="weather"]').select_option("snow")
    click("close")
    dark = picture("abime-style")
    assert soft != dark
    assert saved() == initial
    print("Abîme", len(dark), flush=True)
    settings()
    page.locator('[data-field="weather"]').select_option("house")
    select("legacy", "original")
    click("close")
    restored = picture("retour-style")
    assert soft == restored, (len(soft), len(restored))
    assert saved() == initial
    assert not errors, errors[:1]
    print("Même photo et même sauvegarde au retour. Aucune matière optionnelle au premier plan.")


if __name__ == "__main__":
    run(verify, 1120, 720, scale=0.65, software_ui=True)
