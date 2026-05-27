import { startAppServer } from '../../backend/src/server.js'
import { captureCommand } from './commands/capture.js'

type CommandName = 'capture'

const commandMap: Record<CommandName, () => Promise<void>> = {
  capture: async () => captureCommand({ args: [] })
}

const bootstrapHttpServer = () => {
  startAppServer()
}

const command = process.argv[2] as CommandName | undefined

if (command && commandMap[command]) {
  commandMap[command]().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : 'unknown error'
    process.stderr.write(`${message}\n`)
    process.exit(1)
  })
} else {
  bootstrapHttpServer()
}
