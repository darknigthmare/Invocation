"""Receive an order after a restart. Exercise the 3D chest without the panel."""
from smoke import controls, run


def delivery(page):
    button, click, capture, errors = controls(page)

    def saved():
        return page.evaluate("JSON.parse(localStorage.getItem('abyssarium.1.auto'))")

    def fit():
        panel = page.locator('#panel .body')
        assert panel.evaluate("el => el.scrollWidth <= el.clientWidth + 1")

    def credits(value):
        page.wait_for_function(
            "n => JSON.parse(localStorage.getItem('abyssarium.1.auto')).credits === n", arg=value)

    page.wait_for_selector('#menu')
    click('open:estate')
    capture('plan')
    click('travel:depot')
    page.locator('.depot-nav').wait_for()
    assert saved()['place'] == 'depot'
    capture('comptoir')
    click('use')
    click('count:1')
    fit()
    assert '12 crédits' in button('order').inner_text()
    capture('commande')
    click('order')
    credits(488)
    order = saved()['orderId']
    button('shipment:' + order).wait_for()
    click('desk:new')
    assert button('order').is_disabled()
    page.locator('[data-field="ingredient"]').select_option("LIQ-002")
    click('order')
    credits(482)
    other = saved()['orderId']
    assert other != order
    click('cancel-order:' + other)
    credits(488)
    assert page.locator('.parcel-row').count() == 1
    capture('trajet')
    print("Two deliveries, merchant stock, duplicate check and refund OK")
    page.reload()
    click('load:auto')
    click('desk:track')
    fit()
    page.locator('#panel [data-act^="tick:"]:visible').click()
    button('open-order:' + order).wait_for()
    assert '× 5' in page.locator('.waybill').inner_text()
    capture('livraison')
    click('close')
    page.keyboard.press('Digit9')
    page.locator('.depot-nav').wait_for()
    page.wait_for_function("() => document.querySelector('.prompt')?.textContent.includes('Ouvrir')")
    capture('coffre')
    # Aim at the centre of the physical chest from the entrance.
    view = page.viewport_size
    page.mouse.click(view["width"] * .5, view["height"] * .61)
    page.wait_for_function("() => document.querySelector('.prompt')?.textContent.includes('Ranger')")
    capture('ouverture')
    click('desk:track')
    button('store-order:' + order).wait_for()
    capture('deballage')
    page.reload()
    click('load:auto')
    page.set_viewport_size({"width": 360, "height": 780})
    click('desk:track')
    fit()
    capture('mobile-colis')
    click('store-order:' + order)
    page.locator('.empty-desk').wait_for()
    click('inventory')
    row = button('trade:MIN-001')
    assert '× 7' in row.inner_text()
    click('trade:MIN-001')
    click('quote:MIN-001')
    fit()
    capture('mobile-commande')
    click('close')
    page.keyboard.press('KeyC')
    click('claim:delivery')
    credits(518)
    page.locator('[data-act="claim:delivery"]:disabled').wait_for()
    click('close')
    page.set_viewport_size(view)
    click('sanctuary')
    assert saved()['place'] == 'hall'
    assert not errors, errors
    print("In-transit reload, direct chest opening, mobile storage, market and first claim OK")


if __name__ == "__main__":
    def check(page):
        page.evaluate("""localStorage.setItem('abyssarium.1.settings',
            JSON.stringify({quality:'0.55',motion:false,cinema:false}))""")
        page.reload()
        delivery(page)

    run(check)
