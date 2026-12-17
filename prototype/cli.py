"""Offline interactive prototype. Run python prototype/cli.py."""
import shlex
from pathlib import Path
from world import World
from persistence import save,load
from economy import market_catalog
from alchemy import RECIPES,experimental_recipes
G=["origin","form","stability"]
HELP="""status | bestiary [search] | market [prefix] | recipes
pack ID on/off | buy ID QTY | sell ID QTY
summon ARCHETYPE INGREDIENT QTY SEED | build NAME RIG
transfer UID HABITAT | tune HABITAT PARAM VALUE | power HABITAT on/off
care UID | ability UID | harvest UID | transform RECIPE QTY
tick [COUNT] | save | load | quit"""
def new_world():
    w=World(credits=500)
    w.unlock_market()
    return w
def switch(value):
    if value not in ("on","off"): raise ValueError("Expected on/off")
    return value=="on"
def execute(w,line,path):
    a=shlex.split(line)
    if not a: return w,None
    cmd,*v=a
    if cmd=="help": result=HELP
    elif cmd=="status": result={"credits":w.credits,"inventory":w.inventory,"habitats":w.habitats,"environment":w.environment,"entities":{k:{"archetype":e.genome.family,"rig":e.genome.rig,"energy":e.energy,"stress":e.stress,"habitat":e.habitat,"powers":w.power_profile(k)} for k,e in w.entities.items()}}
    elif cmd=="bestiary": result=[r for r in w.available_archetypes() if not v or v[0].casefold() in (r["id"]+" "+r["name"]).casefold()]
    elif cmd=="market": result={k:{**r,"stock":w.market_stock.get(k,0)} for k,r in market_catalog().items() if not v or k.startswith(v[0].upper())}
    elif cmd=="recipes": result={**RECIPES,**experimental_recipes()}
    elif cmd=="pack": result=w.set_pack(v[0],switch(v[1]))
    elif cmd in ("buy","sell"): result=w.trade(v[0],int(v[1]),cmd=="buy",experimental=True)
    elif cmd=="summon": result=w.summon(G,{v[1]:int(v[2])},int(v[3]),experimental=True,archetype=v[0])
    elif cmd=="build": result=w.build_habitat(v[0],v[1],paid=True)
    elif cmd=="transfer": result=w.transfer(*v)
    elif cmd=="tune": result=w.tune_habitat(v[0],**{v[1]:int(v[2])})
    elif cmd=="power": result=w.set_power(v[0],switch(v[1]))
    elif cmd=="care": result=w.care(*v)
    elif cmd=="ability": result=w.activate_ability(*v)
    elif cmd=="harvest": result=w.harvest(*v)
    elif cmd=="transform": result=w.transform(v[0],int(v[1]),experimental=True)
    elif cmd=="tick":
        count=int(v[0]) if v else 1
        if not 1<=count<=100: raise ValueError("Tick count must be 1..100")
        for _ in range(count): w.tick()
        result=count
    elif cmd=="save": save(w,path);result="Saved"
    elif cmd=="load": w=load(path);result="Loaded"
    else: raise ValueError("Unknown command; type help")
    return w,result
def main():
    import json
    w=new_world()
    path=Path("abyssarium-save.json")
    print("ABYSSARIUM — offline prototype\n"+HELP)
    while True:
        try:
            line=input("> ")
            if line.strip()=="quit": break
            w,result=execute(w,line,path)
            if result is not None: print(json.dumps(result,ensure_ascii=False,indent=2))
        except (EOFError,KeyboardInterrupt): break
        except (ValueError,KeyError,IndexError,TypeError,OSError) as exc: print("Error:",exc)
if __name__=="__main__": main()
