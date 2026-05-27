export type CapturedHttpRequest = {
  method: string
  path: string
  status: number
}

export const createCdpClient = (wsEndpoint: string) => {
  return {
    wsEndpoint,
    isConnected: wsEndpoint.startsWith('ws://') || wsEndpoint.startsWith('wss://')
  }
}
