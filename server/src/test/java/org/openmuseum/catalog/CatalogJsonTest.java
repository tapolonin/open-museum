package org.openmuseum.catalog;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class CatalogJsonTest {
    private static final String CATALOG = """
        {"museums":[{"name":"Museum","entranceRoomId":"lobby","buildings":[
          {"name":"Pavilion","floors":[{"name":"Ground","rooms":[
            {"id":"lobby","name":"Lobby","theme":"Welcome","connections":["gallery"],"works":[]},
            {"id":"gallery","name":"Gallery","theme":"Art","connections":[],"works":[
              {"title":"Study","creator":"Example Artist","medium":"Paper","description":"An example work."}
            ]}
          ]}]}
        ]}]}
        """;

    @TempDir Path directory;

    @Test
    void parsesAndSerializesTheTypedHierarchy() throws IOException {
        var json = new CatalogJson();
        var catalog = json.read(write(CATALOG));
        var museum = catalog.museums().getFirst();
        assertEquals("lobby", museum.entranceRoomId());
        var rooms = museum.buildings().getFirst().floors().getFirst().rooms();
        assertEquals("gallery", rooms.getFirst().connections().getFirst());
        assertEquals("Study", rooms.getLast().works().getFirst().title());
        var roundTrip = Files.write(directory.resolve("round-trip.json"), json.write(catalog));
        assertEquals(catalog, json.read(roundTrip));
    }

    @Test
    void rejectsRoomLinksToMissingRooms() throws IOException {
        assertRejected(CATALOG.replace("[\"gallery\"]", "[\"missing\"]"), "Unknown connection from lobby to missing");
    }

    @Test
    void rejectsDuplicateRoomIds() throws IOException {
        assertRejected(CATALOG.replace("\"id\":\"gallery\"", "\"id\":\"lobby\""), "Duplicate room ID lobby");
    }

    @Test
    void rejectsAnUnknownEntrance() throws IOException {
        assertRejected(CATALOG.replace("\"entranceRoomId\":\"lobby\"", "\"entranceRoomId\":\"missing\""),
            "Unknown entrance room missing");
    }

    private void assertRejected(String input, String reason) throws IOException {
        Path path = write(input);
        var error = assertThrows(IOException.class, () -> new CatalogJson().read(path));
        assertTrue(error.getMessage().contains(reason), error::getMessage);
    }

    private Path write(String input) throws IOException {
        return Files.writeString(directory.resolve("catalog.json"), input);
    }
}
