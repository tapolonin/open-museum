package org.openmuseum.catalog;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.json.JsonMapper;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

public final class CatalogJson {
    private final JsonMapper mapper = JsonMapper.builder()
        .disable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
        .enable(DeserializationFeature.FAIL_ON_TRAILING_TOKENS)
        .serializationInclusion(JsonInclude.Include.NON_NULL)
        .build();

    public Catalog read(Path path) throws IOException {
        try (var input = Files.newInputStream(path)) {
            Catalog catalog = mapper.readValue(input, Catalog.class);
            if (catalog == null) {
                throw new IOException("Catalog must be a JSON object");
            }
            return catalog;
        } catch (IOException error) {
            throw new IOException("Cannot load catalog " + path + ": " + error.getMessage(), error);
        }
    }

    public byte[] write(Catalog catalog) throws IOException {
        return mapper.writeValueAsBytes(catalog);
    }
}
