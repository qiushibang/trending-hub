export type CommandContext = {
  args: string[]
}

export type CommandHandler = (context: CommandContext) => Promise<void>

export const captureCommand: CommandHandler = async (context) => {
  const { executeCaptureCommand } = await import('./executeCapture.js')
  await executeCaptureCommand(context)
}
