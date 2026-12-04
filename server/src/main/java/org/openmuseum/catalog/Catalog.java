package org.openmuseum.catalog;

import java.util.List;

public record Catalog(List<Museum> museums) {
    public Catalog {
        museums = List.copyOf(museums);
    }
}
