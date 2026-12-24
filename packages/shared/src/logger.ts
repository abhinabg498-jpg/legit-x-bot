// language: TypeScript, package: @legitx/shared
// Structured logger (winston). Never logs tokens, keys, or message content.
import winston from 'winston';

const { combine, timestamp, printf, colorize, errors } = winston.format;

const line = printf(({ level, message, timestamp: ts, service, ...meta }) => {
  const rest = Object.keys(meta).length ? ' ' + JSON.stringify(meta) : '';
  return `[${ts as string}] [${(service as string) ?? 'app'}] ${level}: ${String(message)}${rest}`;
});

export function createLogger(service: string) {
  return winston.createLogger({
    level: process.env.LOG_LEVEL ?? 'info',
    format: combine(errors({ stack: true }), timestamp(), line),
    defaultMeta: { service },
    transports: [
      new winston.transports.Console({
        format: combine(colorize(), timestamp(), line),
      }),
    ],
  });
}

export type Logger = ReturnType<typeof createLogger>;
