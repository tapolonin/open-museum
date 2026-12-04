package org.openmuseum.catalog;

import java.util.HashMap;
import java.util.List;

public record Museum(String name, String entranceRoomId, List<Building> buildings) {
    public Museum {
        name = CatalogValidation.required(name, "Museum name");
        buildings = List.copyOf(buildings);

        var rooms = new HashMap<String, Room>();
        for (Building building : buildings) {
            for (Floor floor : building.floors()) {
                for (Room room : floor.rooms()) {
                    if (rooms.putIfAbsent(room.id(), room) != null) {
                        throw new IllegalArgumentException("Duplicate room ID " + room.id() + " in " + name);
                    }
                }
            }
        }
        if (entranceRoomId != null && !rooms.containsKey(entranceRoomId)) {
            throw new IllegalArgumentException("Unknown entrance room " + entranceRoomId + " in " + name);
        }
        for (Room room : rooms.values()) {
            for (String target : room.connections()) {
                if (!rooms.containsKey(target)) {
                    throw new IllegalArgumentException("Unknown connection from " + room.id() + " to " + target);
                }
            }
        }
    }
}
