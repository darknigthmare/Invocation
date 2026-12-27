"""Count real WebGL draw calls. Menus and keyboard navigation remain alive in still mode."""

from smoke import run, controls


def journey(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(120000)
    page.evaluate("""() => {
      localStorage.setItem('abyssarium.1.settings',JSON.stringify({manualClock:true,volume:0,motion:false,quality:'0.55',cinema:false}))
    }""")
    page.reload()
    page.evaluate("""() => {
      window.draws = 0
      for(const key of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']) {
        const proto=WebGL2RenderingContext.prototype, old=proto[key]
        proto[key]=function(...args){
           if(this.canvas.closest?.('#viewport')) window.draws++
           return old.apply(this,args)
        }
      }
    }""")
    last = 0

    def idle(where):
        nonlocal last
        counts = page.evaluate("""async() => {
          const samples=[]
          for(let i=0;i<10;i++) {
             await new Promise(resolve=>requestAnimationFrame(resolve))
             samples.push(window.draws)
          }
          return samples
        }""")
        assert counts[3] > last and counts[3] == counts[-1], (where, last, counts)
        print(
            where, counts[3] - last, "new draws, then", counts[-1] - counts[3], "in six idle frames"
        )
        last = counts[-1]
        assert not errors, errors

    click("new", "new")
    page.wait_for_selector("#viewport canvas:visible")
    page.wait_for_function("document.querySelector('#loading').hidden")
    idle("Sanctuaire")
    page.keyboard.down("ArrowLeft")
    page.wait_for_function("previous=>window.draws>previous", arg=last)
    page.keyboard.up("ArrowLeft")
    idle("Tour")
    page.set_viewport_size(dict(width=920, height=600))
    idle("Dimensions")
    click("go:market")
    click("tab:bag")
    click("trade:MIN-002")
    click("hold")
    idle("Prise")
    click("rotate")
    idle("Rotation")
    click("use")
    idle("Dépôt")
    click("go:ritual")
    click("trace")
    for idx, tag in enumerate(["origin", "form", "stability"]):
        box = page.locator(f'[data-rune="{tag}"]').bounding_box()
        page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2, steps=4)
        if not idx:
            page.mouse.down()
    page.mouse.up()
    page.evaluate("""() => {
        window.phases=[]
        const rite=document.querySelector('#rite')
        new MutationObserver(()=>window.phases.push(rite.dataset.phase)).observe(rite,{attributeFilter:['data-phase']})
    }""")
    click("invoke", "summon")
    page.wait_for_function("window.phases.length && document.querySelector('#rite').hidden")
    phases = page.evaluate("window.phases")
    assert phases == ["anticipation", "apparition", "stabilisation", "residu"], phases
    print("Phases", phases)
    idle("Invocation")
    for room in ["garden", "crypt"]:
        click("open:estate")
        click("travel:" + room)
        if button("close").is_visible():
            click("close")
        idle(room)

    with page.expect_download() as shot:
        page.keyboard.press("F8")
    assert shot.value.path().stat().st_size > 10000
    idle("Photographie")
    page.keyboard.press("Escape")
    page.locator('#panel [data-act="open:settings"]').click()
    click("toggle:motion")
    click("close")
    page.wait_for_function("document.querySelector('#veil').hidden")
    values = page.evaluate("""async() => {
        const draws=[]
        for (let k=0;k<4;k++){
            await new Promise(resolve=>requestAnimationFrame(resolve))
            draws.push(window.draws)
        }
        return draws
    }""")
    assert all(x < y for x, y in zip(values, values[1:])), values
    assert not errors, errors
    print("Motion resumed", values)


if __name__ == "__main__":
    run(journey, 600, 420, scale=0.6, software_ui=True)
