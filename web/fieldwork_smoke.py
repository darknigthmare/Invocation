"""Check opt-in measurements, interruption and preservation of both save stores."""
import json
from math import cos, sin, tau
from smoke import controls, run


def journey(page):
    button, click, capture, errors = controls(page)
    page.set_default_timeout(90000)
    page.on("pageerror", lambda exc: print("ERROR", str(exc)))
    page.evaluate("""localStorage.setItem('abyssarium.1.settings',
        JSON.stringify({quality:'0.55',motion:false,cinema:false,manualClock:true,volume:0}))""")
    page.reload()

    def trail():
        return page.evaluate("JSON.parse(localStorage.getItem('abyssarium.1.essais'))?.entries")

    def snapshot():
        return page.evaluate("""async () => {
          const saved = ['auto','previous','slot1','slot2','slot3'].map(k=>localStorage.getItem('abyssarium.1.'+k))
          const req=indexedDB.open('abyssarium.1.checkpoints.server')
          const db= await new Promise(resolve=>req.onsuccess=()=>resolve(req.result))
          const copy=db.transaction('sessions','readonly').objectStore('sessions').getAll()
          const files=await new Promise(resolve=>copy.onsuccess=()=>resolve(copy.result))
          db.close()
          return {saved,files}
        }""")

    def lab():
        click("open:brief")
        click("open:lab")

    def send(action, op):
        with page.expect_response(lambda r:r.url.endswith("/api/action") and
                                  r.request.post_data_json["action"] == op) as transaction:
            click(action)
        data = transaction.value.json()
        assert "error" not in data, data
        return data["state"]

    def store(action="lab-store"):
        page.check("#lab-proof")
        click(action)

    def fit():
        assert page.locator("#panel .body").evaluate("e=>e.scrollWidth<=e.clientWidth+1")

    lab()
    click("lab-guide")
    click("close")
    assert trail() is None
    lab()
    pad = page.locator(".lab-pad")
    pad.scroll_into_view_if_needed()
    cdp = page.context.new_cdp_session(page)
    for i, kind in enumerate(("mouse", "pen", "touch")):
        click("lab-motif:"+str(i))
        b = pad.bounding_box()
        points = []
        for j in range(37):
            a = tau*j/36
            r = .39 if i != 2 else .39*cos(1.5*a)
            points.append(dict(x=b["x"]+b["width"]*(.5+r*cos(a/2 if i==2 else a)),
                               y=b["y"]+b["height"]*(.5+r*sin((a, a*2, a/2)[i]))))
        if kind == "mouse":
            page.mouse.move(**points[0])
            page.mouse.down()
            for point in points[1:]:
                page.mouse.move(**point)
            page.mouse.up()
        elif kind == "pen":
            for j, point in enumerate(points):
                cdp.send("Input.dispatchMouseEvent", dict(type="mousePressed" if not j else "mouseMoved",
                         button="left", buttons=1, pointerType="pen", **point))
            cdp.send("Input.dispatchMouseEvent", dict(type="mouseReleased", button="left",
                     pointerType="pen", **points[-1]))
        else:
            cdp.send("Emulation.setTouchEmulationEnabled", {"enabled": True})
            for j, point in enumerate(points):
                cdp.send("Input.dispatchTouchEvent",dict(type="touchStart" if not j else "touchMove",
                                                         touchPoints=[point]))
            cdp.send("Input.dispatchTouchEvent",dict(type="touchEnd",touchPoints=[]))
            cdp.send("Emulation.setTouchEmulationEnabled", {"enabled":False})
        if i==2:
            capture("carnet-gestes")
        store()
        entry = trail()[-1]
        print(kind, entry["input"], entry["expected"], entry["read"], len(entry["path"]))
        assert entry["input"] == kind and entry["read"] == entry["expected"]
    pad.press("Space")
    for _ in range(4):
        pad.press("ArrowRight")
    pad.press("Space")
    store()
    assert trail()[-1]["input"] == "keyboard" and trail()[-1]["read"] is None
    click("lab-guide")
    store()
    assert trail()[-1]["input"] == "guide"
    page.set_viewport_size({"width":320,"height":680})
    for section in ("draw","shift","prism","results"):
        click("lab-page:"+section)
        fit()
    capture("carnet-mobile")
    assert "4 gestes libres et 1 modèle" in page.locator(".lab").inner_text()
    click("lab-source:play")
    assert "0 geste libre et 0 modèle" in page.locator(".lab").inner_text()
    click("close")
    print("Drawing with mouse, pen, touch and keyboard plus guided model, consent and mobile OK")

    page.set_viewport_size({"width":1120,"height":720})
    classic=click("new","new")
    button("open:pause").wait_for()
    click("open:pause")
    click("open:lab")
    click("lab-page:prism")
    assert not button("lab-start").count()
    click("home")
    initial=snapshot()
    assert json.loads(initial["saved"][0])["save"] == classic["save"] and initial["files"]

    lab()
    click("lab-page:prism")
    click("lab-start")
    button("dream-hour").wait_for()
    page.keyboard.press("F2")
    button("lab-accept").wait_for()
    assert not button("save:slot1").count()
    click("close")
    click("dream-tip")
    for hour in range(4):
        if hour == 3:
            # The first cocoon is ready, so its actions now show the hatch.
            click("dream-slot:2")
        if hour:
            send("dream-turn:-1","dream_turn")
        state = send("dream-hour","tick")
    assert [n["step"] if n else 0 for n in state["dream"]["nests"]]==[3,0,3]
    click("dream-slot:0")
    send("dream-hatch","dream_hatch")
    click("dream-return")
    send("dream-hatch","dream_hatch")
    button("lab-accept").wait_for()
    capture("carnet-prisme")
    store("lab-accept")
    button("lab-export").wait_for()
    row=trail()[-1]
    assert row["done"] and row["help"] and row["hatches"]==[0,2] and row["turns"]==3
    assert row["switches"]==1 and [e["nests"] for e in row["lights"]]==[[0],[0,2],[0,2],[2]]
    assert initial==snapshot()
    print("Two-nest prism, four lights and two hatches, no change to either save store OK")
    click("lab-page:shift")
    click("lab-plan:7")
    state=send("lab-start","new")
    assert state["relief"]["count"]==3 and not state["power"]["spectral"]
    assert state["inventory"]["MIN-002"]==1
    button("ward:1").wait_for()
    page.keyboard.press("u")
    click("open:myr")
    send("patrol","wing_patrol")
    send("priority:outage","wing_orders")
    send("support","wing_orders")
    send("tick:1","tick")
    send("tick:1","tick")
    click("go:gallery")
    click("ward:1")
    state=send("ward-power","set_power")
    click("close")
    for i,room in enumerate(["physical","spectral","Enclos des braises"]):
        click(f"ward:{i}")
        for mark in state["breaches"][room]["target"]:
            state=send(f"mark:{mark}", "press_symbol")
        click("close")
    click("open:report")
    click("open:contracts")
    send("claim:warden", "claim")
    button("lab-accept").wait_for()
    page.check("#lab-first")
    store("lab-accept")
    button("lab-export").wait_for()
    row=trail()[-1]
    assert row["index"]==7 and row["first"]==0 and row["help"] and row["firstPlay"]
    assert row["orders"]>=4 and row["done"] and row["hours"]==2
    assert all(r["origin"]=="check" for r in trail()) and initial==snapshot()
    print("Custom relief, all interventions, warden bonus and consent OK", row)
    capture("carnet-bilan")
    with page.expect_download() as downloaded:
        click("lab-export")
    doc=json.loads(downloaded.value.path().read_bytes())
    assert doc["entries"]==trail() and doc["format"]=="abyssarium.essais/1"
    click("lab-page:shift")
    click("lab-plan:0")
    send("lab-start","new")
    button("ward:1").wait_for()
    page.keyboard.press("Escape")
    click("lab-leave")
    assert doc["entries"]==trail() and initial==snapshot()
    lab()
    click("lab-page:prism")
    click("lab-start")
    button("dream-hour").wait_for()
    send("dream-hour","tick")
    page.reload()
    assert doc["entries"]==trail() and initial==snapshot()
    lab()
    click("lab-page:results")
    click("lab-clear")
    click("lab-cancel")
    assert trail()
    click("lab-clear")
    click("lab-erase")
    assert trail() is None and initial==snapshot()
    click("close")
    assert click("load:auto","load")["state"]==classic["state"]
    assert not errors, errors
    print("Export, dismiss, reload a temporary session, erase local book, resume main game OK")


if __name__=="__main__":
    run(journey,1120,800,scale=.65,software_ui=True)
