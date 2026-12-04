interface Work {
  title: string;
  creator: string;
  medium: string;
  description: string;
}

export interface Room {
  id: string;
  name: string;
  theme: string;
  connections: string[];
  works: Work[];
}

export interface Museum {
  entranceRoomId?: string;
  name: string;
  buildings: { name: string; floors: { name: string; rooms: Room[] }[] }[];
}

export function museumRooms(museum: Museum | undefined): Room[] {
  return museum?.buildings.flatMap(building => building.floors.flatMap(floor => floor.rooms)) ?? [];
}

export function resolveRoom(rooms: Room[], selectedId?: string, entranceId?: string): Room | undefined {
  return rooms.find(room => room.id === selectedId)
    ?? rooms.find(room => room.id === entranceId)
    ?? rooms.at(0);
}

export function connectedRooms(rooms: Room[], room: Room | undefined): Room[] {
  return (room?.connections ?? []).flatMap(id => {
    const target = rooms.find(candidate => candidate.id === id);
    return target ? [target] : [];
  });
}
