package org.openmuseum.catalog;

import java.util.List;

public record Building(String name, List<Floor> floors) {
    public Building {
        name = CatalogValidation.required(name, "Building name");
        floors = List.copyOf(floors);
    }
}
