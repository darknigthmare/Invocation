"""Provisional integer prices in fictional credits."""
PRICES = {"MIN-001":8,"MIN-002":12,"LIQ-001":10,"LIQ-002":8,"LIQ-003":16,"ANA-001":10,"POU-004":6,"ORG-002":8}

import csv
from pathlib import Path
SUPPLIERS={"mineralist":("MIN","POU","REL"),"herbalist":("VEG","FON","LIQ"),"biologist":("ORG","ANA","SER"),"occultist":("DIM","ENE","PAR","INF","COS"),"technician":("BIO","SYN")}
BASE={"MIN":8,"POU":6,"REL":18,"VEG":5,"FON":7,"LIQ":10,"ORG":12,"ANA":14,"SER":18,"DIM":24,"ENE":20,"PAR":16,"INF":22,"COS":30,"BIO":20,"SYN":16}
BUILD_COST={"biped":60,"quadruped":70,"floating":80,"arachnid":75,"serpentine":80,"flying":100,"amorphous":110,"articulated_object":120}
def market_catalog():
    path=Path(__file__).resolve().parents[1]/"data/ingredients/index.csv"
    with path.open(encoding="utf-8",newline="") as f:
        rows=list(csv.DictReader(f))
    result={}
    for row in rows:
        key=row["id"]
        prefix,n=key.split("-")
        tier=min(4,(int(n)-1)//6+1)
        result[key]={"price":PRICES.get(key,BASE[prefix]*tier),"tier":tier,"stock":max(2,12-2*tier),"supplier":next(s for s,c in SUPPLIERS.items() if prefix in c)}
    return result
