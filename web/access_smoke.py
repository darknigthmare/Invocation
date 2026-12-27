"""Check the real settings UI and a simulated standard gamepad in Chromium.

Run after npm run build. A physical gamepad is still needed for hardware QA.
"""
import json
import os
from pathlib import Path

from smoke import controls, run


def journey(page):
    button, click, _, errors = controls(page)
    page.set_default_timeout(120000)

    def preferences():
        return page.evaluate("JSON.parse(localStorage.getItem('abyssarium.1.settings'))")

    def fit():
        panel = page.locator("#panel .body")
        assert panel.evaluate("el=>el.scrollWidth <= el.clientWidth+1")
        assert page.locator("#panel").evaluate("el=>el.getBoundingClientRect().bottom<=innerHeight+1")

    def shot(name):
        if folder := os.environ.get("SCREENSHOTS"):
            page.evaluate("document.fonts.ready")
            page.wait_for_timeout(330)
            page.screenshot(path=Path(folder) / (name + ".png"), animations="disabled")

    def pagedown(n):
        page.evaluate("""async n=>{
          const frame=()=>new Promise(requestAnimationFrame)
          pad.buttons[n].pressed=true
          await frame()
          await frame()
          pad.buttons[n].pressed=false
          await frame()
        }""", n)

    page.add_init_script("""
      window.pad={connected:true,mapping:'standard',index:0,axes:[0,0,0,0],
        buttons:Array.from({length:16},()=>({pressed:false,value:0}))}
      Object.defineProperty(navigator,'getGamepads',{value:()=>[window.pad]})
    """)
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
        JSON.stringify({quality:'0.55',motion:false,volume:0}))""")
    page.reload()
    button("new").wait_for()
    page.evaluate("document.fonts.ready")
    page.evaluate("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
    pagedown(13)
    assert page.evaluate("document.activeElement.dataset.act") == 'open:brief'
    pagedown(12)
    assert page.evaluate("document.activeElement.dataset.act") == 'new'
    click("open:settings")
    fit()
    shot("settings")
    original = button("toggle:contrast").evaluate("el=>parseFloat(getComputedStyle(el).fontSize)")
    page.select_option('[data-field=textSize]', '130')
    assert button("toggle:contrast").evaluate("el=>parseFloat(getComputedStyle(el).fontSize)") > original
    click("toggle:contrast")
    click("toggle:spatialAudio")
    click("toggle:performanceHUD")
    click("open:bindings")
    click("toggle:toggleSprint")
    page.select_option('[data-bind="mouse:2"]', "KeyM")
    page.select_option('[data-bind="pad:2"]', "KeyB")
    page.select_option('[data-bind="key:KeyE"]', "Space")
    assert page.locator('[data-bind="key:KeyE"]').input_value() == "Space"
    page.locator("#panel .body").evaluate("e=>e.scrollTop=0")
    fit()
    shot("controls")
    page.set_viewport_size(dict(width=360, height=780))
    fit()
    shot("controls-mobile")
    pagedown(1)
    button("toggle:contrast").wait_for()
    fit()
    shot("contrast-mobile")
    page.reload()
    button("new").wait_for()
    assert page.locator("body.contrast.large-text").count()
    prefs = preferences()
    assert prefs['bindings']['mouse']['2'] == 'KeyM'
    assert prefs['bindings']['pad']['2'] == 'KeyB'
    assert prefs['toggleSprint'] and prefs['performanceHUD'] and not prefs['spatialAudio']
    print("Settings, focus, remapping, contrast and large text at 360 px OK", flush=True)

    page.evaluate("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
    pagedown(0)
    page.locator("#viewport canvas").wait_for()
    page.locator("#loading").wait_for(state="hidden")
    page.locator("#meter").wait_for()
    page.wait_for_function("document.querySelector('#meter').textContent.includes('P99')")
    shot("hud-mobile")
    page.locator("#viewport canvas").dispatch_event("pointerdown", dict(button=2,pointerType='mouse'))
    page.locator('#panel[data-page="estate"]').wait_for()
    print('Map from mouse OK')
    pagedown(1)
    page.locator('#veil').wait_for(state='hidden')
    pagedown(2)
    page.locator('#panel[data-page="devices"]').wait_for()
    print('Gamepad devices OK')
    pagedown(1)
    page.locator('#veil').wait_for(state='hidden')
    page.keyboard.press("Space")
    # B opened the automata beside the habitat, so Interact now opens that station.
    page.locator('#panel[data-page="habitat"]').wait_for()
    click("close")
    page.keyboard.press("Digit3")
    page.locator('#panel[data-page="ritual"]').wait_for()
    print("Keyboard shortcuts OK")
    click("trace")
    for pos in range(3):
        if pos:
            pagedown(13)
        print("Rune",pos,page.evaluate("document.activeElement.dataset.rune"))
        pagedown(0)
    page.locator("#trace").wait_for(state="hidden")
    assert button("invoke").is_enabled()
    click("close")
    page.keyboard.press('Escape')
    click("open:settings")
    with page.expect_download() as downloaded:
        click("profile-export")
    report = json.loads(downloaded.value.path().read_text())
    assert report["scene"] == 'hall' and report["frames"] == len(report["intervalsMs"]) > 0
    assert report["medianMs"] > 0 and report["width"] > 0
    click("open:bindings")
    click("reset-bindings")
    assert preferences()["bindings"]["key"]["KeyE"] == "KeyE"
    assert not preferences()["toggleSprint"]
    assert not errors, errors
    print("Gamepad navigation, mouse, keyboard, report and reset OK", flush=True)


if __name__ == '__main__':
    run(journey, 1280, 800)
