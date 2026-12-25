"""Independent synthetic contract model. Not native Unity implementation."""
from dataclasses import dataclass
from enum import Enum

class Mode(str, Enum):
    OFF = "off"
    GLOBAL = "global"
    ROOM = "room"

@dataclass
class Actor:
    actor_id: str
    faction: str
    visit: int
    world: str | None
    room: str | None
    alive: bool = True
    linked: str | None = None

@dataclass
class Platform:
    platform_id: str
    world: str
    room: str
    mode: Mode = Mode.OFF

class Model:
    def __init__(self):
        self.actors = {}
        self.platforms = {}
        self.visit = 0
        self.processed = set()
        self.relocations = 0

    def add(self, platform_id, world, room):
        if platform_id in self.platforms:
            raise ValueError("duplicate platform")
        self.platforms[platform_id] = Platform(platform_id, world, room)

    def check(self, platform_id, option, checked):
        if option not in (Mode.GLOBAL, Mode.ROOM):
            raise ValueError("not a checkbox")
        p = self.platforms[platform_id]
        if checked:
            p.mode = Mode(option)
        elif p.mode == option:
            p.mode = Mode.OFF
        if p.mode != Mode.ROOM:
            for a in self.actors.values():
                if a.linked == platform_id:
                    a.linked = None
        return (p.mode == Mode.GLOBAL, p.mode == Mode.ROOM)

    def enter(self, actor_id, faction, world, room):
        a = self.actors.get(actor_id)
        if a and a.world is not None:
            raise ValueError("leave first")
        self.visit += 1
        a = Actor(actor_id, faction, self.visit, world, room)
        self.actors[actor_id] = a
        return a

    def move(self, actor_id, room):
        a = self.actors[actor_id]
        if a.world is None:
            raise ValueError("outside dungeon")
        if not a.alive:
            raise ValueError("dead actor cannot move")
        a.room = room

    def leave(self, actor_id):
        a = self.actors[actor_id]
        a.world = a.room = a.linked = None

    def death(self, actor_id, visit, event):
        a = self.actors[actor_id]
        key = (actor_id, visit, event)
        if a.visit != visit or key in self.processed or not a.alive:
            return "ignored", None
        self.processed.add(key)
        candidates = [p for p in self.platforms.values()
                      if a.world is not None and p.world == a.world]
        # Candidate-only priority, not a user-proven native rule.
        linked = next((p for p in candidates if p.platform_id == a.linked
                       and p.mode == Mode.ROOM), None)
        if not linked:
            a.linked = None
        room = sorted((p for p in candidates if p.mode == Mode.ROOM
                       and p.room == a.room), key=lambda p: p.platform_id)
        glob = sorted((p for p in candidates if p.mode == Mode.GLOBAL),
                      key=lambda p: p.platform_id)
        p = linked or next(iter(room), None) or next(iter(glob), None)
        if not p:
            a.alive = False
            return "native-fallback", None
        a.room = p.room
        a.alive = True
        if p.mode == Mode.ROOM:
            a.linked = p.platform_id
        self.relocations += 1
        return "respawn", p.platform_id
