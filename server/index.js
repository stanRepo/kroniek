import { createApp } from './app.js';
import { config } from './config.js';

const { http, dm, storage, close } = createApp(config);
// Liever niet starten dan spelen in een wereld die nergens bewaard wordt.
await storage.ready();
http.listen(config.port, () => console.log(`Kroniek op http://localhost:${config.port} (DM: ${dm.mode}, opslag: ${storage.kind})`));

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.once(signal, () => close().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); }));
}
