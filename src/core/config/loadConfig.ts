import { z } from 'zod'

const appConfigSchema = z.object({
  nodeEnv: z.enum(['development', 'test', 'production']).default('development'),
  port: z.coerce.number().int().positive().default(8787),
  chromeDebugUrl: z.string().url(),
  dataDir: z.string().min(1),
  encryptionKey: z.string().min(16),
  allowedSites: z.array(z.string().url()).default([])
})

export type AppConfig = z.infer<typeof appConfigSchema>

export const loadConfig = (): AppConfig => {
  const config = {
    nodeEnv: process.env.NODE_ENV,
    port: process.env.PORT,
    chromeDebugUrl: process.env.CHROME_DEBUG_URL,
    dataDir: process.env.DATA_DIR,
    encryptionKey: process.env.ENCRYPTION_KEY,
    allowedSites: (process.env.ALLOWED_SITES ?? '')
      .split(',')
      .map((site) => site.trim())
      .filter(Boolean)
  }

  const parsed = appConfigSchema.safeParse(config)
  if (!parsed.success) {
    throw new Error(`Invalid configuration: ${parsed.error.message}`)
  }

  return parsed.data
}
