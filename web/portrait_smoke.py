"""Study a catalogue creature, play with the light and export a real resident portrait."""

import argparse
import json
import statistics
import struct
from smoke import run, controls


def exercise(page, benchmark=False):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(120000)
    page.on("pageerror", lambda exc: print("ERROR", str(exc)))
    page.on("console", lambda m: print("ERROR", m.text[:1400]) if m.type == "error" else None)
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',JSON.stringify({
       quality:'0.55',motion:false,manualClock:true,volume:0,performanceHUD:true
    }))""")
    page.reload()
    book = page.locator('select[data-field="folio"]')
    stage = page.locator(".salon-stage canvas")

    def fit():
        assert page.locator("#panel .body").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
        assert stage.evaluate("e=>e.width>50 && e.height>50 && !!e.getContext('webgl2')")

    def shot():
        with page.expect_download() as downloaded:
            stage.press("F8")
        data = downloaded.value.path().read_bytes()
        assert data[:8] == b"\x89PNG\r\n\x1a\n" and len(data) > 10000
        assert "INF-3" in downloaded.value.suggested_filename
        return struct.unpack(">2I", data[16:24])

    click("open:grimoire")
    click("tab:heraldry")
    book.select_option("INF-3")
    click("cab-enter")
    stage.wait_for()
    fit()
    assert "Étude" in page.locator("#salon-variant").inner_text()
    stage.press("2")
    assert page.locator("#salon-light").input_value() == "1"
    click("cab-closeup")
    assert page.locator("#salon-zoom").input_value() == "100"
    page.select_option("#salon-pose", "2")
    assert shot()[0] > 640
    capture("atelier-portrait")
    stage.press("i")
    page.select_option("#salon-bones", "wings")
    assert page.locator("#salon-pins span").count() == 2
    click("cab-forward")
    assert page.locator("#salon-n").inner_text() == "2 / 2"
    page.wait_for_function("""() => {
       const node=document.querySelector('#salon-pins .chosen')
       return Math.abs(parseFloat(node.style.left)-50)<.01 && Math.abs(parseFloat(node.style.top)-50)<.01
    }""")
    capture("atelier-reperes")
    click("cab-reset")
    assert page.locator("#salon-joints").is_hidden()
    click("cab-next")
    assert "INF-4" in page.locator("#salon-family").inner_text()
    click("cab-prev")
    assert "INF-3" in page.locator("#salon-family").inner_text()
    click("cab-start")
    click("cab-start")
    assert "interrompu" in page.locator("#salon-status").inner_text()
    page.set_viewport_size({"width": 390, "height": 812})
    fit()
    b = stage.bounding_box()
    page.mouse.move(b["x"] + 50, b["y"] + 140)
    page.mouse.down()
    page.mouse.move(b["x"] + 120, b["y"] + 140)
    page.mouse.up()
    capture("atelier-mobile")
    page.set_viewport_size({"width": 320, "height": 660})
    fit()
    click("cab-map")
    page.select_option("#salon-bones", "legs")
    click("cab-back")
    assert page.locator("#salon-n").inner_text() == "2 / 2"
    fit()
    capture("atelier-pattes")
    click("cab-map")
    if benchmark:
        click("cab-start")
        page.locator('[data-act="cab-data"]:enabled').wait_for(timeout=900000)
        with page.expect_download() as downloaded:
            click("cab-data")
        data = json.loads(downloaded.value.path().read_bytes())
        assert data["family"] == "INF-3"
        for key in ["full", "lod"]:
            trial = data[key]
            assert trial["frames"] == 120 and len(trial["intervalsMs"]) == 120
            assert len(trial["detail"]) == 120
            assert abs(statistics.median(trial["intervalsMs"]) - trial["medianMs"]) < 0.011
            assert abs(sorted(trial["intervalsMs"])[113] - trial["p95Ms"]) < 0.011
            print(
                key,
                trial["medianMs"],
                trial["p95Ms"],
                trial["gpu"]["medianMs"],
                trial["primitives"],
            )
        assert set(data["full"]["detail"]) == {0}
        assert max(data["lod"]["detail"]) == 2
        assert (
            data["full"]["primitives"]["triangles"]["mean"]
            > data["lod"]["primitives"]["triangles"]["mean"]
        )
        capture("atelier-profil")
    page.keyboard.press("Escape")
    assert book.input_value() == "INF-3"
    assert page.evaluate("!localStorage.getItem('abyssarium.1.auto')")
    click("close")
    page.set_viewport_size({"width": 1120, "height": 780})
    click("open:brief")
    opening = click("watch", "new")
    button("ward:1").wait_for()
    page.wait_for_function("document.querySelector('#loading').hidden")
    page.keyboard.press("j")
    click("tab:heraldry")
    book.select_option("INF-4")
    click("cab-enter")
    stage.wait_for()
    fit()
    assert "Résident" in page.locator("#salon-variant").inner_text()
    page.select_option("#salon-light", "2")
    click("cab-map")
    page.select_option("#salon-bones", "eyes")
    assert page.locator("#salon-pins span").count() == 6
    click("cab-closeup")
    capture("atelier-gueules")
    # The notice lasts 2.6 s. Observe it even when a software draw takes longer.
    page.evaluate("""() => {
        const node = document.querySelector('#salon-notice')
        window.notices = []
        new MutationObserver(() => window.notices.push(node.textContent))
          .observe(node,{childList:true})
    }""")
    click("cab-voice")
    notices = page.evaluate("window.notices")
    assert any("coupé" in value for value in notices), notices
    click("close")
    assert book.input_value() == "INF-4"
    assert (
        page.evaluate("JSON.parse(localStorage.getItem('abyssarium.1.auto')).save")
        == opening["save"]
    )
    click("close")
    button("go:grimoire").wait_for()
    assert not errors, errors
    print(
        "Catalogue, pose, two lamps, photo, change, cancellation, mobile, live hound and unchanged save OK"
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--benchmark", action="store_true")
    args = parser.parse_args()
    run(lambda p: exercise(p, args.benchmark), 1120, 780, scale=0.65, software_ui=True)
