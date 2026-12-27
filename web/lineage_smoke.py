"""Render synthetic family trees with the real grimoire and client modules."""
import os
import shutil
import subprocess
from pathlib import Path

from playwright.sync_api import sync_playwright


# Serve just the client modules. Synthetic entities never enter a save.
SERVER = """
import { createServer } from 'vite'
const server = await createServer({ logLevel:'error', server:{host:'127.0.0.1',port:0} })
await server.listen()
console.log(server.resolvedUrls.local[0])
"""

SHELL = """<!doctype html><html lang="fr"><meta charset="utf-8"><link rel="stylesheet" href="/src/style.css">
<div id="veil" class="side"><section id="panel" data-page="grimoire">
  <header><div><small>La demeure · Cycle 42</small><h2>Grimoire</h2></div></header>
  <div class="body"></div>
</section></div>
<script type="module">
import {game as g} from '/src/game.js'
import {grimoire} from '/src/pages.js'
g.reset()
g.uid = 'central'
g.byId = {'INF-3':{name:'Diablotin',pack:'CORE'},'ALT-4':{name:'Masqué',pack:'ALT'}}
function entity(name, parents = [], rig = 'biped', family = 'INF-3'){
  return { name,parents,mutations:[],anatomy:{},genome:{rig,family,stability:.91} }
}
const entities={
  central:entity('Astrée',['mother','father']),
  mother:entity('Orée',['oldest','oldone']),
  father:entity('Sélène',['oldest','absent']),
  oldest:{...entity('Ancêtre'),egg_seed:'0'},
  oldone:entity('Antares'),
  child:entity('Nébuleuse',['central','father']),
  shadow:{...entity('Mirage'),echo_of:'central'},
  absent:entity('Masqué',['ancient'],'biped','ALT-4'),
  ancient:entity('Aïeule')
}
g.state={entities,enabled_packs:['CORE','ALT'],active_packs:['CORE']}
window.draw=(id,large=false)=>{
  if(large){
    entities.mother.name='<img src=x onerror=alert()>'
    entities.central.name='W'.repeat(32)
    for(let i=0;i<80;i++)entities['child'+i]=entity('Spécimen '+i,['central','father'])
  }
  g.form.lineage=id
  document.querySelector('.body').innerHTML=grimoire('lineage',true)
  return [g.form.lineage,g.uid]
}
window.onlyHidden=()=>{
  g.state.entities={absent:entities.absent}
  draw()
}
window.empty=()=>{
  g.state.entities={}
  draw()
}
draw()
</script></html>"""


def check(page, origin):
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.route("**/", lambda r: r.fulfill(status=200, content_type="text/html", body=SHELL))
    page.goto(origin)
    page.locator(".lineage").wait_for()
    page.evaluate("document.fonts.ready")

    def capture(name):
        if "SCREENSHOTS" in os.environ:
            page.screenshot(path=Path(os.environ["SCREENSHOTS"]) / (name + ".png"), animations="disabled")

    def links():
        return page.locator(".kin-person").evaluate_all(
            "nodes => nodes.map(n=>n.dataset.act.split(':')[1])"
        )

    assert links() == ["mother", "father", "child", "shadow", "oldest", "oldone"]
    assert page.locator(".kin-center h4").inner_text() == "Astrée"
    assert page.locator('[data-act="kincompare:shadow"]').is_visible()
    assert page.locator(".kin-echo .kin-person").count() == 1
    assert "Masqué" not in page.locator(".lineage").text_content()
    capture("lineage")
    assert page.evaluate("draw('shadow')") == ["shadow", "central"]
    assert links() == ["central"]
    assert "Source de l’écho" in page.locator(".kin-up").inner_text()
    capture("lineage-echo")
    page.evaluate("draw('oldest')")
    assert "Éclosion" in page.locator(".kin-center").text_content()
    assert links() == ["mother", "father"]
    page.evaluate("draw('father')")
    assert "Transmission masquée" in page.locator(".kin-inheritance").text_content()
    assert "Aïeule" not in page.locator(".kin-tree").text_content()
    assert "ancient" not in links()
    assert page.evaluate("draw('absent')") == ["central", "central"]
    page.evaluate("draw('central', true)")
    assert page.locator(".lineage img").count() == 0
    assert "<img" in page.locator(".kin-up").text_content()
    page.locator(".kin-history summary").click()
    for width in (960, 390, 320):
        page.set_viewport_size({"width": width, "height": 810})
        assert page.locator(".body").evaluate("el => el.scrollWidth <= el.clientWidth")
        assert page.locator(".kin-links").evaluate_all(
            "nodes => nodes.every(el => el.scrollWidth <= el.clientWidth)"
        )
        assert page.locator(".kin-down .kin-links").first.evaluate(
            "el => el.scrollHeight > el.clientHeight"
        )
    capture("lineage-mobile")
    page.evaluate("onlyHidden()")
    assert "Réactivez les packs" in page.locator(".body").text_content()
    assert not links()
    page.evaluate("empty()")
    assert page.locator('[data-act="go:ritual"]').is_visible()
    assert not errors, errors
    print("Lineages, shared ancestors, echoes, hidden packs, escaped names and mobile sizing OK")


if __name__ == "__main__":
    with subprocess.Popen(
        ["node", "--input-type=module", "-e", SERVER], cwd=Path(__file__).parent,
        text=True, stdout=subprocess.PIPE,
    ) as server, sync_playwright() as pw:
        try:
            origin = server.stdout.readline().strip()
            browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
            check(browser.new_page(viewport={"width": 1080, "height": 800}), origin)
            browser.close()
        finally:
            server.terminate()
