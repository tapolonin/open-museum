import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { connectedRooms, museumRooms, resolveRoom } from '../src/catalog';
import type { Museum } from '../src/catalog';

const { museums }: { museums: Museum[] } = JSON.parse(readFileSync('../examples/catalog.json', 'utf8'));

test('every example room is reachable through two-way connections', () => {
  expect(museums.length).toBeGreaterThan(0);
  for (const museum of museums) {
    const rooms = museumRooms(museum);
    const byId = new Map(rooms.map(room => [room.id, room]));
    expect(byId.size, 'room IDs must be unique within a museum').toBe(rooms.length);
    for (const building of museum.buildings) {
      for (const floor of building.floors) {
        expect(floor.rooms.length, building.name + ' / ' + floor.name).toBeGreaterThanOrEqual(4);
      }
    }

    const entrance = resolveRoom(rooms, undefined, museum.entranceRoomId);
    expect(entrance?.id).toBe(museum.entranceRoomId);
    if (!entrance) throw new Error('Example museum has no entrance');

    for (const room of rooms) {
      for (const id of room.connections) {
        expect(byId.get(id)?.connections, room.id + ' connects to ' + id).toContain(room.id);
      }
    }

    const visited = new Set([entrance.id]);
    const queue = [entrance];
    for (const room of queue) {
      for (const target of connectedRooms(rooms, room)) {
        if (visited.has(target.id)) continue;
        visited.add(target.id);
        queue.push(target);
      }
    }
    expect(rooms.filter(room => !visited.has(room.id)).map(room => room.id)).toEqual([]);
  }
});

test('older catalogs can start in their first room and empty catalogs can render', () => {
  const rooms = museumRooms(museums[0]);
  expect(resolveRoom(rooms)).toBe(rooms[0]);
  expect(resolveRoom([], undefined, 'missing')).toBeUndefined();
});
