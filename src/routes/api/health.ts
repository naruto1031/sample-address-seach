import { Hono } from 'hono';
import { getRecordCount, isDatabaseConnected } from '../../db/database.js';
import type { HealthResponse } from '../../models/types.js';

const health = new Hono();

health.get('/', (c) => {
  let connected = false;
  let recordCount = 0;

  try {
    connected = isDatabaseConnected();
    if (connected) {
      recordCount = getRecordCount();
    }
  } catch {
    connected = false;
  }

  const response: HealthResponse = {
    status: connected ? 'ok' : 'degraded',
    database: {
      connected,
      recordCount,
    },
  };

  return c.json(response);
});

export default health;
