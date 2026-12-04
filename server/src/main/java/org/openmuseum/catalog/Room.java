package org.openmuseum.catalog;

import java.util.List;
import java.util.Objects;

public record Room(String id, String name, String theme, List<String> connections, List<Work> works) {
    public Room {
        id = CatalogValidation.required(id, "Room ID");
        name = CatalogValidation.required(name, "Room name");
        theme = Objects.requireNonNull(theme, "Room theme");
        connections = List.copyOf(connections);
        works = List.copyOf(works);
    }
}
