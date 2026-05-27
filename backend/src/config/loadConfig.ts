import { z } from 'zod'

const envSchema = z.object({
  CHROME_DEBUG_URL: z.string().url().default('http://127.0.0.1:9222'),
  CHROME_DEVTOOLS_MCP_SERVER: z.string().min(1).default('chrome-devtools'),
  DATA_DIR: z.string().min(1).default('.data'),
  ENCRYPTION_KEY: z.string().min(16),
  SOURCES: z.string().default('github,twitter,bytetech'),
  PORT: z.coerce.number().int().positive().default(8787),
  LOG_LEVEL: z.string().default('info')
})

export type AppConfig = {
  chromeDebugUrl: string
  dataDir: string
  encryptionKey: string
  sources: string[]
  port: number
  logLevel: string
  chromeDevtoolsMcpServer: string
}

export const loadConfig = (env: NodeJS.ProcessEnv = process.env): AppConfig => {
  const parsed = envSchema.parse(env)
  return {
    chromeDebugUrl: parsed.CHROME_DEBUG_URL,
    dataDir: parsed.DATA_DIR,
    encryptionKey: parsed.ENCRYPTION_KEY,
    sources: parsed.SOURCES.split(',').map((item) => item.trim()),
    port: parsed.PORT,
    logLevel: parsed.LOG_LEVEL,
    chromeDevtoolsMcpServer: parsed.CHROME_DEVTOOLS_MCP_SERVER
  }
}
