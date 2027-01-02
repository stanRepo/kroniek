import { fileStorage } from './files.js';
import { postgresStorage } from './postgres.js';

/** Foutcode van save() als een andere server de wereld intussen heeft gewijzigd. */
export const CONFLICT = 'KRONIEK_CONFLICT';

/**
 * Opslag:
 *   ready() -> Promise, gooit als de opslag onbereikbaar is
 *   load(code) -> Promise<state|null>
 *   save(code, state) -> Promise
 *   flush() -> Promise als alles is weggeschreven
 *   close() -> Promise
 */
export const createStorage = (config) => (config.databaseUrl ? postgresStorage(config.databaseUrl) : fileStorage(config.dataDir));
