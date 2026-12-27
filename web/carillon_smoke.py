"""One real ceremony with a reload and one demonstration from the register."""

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

    def fit():
        page.locator("#chime-sheet").wait_for()
        page.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
        widths = page.locator(
            ".chime-grid,#chime-sheet,#chime-book,#chime-end,.chime-pick,.chime-pick button,.chime-bars,.chime-bars button,.chime-time"
        ).evaluate_all(
            "ns=>ns.filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>[n.className||n.id,n.scrollWidth,n.clientWidth])"
        )
        assert not widths, widths
        assert not errors, errors
        assert page.locator(
            "#chime-end .primary:enabled, #chime-end .primary:enabled svg"
        ).evaluate_all("ns=>ns.every(n=>getComputedStyle(n).color==='rgb(20, 15, 16)')")

    def choose(key):
        button("chime-" + key).evaluate("b=>b.click()")

    def book():
        page.wait_for_function("document.querySelector('#loading').hidden")
        page.keyboard.press("j")
        click("tab:powers")
        assert page.locator("[data-act^='chime-open:ABL-']").count() == 105
        proofs = page.locator(".gift-row [data-gift] path").evaluate_all(
            """paths => {
            const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d',{willReadFrequently:true})
            function print(path, size) {
                canvas.width=canvas.height=size
                ctx.scale(size / 24, size / 24)
                ctx.lineCap=ctx.lineJoin='round'
                ctx.lineWidth=1.46
                ctx.stroke(new Path2D(path.getAttribute('d')))
                const raster = ctx.getImageData(0,0,size,size).data
                return Array.from(raster.filter((a,i)=>i%4===3), x=>x>110?'1':'0').join('')
            }
            return [24,64].map(size=>{
                const marks=paths.map(p=>print(p,size))
                return [new Set(marks).size,Math.min(...marks.map(s=>s.replaceAll('0','').length))]
            })
        }"""
        )
        assert all(count == 105 and area > size for (count, area), size in zip(proofs, [24, 64])), (
            proofs
        )
        print("Empreintes en 24 et 64 px", proofs)
        click("chime-open")
        fit()

    preferences(False)
    page.reload()
    click("open:brief")
    world = click("watch", "new")["state"]
    uid = next(k for k, e in world["entities"].items() if e["genome"]["family"] == "INF-3")
    old_energy = world["entities"][uid]["energy"]
    book()
    assert page.locator("[data-chime='uid']").input_value() == uid
    capture("cloches-registre")
    first = click("chime-begin:live", "chime_begin")["state"]
    current = first["recital"]
    for i, move in enumerate((4, 6, 0, 2, 3, 0)):
        if i == 2:
            page.keyboard.press("Escape")
            button("chime-open").wait_for()
            preferences(True)
            page.set_viewport_size(dict(width=320, height=700))
            page.reload()
            resume = click("load:auto", "load")["state"]
            assert resume["recital"] == current and resume["entities"][uid]["energy"] == old_energy
            book()
            capture("cloches-mobile")
            print("Two beats recovered without debit")
        if i == 3:
            page.set_viewport_size(dict(width=667, height=320))
            fit()
            with page.expect_download() as save:
                page.keyboard.press("F8")
            assert "Carillon" in save.value.suggested_filename
        if i == 4:
            page.set_viewport_size(dict(width=390, height=844))
        if i == 0:
            page.keyboard.press("2")
            page.keyboard.press("g")
            assert button("chime-stroke:1").get_attribute("aria-pressed") == "true"
        elif i == 1:
            page.locator(".chime-hits button").nth(0).click()
            click("chime-stroke:2")
            capture("cloches-rafale")
        else:
            choose("target:" + str(move % 3))
            choose("stroke:" + str(move // 3))
        fit()
        expected = current["options"][move]
        state = click("chime-play", "chime_step")["state"]
        current = state["recital"]
        assert current["result"] == expected
    fit()
    assert current["won"] and len(state["laurels"][uid]) == 1
    assert state["entities"][uid]["energy"] == old_energy - 15
    capture("cloches-laurier")
    click("chime-end", "chime_step")
    fit()
    assert button("chime-begin:live").is_disabled()
    page.keyboard.press("Escape")
    button("chime-open").wait_for()
    page.locator(".search input").fill("tissage spectral")
    click("chime-open:ABL-ARA-1")
    fit()
    assert "Tissage spectral" in page.locator(".chime-powers").inner_text()
    setup = click("chime-begin:study", "chime_begin")["state"]
    assert setup["recital"]["powers"][0] == "ABL-ARA-1"
    click("chime-play", "chime_step")
    choose("end")
    state = click("chime-end", "chime_step")["state"]
    assert "recital" not in state
    assert state["entities"][uid]["energy"] == old_energy - 15
    assert not errors, errors
    print(
        "Laurel, six forecasts, keyboard, 3D selection, F8, 320/390/667, 130%, free projection OK"
    )


if __name__ == "__main__":
    run(journey, 1120, 756, scale=0.51, software_ui=True)
