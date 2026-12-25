import unittest
from respawn_contract import Mode, Model

class Contract(unittest.TestCase):
    def setUp(self):
        self.m = Model()
        self.m.add("P", "D", "altar")

    def test_matrix(self):
        # 4 arbitrary factions x 3 modes x 4 sites = 48 independent cases.
        for faction in ("hero", "enemy", "neutral", "ally"):
            for mode in (Mode.OFF, Mode.GLOBAL, Mode.ROOM):
                for world, room, expected_modes in (
                    ("D", "altar", {Mode.GLOBAL, Mode.ROOM}),
                    ("D", "remote", {Mode.GLOBAL}),
                    ("other", "altar", set()),
                    (None, None, set()),
                ):
                    with self.subTest(faction=faction, mode=mode, world=world, room=room):
                        m = Model(); m.add("P", "D", "altar")
                        if mode != Mode.OFF:
                            m.check("P", mode, True)
                        a = m.enter("A", faction, world, room)
                        result = m.death("A", a.visit, 1)
                        should = mode in expected_modes
                        self.assertEqual(result, ("respawn", "P") if should else ("native-fallback", None))
                        self.assertEqual(a.alive, should)
                        self.assertEqual(a.room, "altar" if should else room)
                        self.assertIs(m.actors["A"], a)
                        self.assertEqual(a.faction, faction)
                        self.assertEqual(len(m.actors), 1)
                        self.assertEqual(m.relocations, int(should))

    def test_exclusive_checks_and_disable(self):
        self.assertEqual(self.m.check("P", Mode.GLOBAL, True), (True, False))
        self.assertEqual(self.m.check("P", Mode.ROOM, True), (False, True))
        self.assertEqual(self.m.check("P", Mode.GLOBAL, False), (False, True))
        self.assertEqual(self.m.check("P", Mode.ROOM, False), (False, False))

    def test_invalid_checkbox(self):
        with self.assertRaises(ValueError):
            self.m.check("P", Mode.OFF, True)

    def test_room_visit_alone_does_not_bind(self):
        self.m.check("P", Mode.ROOM, True)
        a = self.m.enter("A", "hero", "D", "altar")
        self.m.move("A", "remote")
        self.assertEqual(self.m.death("A", a.visit, 1), ("native-fallback", None))

    def test_room_binding_multiple_remote_deaths(self):
        self.m.check("P", Mode.ROOM, True)
        a = self.m.enter("A", "enemy", "D", "altar")
        self.assertEqual(self.m.death("A", a.visit, 1), ("respawn", "P"))
        for n in range(2, 12):
            self.m.move("A", f"room{n}")
            self.assertEqual(self.m.death("A", a.visit, n), ("respawn", "P"))
            self.assertEqual(a.linked, "P")
        self.assertEqual(self.m.relocations, 11)

    def test_leave_clears_binding_and_old_event(self):
        self.m.check("P", Mode.ROOM, True)
        a = self.m.enter("A", "enemy", "D", "altar")
        self.m.death("A", a.visit, 1)
        prior = a.visit
        self.m.leave("A")
        self.assertIsNone(a.linked)
        b = self.m.enter("A", "enemy", "D", "remote")
        self.assertEqual(self.m.death("A", prior, 2), ("ignored", None))
        self.assertTrue(b.alive)
        self.assertEqual(self.m.death("A", b.visit, 2), ("native-fallback", None))

    def test_outside_death_no_respawn(self):
        self.m.check("P", Mode.GLOBAL, True)
        a = self.m.enter("A", "hero", "D", "altar")
        self.m.leave("A")
        self.assertEqual(self.m.death("A", a.visit, 1), ("native-fallback", None))

    def test_duplicate_death_relocates_once(self):
        self.m.check("P", Mode.GLOBAL, True)
        a = self.m.enter("A", "neutral", "D", "remote")
        self.assertEqual(self.m.death("A", a.visit, 1), ("respawn", "P"))
        self.m.move("A", "remote")
        self.assertEqual(self.m.death("A", a.visit, 1), ("ignored", None))
        self.assertEqual(a.room, "remote")
        self.assertEqual(self.m.relocations, 1)
        self.assertEqual(self.m.death("A", a.visit, 2), ("respawn", "P"))
        self.assertEqual(self.m.relocations, 2)

    def test_global_does_not_bind(self):
        self.m.check("P", Mode.GLOBAL, True)
        a = self.m.enter("A", "hero", "D", "remote")
        self.m.death("A", a.visit, 1)
        self.assertIsNone(a.linked)
        self.m.check("P", Mode.ROOM, True)
        self.m.move("A", "remote")
        self.assertEqual(self.m.death("A", a.visit, 2), ("native-fallback", None))

    def test_disable_clears_existing_link(self):
        self.m.check("P", Mode.ROOM, True)
        a = self.m.enter("A", "hero", "D", "altar")
        self.m.death("A", a.visit, 1)
        self.m.check("P", Mode.ROOM, False)
        self.m.check("P", Mode.ROOM, True)
        self.m.move("A", "remote")
        self.assertEqual(self.m.death("A", a.visit, 2), ("native-fallback", None))

    def test_two_platforms_and_two_worlds(self):
        self.m.add("A", "D", "remote")
        self.m.add("X", "other", "remote")
        self.m.check("P", Mode.ROOM, True)
        self.m.check("A", Mode.GLOBAL, True)
        self.m.check("X", Mode.GLOBAL, True)
        a = self.m.enter("hero", "hero", "D", "altar")
        b = self.m.enter("enemy", "enemy", "other", "altar")
        self.assertEqual(self.m.death("hero", a.visit, 1), ("respawn", "P"))
        self.m.move("hero", "remote")
        self.assertEqual(self.m.death("hero", a.visit, 2), ("respawn", "P"))
        self.assertEqual(self.m.death("enemy", b.visit, 1), ("respawn", "X"))
        self.assertEqual(self.m.relocations, 3)

    def test_two_actors_same_faction_link_isolated(self):
        self.m.check("P", Mode.ROOM, True)
        a = self.m.enter("A", "enemy", "D", "altar")
        b = self.m.enter("B", "enemy", "D", "remote")
        self.m.death("A", a.visit, 1)
        self.assertEqual(self.m.death("B", b.visit, 1), ("native-fallback", None))
        self.assertIsNone(b.linked)
        self.assertEqual(a.linked, "P")

    def test_same_world_reentry_new_visit(self):
        self.m.check("P", Mode.ROOM, True)
        a = self.m.enter("A", "hero", "D", "altar")
        self.m.death("A", a.visit, 1)
        self.m.leave("A")
        b = self.m.enter("A", "hero", "D", "altar")
        self.assertNotEqual(a.visit, b.visit)
        self.assertEqual(self.m.death("A", b.visit, 1), ("respawn", "P"))

if __name__ == "__main__":
    unittest.main(verbosity=2)
