import { randomUUID } from 'node:crypto';
import { defineConfig, devices } from '@playwright/test';

process.env.MUSEUM_ADMIN_KEY ??= randomUUID();

export default defineConfig({
  testDir: './e2e',
  use: { baseURL: 'http://localhost:4217' },
  projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }],
  webServer: [
    {
      command: 'mvn -q -f server/pom.xml compile exec:java -Dexec.args=examples/catalog.json',
      cwd: '..',
      timeout: 120_000,
      env: { MUSEUM_PORT: '8217' },
      url: 'http://127.0.0.1:8217/api/catalog'
    },
    {
      command: 'npm start -- --port 4217 --proxy-config e2e/proxy.json',
      url: 'http://localhost:4217'
    }
  ]
});
