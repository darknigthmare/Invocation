"""Weigh whole units, resume a draft, cancel, then summon with a single debit."""
from smoke import controls, run


def weighing(page):
    button, click, capture, errors = controls(page)

    def saved():
        return page.evaluate("JSON.parse(localStorage.getItem('abyssarium.1.auto'))")

    def fit():
        assert page.locator('.weighbar').evaluate(
            "e => e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().left >= 0")

    def press_pan(x, y, reverse=False):
        view = page.viewport_size
        page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))")
        if reverse:
            page.keyboard.down('Shift')
        page.mouse.click(view["width"] / 2 + x * view["height"], y * view["height"])
        if reverse:
            page.keyboard.up('Shift')

    click('new')
    button('go:ritual').wait_for()
    page.keyboard.press('KeyV')
    button('more:target').wait_for()
    assert button('measure').is_disabled()
    press_pan(-.29, .535)
    assert saved()['weighing']['target'] == 2, saved()['weighing']
    click('more:target')
    press_pan(.29, .46)
    assert saved()['weighing']['count'] == 1, saved()['weighing']
    press_pan(.29, .48, reverse=True)
    assert saved()['weighing']['count'] == 0
    click('more:count')
    assert saved()['mix'] == {'MIN-001': 1}
    capture('balance')
    page.keyboard.press('Escape')
    assert 'Reprendre' in button('weigh').inner_text()
    page.reload()
    click('load:auto')
    click('go:ritual')
    click('weigh')
    assert saved()['weighing'] == {'ingredient': 'MIN-001', 'target': 3, 'count': 1}
    click('more:count')
    click('more:count')
    assert button('measure').is_enabled()
    capture('equilibre')
    original = page.viewport_size
    page.set_viewport_size({"width": 320, "height": 700})
    fit()
    capture('mobile-balance')
    click('more:count')
    assert 'Retirez' in page.locator('.scale-status').inner_text()
    click('less:count')
    click('measure')
    assert saved()['mix'] == {'MIN-001': 3} and saved()['weighing'] is None
    page.set_viewport_size(original)
    click('weigh')
    click('more:count')
    click('discard')
    assert saved()['weighing'] is None and saved()['mix'] == {'MIN-001': 3}
    for glyph in ('origin', 'form', 'stability'):
        click('glyph:' + glyph)
    click('invoke')
    page.locator('#veil').wait_for(state="hidden")
    page.keyboard.press('Tab')
    assert '× 2' in button('trade:MIN-001').inner_text()
    click('trade:MIN-001')
    click('weigh:MIN-001')
    click('more:target')
    assert button('more:target').is_disabled()
    click('discard')
    assert not errors, errors
    print("Both physical pans, shift click, interruption, cancellation and single debit OK")


if __name__ == '__main__':
    def check(page):
        page.add_init_script("""localStorage.setItem('abyssarium.1.settings',
            JSON.stringify({quality:'0.55',motion:false,cinema:false}))""")
        page.reload()
        weighing(page)

    run(check)
