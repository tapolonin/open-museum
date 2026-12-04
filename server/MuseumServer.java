import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

public class MuseumServer {
    public static void main(String[] args) throws IOException {
        byte[] catalog = args.length == 0
            ? "{\"museums\":[]}".getBytes(StandardCharsets.UTF_8)
            : Files.readAllBytes(Path.of(args[0]));

        int port = Integer.parseInt(System.getenv().getOrDefault("MUSEUM_PORT", "8080"));
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", port), 0);
        server.createContext("/api/catalog", exchange -> {
            try (exchange) {
                if (!exchange.getRequestURI().getPath().equals("/api/catalog")) {
                    exchange.sendResponseHeaders(404, -1);
                    return;
                }
                if (!exchange.getRequestMethod().equals("GET")) {
                    exchange.getResponseHeaders().set("Allow", "GET");
                    exchange.sendResponseHeaders(405, -1);
                    return;
                }
                sendCatalog(exchange, catalog);
            }
        });
        var presence = new Presence();
        server.createContext("/api/presence", presence::handle);
        server.createContext("/api/admin/occupancy", presence::handle);
        server.start();
        System.out.println("Museum API listening on http://127.0.0.1:" + port + "/api/catalog");
    }

    private static void sendCatalog(HttpExchange exchange, byte[] catalog) throws IOException {
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        exchange.getResponseHeaders().set("X-Content-Type-Options", "nosniff");
        exchange.sendResponseHeaders(200, catalog.length);
        exchange.getResponseBody().write(catalog);
    }
}

final class Presence {
    private static final long EXPIRY_MS = 60_000;
    private static final int CAPACITY = 10_000;
    private final Map<UUID, Visit> visits = new HashMap<>();
    private final String adminKey = System.getenv("MUSEUM_ADMIN_KEY");

    private record Visit(String roomKey, long expiresAt) {}

    void handle(HttpExchange exchange) throws IOException {
        try (exchange) {
            exchange.getResponseHeaders().set("Cache-Control", "no-store");
            if (adminKey == null || adminKey.isBlank()) {
                exchange.sendResponseHeaders(503, -1);
                return;
            }
            switch (exchange.getRequestURI().getPath()) {
                case "/api/presence" -> update(exchange);
                case "/api/admin/occupancy" -> occupancy(exchange);
                default -> exchange.sendResponseHeaders(404, -1);
            }
        }
    }

    private void update(HttpExchange exchange) throws IOException {
        String method = exchange.getRequestMethod();
        if (!method.equals("PUT") && !method.equals("DELETE")) {
            exchange.getResponseHeaders().set("Allow", "PUT, DELETE");
            exchange.sendResponseHeaders(405, -1);
            return;
        }
        var headers = exchange.getRequestHeaders();
        String id = headers.getFirst("X-Museum-Visit");
        if (id == null || id.length() != 36) {
            exchange.sendResponseHeaders(400, -1);
            return;
        }
        try {
            var visitId = UUID.fromString(id);
            if (method.equals("DELETE")) {
                removeVisit(visitId);
                exchange.sendResponseHeaders(204, -1);
                return;
            }
            String room = headers.getFirst("X-Museum-Room");
            if (room == null || !room.matches("[0-9]{1,6}:[A-Za-z0-9_.!~*'()%\\-]{1,512}")) {
                exchange.sendResponseHeaders(400, -1);
                return;
            }
            exchange.sendResponseHeaders(recordVisit(visitId, room) ? 204 : 429, -1);
        } catch (IllegalArgumentException invalidId) {
            exchange.sendResponseHeaders(400, -1);
        }
    }

    private synchronized void removeVisit(UUID id) {
        visits.remove(id);
    }

    private void occupancy(HttpExchange exchange) throws IOException {
        if (!requireMethod(exchange, "GET")) return;
        String supplied = exchange.getRequestHeaders().getFirst("Authorization");
        if (supplied == null || !MessageDigest.isEqual(
                ("Bearer " + adminKey).getBytes(StandardCharsets.UTF_8),
                supplied.getBytes(StandardCharsets.UTF_8))) {
            exchange.sendResponseHeaders(401, -1);
            return;
        }
        byte[] response = counts().getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        exchange.sendResponseHeaders(200, response.length);
        exchange.getResponseBody().write(response);
    }

    private synchronized boolean recordVisit(UUID id, String room) {
        long now = System.currentTimeMillis();
        visits.values().removeIf(visit -> visit.expiresAt() <= now);
        if (!visits.containsKey(id) && visits.size() >= CAPACITY) return false;
        visits.put(id, new Visit(room, now + EXPIRY_MS));
        return true;
    }

    private synchronized String counts() {
        long now = System.currentTimeMillis();
        visits.values().removeIf(visit -> visit.expiresAt() <= now);
        var counts = new HashMap<String, Integer>();
        visits.values().forEach(visit -> counts.merge(visit.roomKey(), 1, Integer::sum));
        // Room keys contain only the restricted ASCII characters checked on input.
        return counts.entrySet().stream()
            .map(entry -> "\"" + entry.getKey() + "\":" + entry.getValue())
            .collect(Collectors.joining(",", "{", "}"));
    }

    private static boolean requireMethod(HttpExchange exchange, String method) throws IOException {
        if (method.equals(exchange.getRequestMethod())) return true;
        exchange.getResponseHeaders().set("Allow", method);
        exchange.sendResponseHeaders(405, -1);
        return false;
    }
}
