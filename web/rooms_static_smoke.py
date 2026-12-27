"""Carry the same three ongoing activities across origins in the standalone edition."""

import tempfile
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

from crash_smoke import Static, browser, harness, origin
from rooms_smoke import scenario


def transfer(source, other, place, slot):
    def send(action, **args):
        return source.evaluate("([key,args])=>game.act(key,args)", [action, args])

    fixture = scenario(send, place)
    expected = source.evaluate(
        """f=>{
        game.record('auto',{...f,save:game.save})
        openTools()
        return game.state
    }""",
        fixture,
    )
    with source.expect_download() as save:
        source.locator('[data-act="backup-export"]').click()
    with other.expect_file_chooser() as picker:
        other.locator('[data-act="backup-import"]').click()
    picker.value.set_files(save.value.path())
    target = other.locator("#backup-target")
    assert target.input_value() == slot
    other.locator('[data-act="backup-confirm"]').click()
    other.wait_for_function("key=>!!read(key)", arg=slot)
    resumed = other.evaluate(
        """async key=>{
        await game.act('load',{},key)
        return game.state
    }""",
        slot,
    )
    assert resumed == expected, [k for k in expected if resumed.get(k) != expected[k]]
    meta = other.evaluate("read('auto')")
    for key in ["place", "walk", "gantryPose", "uid"]:
        if key in fixture:
            assert meta[key] == fixture[key], (key, fixture[key], meta.get(key))
    print(place, slot, "portable world and draft identical", flush=True)


def main():
    with tempfile.TemporaryDirectory() as temp, sync_playwright() as pw:
        root = Path(temp)
        harness(root / "www")
        address = ("127.0.0.1", 0)
        handler = partial(Static, directory=root / "www")
        with ThreadingHTTPServer(address, handler) as a, ThreadingHTTPServer(address, handler) as b:
            src, dst = origin(a), origin(b)
            try:
                source = browser(pw, root / "desk", src)
                other = browser(pw, root / "phone", dst)
                try:
                    for i, place in enumerate(("gantry", "basket", "gallery"), 1):
                        transfer(source, other, place, "slot" + str(i))
                finally:
                    other.context.close()
                    source.context.close()
            finally:
                a.shutdown()
                b.shutdown()


if __name__ == "__main__":
    main()
