package org.openmuseum.catalog;

final class CatalogValidation {
    private CatalogValidation() {}

    static String required(String value, String field) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException(field + " must not be blank");
        }
        return value;
    }
}
