import { createRequire } from 'node:module';
import path from 'node:path';

import pino from 'pino';
import 'source-map-support/register';
const require = createRequire(import.meta.url);
const prettyTarget = require.resolve('pino-pretty');

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function getCaller() {
  const orig = Error.prepareStackTrace;
  Error.prepareStackTrace = (_, stack) => stack;
  const err = new Error();
  // drop this function from the stack
  Error.captureStackTrace(err, getCaller);
  const stack = err.stack as unknown as NodeJS.CallSite[];
  Error.prepareStackTrace = orig;

  for (const frame of stack) {
    const file = frame.getFileName();
    if (!file) continue;
    if (file.startsWith('node:internal')) continue;
    if (file.includes('node_modules')) continue;
    if (file.endsWith('/log.ts') || file.endsWith('\\log.ts')) continue; // skip the logger itself

    const line = frame.getLineNumber();
    const col = frame.getColumnNumber();
    const base = path.basename(file);
    return `${base}:${line ?? 0}${col ? `:${col}` : ''}`;
  }
  return 'unknown';
}

export const log = pino({
  level: process.env.LOG_LEVEL ?? 'debug',
  base: null,
  timestamp: pino.stdTimeFunctions.isoTime,
  transport: {
    target: prettyTarget,
    options: {
      colorize: true,
      translateTime: 'SYS:yyyy-mm-dd HH:MM:ss.l o',
      ignore: 'pid,hostname',
      singleLine: false,
    },
  },
  hooks: {
    logMethod(args, method) {
      const caller = getCaller();

      if (!args.length) {
        args.push({ caller });
      } else if (isRecord(args[0])) {
        args[0] = { ...args[0], caller };
      } else {
        args.unshift({ caller });
      }

      return method.apply(this, args);
    },
  },
});
