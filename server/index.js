import { createApp } from './app.js';
import { config } from './config.js';

const { http, dm, close } = createApp(config);
http.listen(config.port, () => console.log(`Kroniek op http://localhost:${config.port} (DM: ${dm.mode})`));

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.once(signal, () => close().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); }));
}
