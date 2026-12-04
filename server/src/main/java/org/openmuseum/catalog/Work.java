package org.openmuseum.catalog;

import java.util.Objects;

public record Work(String title, String creator, String medium, String description) {
    public Work {
        title = CatalogValidation.required(title, "Work title");
        creator = Objects.requireNonNull(creator, "Work creator");
        medium = Objects.requireNonNull(medium, "Work medium");
        description = Objects.requireNonNull(description, "Work description");
    }
}
