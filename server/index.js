import { createApp } from './app.js';
import { config } from './config.js';

const { http, dm } = createApp(config);
http.listen(config.port, () => console.log(`Kroniek op http://localhost:${config.port} (DM: ${dm.mode})`));
