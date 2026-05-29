import { createLogger, format, transports } from 'winston'

export const logger = createLogger({
  level: process.env.LOG_LEVEL ?? 'info',
  format: format.combine(
    format.timestamp({ format: 'HH:mm:ss' }),
    format.errors({ stack: true }),
    format.colorize(),
    format.printf(({ timestamp, level, message, stack, ...meta }) => {
      const rest = Object.keys(meta).length ? ' ' + JSON.stringify(meta) : ''
      return `${timestamp} ${level}: ${stack ?? message}${rest}`
    }),
  ),
  transports: [new transports.Console()],
})
