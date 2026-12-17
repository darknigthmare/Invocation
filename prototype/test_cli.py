import unittest,tempfile
from pathlib import Path
from cli import new_world,execute
class CliTests(unittest.TestCase):
    def test_loop(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"save.json"
            w=new_world()
            for cmd in ["buy MIN-001 1","build cell biped"]:
                w,_=execute(w,cmd,p)
            w,uid=execute(w,"summon INF-3 MIN-001 1 42",p)
            for cmd in [f"transfer {uid} cell",f"care {uid}","tick 10",f"harvest {uid}","save"]:
                w,_=execute(w,cmd,p)
            restored,_=execute(new_world(),"load",p)
            self.assertEqual(w.dump(),restored.dump())
    def test_invalid(self):
        w=new_world()
        before=w.dump()
        with self.assertRaises(ValueError): execute(w,"tick -1",None)
        self.assertEqual(before,w.dump())
