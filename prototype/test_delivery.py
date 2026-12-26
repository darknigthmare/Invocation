"""Transactions, timing and persistence at the Comptoir des Brumes."""
import unittest

from economy import market_catalog
from estate import LOG_LIMIT, market_offers, order_status
from world import World


class DeliveryTests(unittest.TestCase):
    def setUp(self):
        self.world = World(credits=500)
        self.world.unlock_market()

    def advance(self, hours):
        for _ in range(hours):
            self.world.tick()

    def reload(self):
        snapshot = self.world.dump()
        self.world = World.load(snapshot)
        self.assertEqual(self.world.dump(), snapshot)

    def rejected(self, operation, *args):
        snapshot = self.world.dump()
        with self.assertRaises(ValueError):
            operation(*args)
        self.assertEqual(self.world.dump(), snapshot)

    def test_all_offers_preserve_immediate_prices_and_avoid_resale_profit(self):
        direct, offers = market_catalog(), market_offers()
        self.assertEqual(offers.keys(), direct.keys())
        self.assertEqual({row["delay"] for row in offers.values()}, {4, 6, 8, 10})
        for ingredient, row in offers.items():
            with self.subTest(ingredient=ingredient):
                for key, value in direct[ingredient].items():
                    self.assertEqual(row[key], value)
                price, unit = row["price"], row["orderPrice"]
                self.assertLess(price // 2, unit)
                self.assertLess(unit, price)
                self.assertTrue(3 * price <= 4 * unit < 3 * price + 4)
                self.assertEqual(row["delay"], 2 + 2 * row["tier"])

    def test_invalid_requests_never_touch_stock_credits_or_register(self):
        for ingredient in (None, [], {}, True, "fake", "MIN-000"):
            self.rejected(self.world.order, ingredient, 1)
        for quantity in (None, [], True, 1.0, "2", 0, -1, 11):
            self.rejected(self.world.order, "MIN-001", quantity)
        self.rejected(self.world.order, "MIN-019", 5)
        self.world.credits = 5
        self.rejected(self.world.order, "MIN-001", 1)
        self.world.credits = 6
        valid = self.world.order("MIN-001", 1)
        self.assertEqual(self.world.credits, 0)
        for operation in (self.world.cancel_order, self.world.open_order, self.world.store_order):
            for key in (False, None, [], {}, "", valid + "x"):
                self.rejected(operation, key)
        self.rejected(self.world.open_order, valid)
        self.rejected(self.world.store_order, valid)

    def test_reservation_shares_stock_with_direct_purchase_and_refunds_once(self):
        self.world.inventory["MIN-001"] = 2
        first = self.world.order("MIN-001", 9)
        self.assertEqual(self.world.market_stock["MIN-001"], 1)
        self.assertEqual(self.world.inventory["MIN-001"], 2)
        self.rejected(self.world.order, "MIN-001", 1)
        self.rejected(self.world.trade, "MIN-001", 2)
        self.assertEqual(self.world.trade("MIN-001", 1), 8)
        self.world.unlock_market()
        self.assertEqual(self.world.market_stock["MIN-001"], 0)
        self.assertEqual(self.world.trade("MIN-001", 2, False), 8)
        self.advance(3)
        self.reload()
        self.assertEqual(self.world.cancel_order(first), 54)
        self.assertEqual(self.world.credits, 500)
        self.assertEqual(self.world.market_stock["MIN-001"], 11)
        self.assertEqual(self.world.inventory["MIN-001"], 1)
        replacement = self.world.order("MIN-001", 10)
        self.assertNotEqual(first, replacement)
        self.rejected(self.world.cancel_order, first)
        self.advance(1)
        self.assertEqual([e["type"] for e in self.world.incidents], ["order", "cancel_order", "order"])
        self.assertEqual(self.world.deliveries, 0)

    def test_arrival_open_and_store_have_distinct_effects(self):
        order_id = self.world.order("MIN-001", 2)
        self.assertEqual(self.world.credits, 488)
        self.advance(3)
        self.rejected(self.world.open_order, order_id)
        self.reload()
        self.advance(1)
        self.rejected(self.world.cancel_order, order_id)
        self.rejected(self.world.store_order, order_id)
        self.advance(80)
        self.assertEqual(self.world.inventory, {})
        self.world.open_order(order_id)
        self.reload()
        self.rejected(self.world.cancel_order, order_id)
        self.rejected(self.world.open_order, order_id)
        self.rejected(self.world.claim, "delivery")
        self.assertEqual(self.world.inventory, {})
        self.assertEqual(self.world.store_order(order_id), {"ingredient": "MIN-001", "quantity": 2})
        self.assertEqual(self.world.inventory, {"MIN-001": 2})
        self.assertEqual(self.world.market_stock["MIN-001"], 8)
        self.assertEqual(self.world.credits, 488)
        self.assertEqual(self.world.orders, [])
        self.assertEqual(self.world.deliveries, 1)
        self.reload()
        for operation in (self.world.cancel_order, self.world.open_order, self.world.store_order):
            self.rejected(operation, order_id)
        self.assertEqual([(e["type"], e["cycle"]) for e in self.world.incidents],
                         [("order", 0), ("arrival", 4), ("open_order", 84), ("store_order", 84)])
        self.assertTrue(all(e["order"] == order_id for e in self.world.incidents))

    def test_open_chests_occupy_slots_until_stored_in_any_order(self):
        keys = ["MIN-001", "POU-004", "MIN-002"]
        lots = [self.world.order(key, 1) for key in keys]
        self.assertEqual(len(set(lots)), 3)
        self.rejected(self.world.order, "LIQ-002", 1)
        self.advance(4)
        self.assertEqual([e["order"] for e in self.world.incidents if e["type"] == "arrival"], lots)
        self.rejected(self.world.order, "LIQ-002", 1)
        for order_id in lots:
            self.world.open_order(order_id)
        self.reload()
        self.assertTrue(all(order["opened"] for order in self.world.orders))
        self.rejected(self.world.order, "LIQ-002", 1)
        self.world.store_order(lots[1])
        self.rejected(self.world.order, keys[0], 1)
        other = self.world.order(keys[1], 2)
        self.world.store_order(lots[2])
        self.world.store_order(lots[0])
        self.assertEqual(self.world.inventory, dict.fromkeys(keys, 1))
        self.assertEqual(self.world.deliveries, 3)
        self.assertEqual([order["id"] for order in self.world.orders], [other])

    def test_mixed_deadlines_and_disabled_packs_survive_expedition(self):
        self.world.set_pack("DLC01", True)
        slow = self.world.order("MIN-019", 1)
        middle = self.world.order("MIN-007", 1)
        fast = self.world.order("MIN-001", 1)
        self.world.set_pack("DLC01", False)
        self.world.depart("frost")
        self.advance(6)
        self.world.return_home()
        self.world.open_order(fast)
        self.reload()
        statuses = [order_status(order, self.world.cycles) for order in self.world.orders]
        self.assertEqual([s["remaining"] for s in statuses], [4, 0, 0])
        self.assertEqual([s["ready"] for s in statuses], [False, True, True])
        self.assertEqual([s["opened"] for s in statuses], [False, False, True])
        self.assertEqual(self.world.cancel_order(slow), 24)
        self.world.open_order(middle)
        self.world.store_order(middle)
        self.world.store_order(fast)
        self.assertEqual(self.world.inventory, {"MIN-007": 1, "MIN-001": 1})
        self.assertEqual(self.world.credits, 500 - 12 - 6)

    def test_one_time_reward_does_not_depend_on_rolling_register(self):
        first = self.world.order("MIN-001", 1)
        self.advance(4)
        self.world.open_order(first)
        self.world.store_order(first)
        for _ in range(LOG_LIMIT // 2 + 1):
            self.world.cancel_order(self.world.order("POU-004", 1))
        self.assertEqual(len(self.world.incidents), LOG_LIMIT)
        self.assertNotIn(first, [e["order"] for e in self.world.incidents])
        self.reload()
        self.assertEqual(self.world.claim("delivery"), 30)
        second = self.world.order("MIN-001", 1)
        self.advance(4)
        self.world.open_order(second)
        self.world.store_order(second)
        self.reload()
        self.rejected(self.world.claim, "delivery")
        self.assertEqual(self.world.deliveries, 2)
        self.assertEqual(self.world.credits, 500 - 2 * 6 + 30)
