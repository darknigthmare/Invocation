import csv,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def export():
    data=ROOT/"data"
    def read_csv(path):
        with (data/path).open(encoding="utf-8",newline="") as f:
            return list(csv.DictReader(f))
    def read_json(path):
        return json.loads((data/path).read_text(encoding="utf-8"))
    result={"version":1,"ingredients":read_csv("ingredients/index.csv"),"creatures":read_csv("creatures/index.csv"),"abilities":read_csv("abilities/catalog.csv"),"recipes":read_json("alchemy/recipes.json"),"profiles":read_json("ingredients/profiles.json"),"rigs":read_json("creatures/rig_profiles.json"),"packs":read_json("packs/manifest.json")}
    for key in ("ingredients","creatures","abilities","recipes","profiles","rigs","packs"):
        ids=[r["id"] for r in result[key]]
        if len(ids)!=len(set(ids)): raise ValueError("Duplicate "+key)
    for base,profile in (("ingredients","profiles"),("creatures","rigs")):
        if {r["id"] for r in result[base]}!={r["id"] for r in result[profile]}: raise ValueError("Profile coverage "+base)
    dest=ROOT/"unreal/Content/Data/catalog.json"
    dest.parent.mkdir(parents=True,exist_ok=True)
    dest.write_text(json.dumps(result,ensure_ascii=False,sort_keys=True,indent=2)+"\n",encoding="utf-8")
    print({k:len(v) for k,v in result.items() if isinstance(v,list)})
if __name__=="__main__": export()
