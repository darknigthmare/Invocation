"""Feed the actual signed simulation's transitions to the local observation book."""
import json
from pathlib import Path
import secrets
import subprocess
import tempfile
import unittest

import server


ROOT = Path(__file__).resolve().parents[1]


def campaigns():
    key = secrets.token_bytes(32)
    payload = []

    def begin(index):
        nonlocal save
        save = None
        payload.append({"index": index, "actions": []})

    def act(action, **args):
        nonlocal save
        reply = server.apply_action(key, {"action": action, "args": args, "save": save})
        save = reply["save"]
        state = reply["state"]
        values = {k: state[k] for k in ("cycles", "breaches", "relief", "wing", "claimed", "dream") if k in state}
        payload[-1]["actions"].append([action, args, values])
        return state

    save = None
    for i in range(8):
        for delay in (0, 1, 2, 3):
            begin(i)
            count = 2 + i//4
            state = act("new", scenario="relief", count=count, outage=bool(i & 2), scarce=bool(i & 1))
            for _ in range(delay):
                act("tick", count=1)
            act("wing_orders", priority="outage", support=True)
            act("wing_patrol", enabled=True)
            for _ in range(count-1):
                state = act("tick", count=1)
            for room, details in state["breaches"].items():
                if details["phase"] == "open":
                    act("isolate_breach", habitat=room)
                for mark in details["target"]:
                    act("press_symbol", habitat=room, symbol=mark)
            act("claim", id="warden")

    for path in ([0, 2, 1, 0], [2, 1, 0, 2, 1], [2, 0, 2, 1]):
        begin("prism")
        act("new")
        act("dream_weave", index=0, kind="moon", seed="42")
        act("dream_weave", index=2, kind="sun", seed="43")
        for orientation in path:
            act("dream_turn", prism=orientation)
            state = act("tick", count=1)
            for index in (0, 2):
                nest = state["dream"]["nests"][index]
                if nest and nest["step"] == 3:
                    act("dream_hatch", index=index)
    return payload


class LocalBook(unittest.TestCase):
    def test_signed_transitions_and_offline_consolidation(self):
        src = """
          import {readFileSync} from 'node:fs'
          import {startRun, observe, encode} from './src/observations.js'
          const rows=JSON.parse(readFileSync(0,'utf8')).map(({index,actions})=>{
            const run=startRun(index)
            let previous
            for(const [key,args,state] of actions){
              observe(run,previous,key,args,state)
              previous=state
            }
            if(run.type==='shift')run.firstPlay=false
            return {...run,origin:'check'}
          })
          console.log(encode(rows))
        """
        raw = subprocess.check_output(["node", "--input-type=module", "-e", src], cwd=ROOT / "web",
                                      input=json.dumps(campaigns()).encode())
        entries = json.loads(raw)["entries"]
        self.assertEqual(len(entries), 35)
        for i in range(8):
            rows = entries[4*i:4*i+4]
            self.assertEqual([r["first"] for r in rows], [0, 1, 2, 3])
            self.assertEqual([r["broken"] for r in rows], [0, 0, int(i >= 4), 2 + i//4])
            self.assertEqual([r["done"] for r in rows], [True, True, True, False])
        self.assertEqual([r["hatches"] for r in entries[-3:]], [[0, 2], [2, 0], [0]])
        with tempfile.TemporaryDirectory() as tmp:
            file = Path(tmp) / "essais.json"
            file.write_bytes(raw)
            command = ["node", str(ROOT / "tools/carnets.mjs"), str(file)]
            result = json.loads(subprocess.check_output(command))
            self.assertNotIn(str(file), str(result))
            self.assertEqual(result["play"]["entries"], 0)
            self.assertEqual(result["check"]["entries"], 35)
            self.assertEqual(result["check"]["prism"]["complete"], 2)
            self.assertNotEqual(subprocess.run(command+[str(file)], capture_output=True).returncode, 0)


if __name__ == "__main__":
    unittest.main()
