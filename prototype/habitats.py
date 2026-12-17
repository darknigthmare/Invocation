"""Game-only environmental indices, not real animal care parameters."""
SPECS={
 "biped":("infernal_chamber",70,35,50,60,80),
 "quadruped":("beast_enclosure",50,50,50,40,80),
 "floating":("spectral_vault",35,30,30,85,90),
 "arachnid":("web_terrarium",55,70,50,45,85),
 "serpentine":("thermal_terrarium",75,65,50,45,85),
 "flying":("flight_atrium",45,45,35,50,85),
 "amorphous":("symbiosis_tank",50,85,75,60,90),
 "articulated_object":("machine_bay",40,20,50,85,80),
}
KEYS=("temperature","humidity","pressure","energy","containment")
def defaults(rig):
    return dict(zip(KEYS,SPECS[rig][1:]))
def suitable(rig,conditions):
    target=defaults(rig)
    return all(abs(conditions[k]-target[k])<=20 for k in KEYS[:-1]) and conditions["containment"]>=target["containment"]-10
def validate(conditions):
    if set(conditions)!=set(KEYS) or any(type(v) is not int or not 0<=v<=100 for v in conditions.values()):
        raise ValueError("Invalid environmental indices")
