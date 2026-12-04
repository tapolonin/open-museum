import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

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
