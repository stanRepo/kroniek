import { randomBytes } from 'node:crypto';

const env = process.env;
const num = (v, d) => (Number.isFinite(Number(v)) && v !== undefined && v !== '' ? Number(v) : d);

export const config = {
  port: num(env.PORT, 3000),
  dataDir: env.DATA_DIR || './data',
  databaseUrl: env.DATABASE_URL || '',
  secret: env.SESSION_SECRET || randomBytes(32).toString('hex'),
  inviteCode: env.INVITE_CODE || '',
  apiKey: env.ANTHROPIC_API_KEY || '',
  model: env.DM_MODEL || 'claude-sonnet-5-6',
  effort: env.DM_EFFORT ?? 'low',
  dailyTurns: num(env.DM_DAILY_TURNS, 200),
  maxTables: num(env.MAX_TABLES, 100),
};
