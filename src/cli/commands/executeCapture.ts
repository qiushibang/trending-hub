import { runCaptureFlow } from '../../core/capture/networkCaptureService.js'
import { loadConfig } from '../../core/config/loadConfig.js'

import type { CommandHandler } from './capture.js'

export const executeCaptureCommand: CommandHandler = async ({ args }) => {
  const config = loadConfig()
  const targetUrl = args[0] ?? config.allowedSites[0]

  if (!targetUrl) {
    throw new Error('No target URL provided for capture command')
  }

  const result = await runCaptureFlow({
    targetUrl,
    requests: [
      { method: 'GET', path: '/api/items', status: 200 },
      { method: 'GET', path: '/assets/app.js', status: 200 }
    ]
  })

  process.stdout.write(JSON.stringify({ success: true, data: result, error: null }) + '\n')
}
