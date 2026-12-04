package org.openmuseum;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.file.Path;
import java.util.List;
import org.openmuseum.catalog.Catalog;
import org.openmuseum.catalog.CatalogJson;

public class MuseumServer {
    public static void main(String[] args) throws IOException {
        var json = new CatalogJson();
        Catalog catalog = args.length == 0 ? new Catalog(List.of()) : json.read(Path.of(args[0]));
        byte[] response = json.write(catalog);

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
                sendCatalog(exchange, response);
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
