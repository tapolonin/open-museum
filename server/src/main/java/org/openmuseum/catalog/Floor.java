package org.openmuseum.catalog;

import java.util.List;

public record Floor(String name, List<Room> rooms) {
    public Floor {
        name = CatalogValidation.required(name, "Floor name");
        rooms = List.copyOf(rooms);
    }
}
