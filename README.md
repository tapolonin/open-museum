# Open Museum

Open Museum is a browser-based museum explorer. Browse buildings and floors, enter rooms, read about works, and follow connections between rooms. Angular renders the visit, and a Java HTTP API serves the catalog.

## Run locally

Use a Java 21 JDK, Maven, and Node.js 24. From the repository root, start the API with the optional fictional example:

```sh
mvn -f server/pom.xml compile exec:java -Dexec.args=examples/catalog.json
```

In a second terminal:

```sh
cd web
npm ci
npm start
```

Open http://localhost:4200. To check the production build, run `npm run build` from `web`.

## Bring your own catalog

Set `-Dexec.args` to your JSON catalog path. Launch with no argument to serve an empty museum list. Java loads the hierarchy into typed records at startup and rejects duplicate room IDs, unknown entrances, and links to missing rooms. The API exposes the selected catalog at `GET /api/catalog`.

A catalog has a `museums` array. Each museum has a name and a list of buildings. Each building has a name and a list of floors. Each floor has a name and a list of rooms. Rooms have a name, theme, ID, connections, and works. Use unique room IDs within a museum. List target room IDs in `connections` and add a reverse connection when visitors should be able to travel in both directions. Each work has a title, creator, medium, and description. Use empty arrays for rooms with no works or connections.

The fictional example has three buildings, seven floors, and 28 rooms. Set a museum's optional `entranceRoomId` to choose where visits start. Catalogs without that field start in the first room. The app builds and runs independently of that file.

## Museum map

The map shows every room in the selected museum and the connections between them. The current room and its direct destinations are highlighted. Select any room on the map to open it.

## Tests

Run the browser tests from `web` with `npx playwright install chromium` and `npm run test:e2e`. Playwright starts the test servers, so ports 8217 and 4217 need to be free. Run the Java tests from the repository root with `mvn -f server/pom.xml test`. GitHub Actions runs the Java tests, Angular build, and browser suite.

## Live occupancy

Start the Java API with the optional `MUSEUM_ADMIN_KEY` environment variable set to a private value. For example, in Bash, stop the existing Java process and run:

```bash
read -rsp 'Admin key: ' museum_admin_key; echo
MUSEUM_ADMIN_KEY="$museum_admin_key" mvn -f server/pom.xml compile exec:java -Dexec.args=examples/catalog.json
unset museum_admin_key
```

Open **Admin view** in the web app and enter that value to see the current museum's visitor total and counts on the map. The admin key stays in browser memory until you lock or leave the view. Keep it out of source control.

Each visitor tab has a temporary random visit ID. The browser reports the current room when it changes and every 15 seconds. The API aggregates the most recent report from each tab and drops it after 60 seconds. Counts are approximate, can take up to 60 seconds to reflect departures, and reset when the Java process restarts. The occupancy API is off by default. This is a local demo with a shared admin key and in-memory counts.
