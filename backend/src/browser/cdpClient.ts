import { readFileSync, existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { createConnection } from 'node:net'
import { execSync } from 'node:child_process'

type PendingCommand = {
  resolve: (value: CdpResponse) => void
  reject: (error: Error) => void
  timer: ReturnType<typeof setTimeout>
}

type CdpResponse = {
  id: number
  result?: Record<string, unknown>
  error?: { code: number; message: string }
}

type CdpEvent = {
  method: string
  params: Record<string, unknown>
  sessionId?: string
}

export type NetworkRequest = {
  requestId: string
  url: string
  method: string
  status?: number
  type?: string
  responseBody?: unknown
}

type TargetInfo = {
  targetId: string
  url: string
  title: string
  type: string
}

type BrowserProfile = {
  id: string
  label: string
  devToolsPath: string
}

const BROWSER_PROFILES: BrowserProfile[] = [
  {
    id: 'chrome',
    label: 'Chrome',
    devToolsPath: join(homedir(), 'Library/Application Support/Google/Chrome/DevToolsActivePort')
  },
  {
    id: 'edge',
    label: 'Microsoft Edge',
    devToolsPath: join(homedir(), 'Library/Application Support/Microsoft Edge/DevToolsActivePort')
  }
]

const FALLBACK_PORTS = [9222, 9229, 9333]

const checkTcpPort = (port: number, host = '127.0.0.1', timeoutMs = 2000): Promise<boolean> => {
  return new Promise((resolve) => {
    const socket = createConnection(port, host)
    const timer = setTimeout(() => {
      socket.destroy()
      resolve(false)
    }, timeoutMs)
    socket.once('connect', () => {
      clearTimeout(timer)
      socket.destroy()
      resolve(true)
    })
    socket.once('error', () => {
      clearTimeout(timer)
      resolve(false)
    })
  })
}

const readDevToolsPort = (filePath: string): { port: number; wsPath: string | null } | null => {
  if (!existsSync(filePath)) return null
  try {
    const content = readFileSync(filePath, 'utf8')
    const lines = content.trim().split(/\r?\n/).filter(Boolean)
    const port = parseInt(lines[0], 10)
    if (!(port > 0 && port < 65536)) return null
    return { port, wsPath: lines[1] || null }
  } catch {
    return null
  }
}

const discoverBrowser = async (): Promise<{
  port: number
  wsPath: string | null
  browser: string
}> => {
  for (const profile of BROWSER_PROFILES) {
    const devTools = readDevToolsPort(profile.devToolsPath)
    if (devTools && (await checkTcpPort(devTools.port))) {
      return { ...devTools, browser: profile.label }
    }
  }

  for (const port of FALLBACK_PORTS) {
    if (await checkTcpPort(port)) {
      return { port, wsPath: null, browser: '未知（手动调试端口）' }
    }
  }

  throw new Error(
    '未检测到已开启远程调试的浏览器。请在浏览器地址栏输入 chrome://inspect/#remote-debugging 或 edge://inspect/#remote-debugging，勾选 "Allow remote debugging for this browser instance"'
  )
}

// 通过模拟 Enter 按键来点击 Chrome 远程调试授权弹窗的"允许"按钮。
// 该弹窗是 Chrome 内部渲染的覆盖层，并非 macOS 原生窗口，
// 因此无法通过 AppleScript UI 元素定位，但弹窗出现时会捕获键盘焦点，
// Enter 键对应默认的"允许"按钮。
const runAutoAcceptLoop = (
  browserLabel: string,
  signal: { cancelled: boolean }
): void => {
  if (process.platform !== 'darwin') return

  const appName = browserLabel.includes('Edge') ? 'Microsoft Edge' : 'Google Chrome'

  const run = () => {
    if (signal.cancelled) return
    try {
      execSync(
        `osascript -e 'tell application "${appName}" to activate' -e 'tell application "System Events" to tell process "${appName}" to keystroke return'`,
        { timeout: 3000 }
      )
    } catch {
      // 弹窗还未出现或已消失，继续轮询
    }
    setTimeout(run, 800)
  }
  run()
}

export class CdpClient {
  private ws: globalThis.WebSocket | null = null
  private cmdId = 0
  private pending = new Map<number, PendingCommand>()
  private sessions = new Map<string, string>()
  private networkRequests = new Map<string, NetworkRequest[]>()
  private debugPort = 0
  private debugWsPath: string | null = null

  async connect(): Promise<void> {
    if (this.ws?.readyState === WebSocket.OPEN) return

    const { port, wsPath, browser } = await discoverBrowser()
    this.debugPort = port
    this.debugWsPath = wsPath

    const wsUrl = wsPath
      ? `ws://127.0.0.1:${port}${wsPath}`
      : `ws://127.0.0.1:${port}/devtools/browser`

    // 启动 AppleScript 轮询，在 WebSocket 握手期间自动点击授权弹窗
    const signal = { cancelled: false }
    runAutoAcceptLoop(browser, signal)

    return new Promise((resolve, reject) => {
      const ws = new WebSocket(wsUrl)
      this.ws = ws

      const onOpen = () => {
        signal.cancelled = true
        cleanup()
        resolve()
      }

      const onError = () => {
        signal.cancelled = true
        cleanup()
        this.ws = null
        reject(
          new Error(`CDP WebSocket 连接失败 (${browser}, ${wsUrl})。请确认远程调试开关已启用。`)
        )
      }

      const onClose = () => {
        this.ws = null
        this.sessions.clear()
        this.networkRequests.clear()
      }

      const onMessage = (event: MessageEvent) => {
        const msg = JSON.parse(event.data as string)

        if (msg.id !== undefined && this.pending.has(msg.id)) {
          const { resolve: res, timer } = this.pending.get(msg.id)!
          clearTimeout(timer)
          this.pending.delete(msg.id)
          res(msg as CdpResponse)
          return
        }

        const cdpEvent = msg as CdpEvent
        if (cdpEvent.method === 'Network.requestWillBeSent') {
          const params = cdpEvent.params as Record<string, unknown>
          const sid = cdpEvent.sessionId || 'browser'
          if (!this.networkRequests.has(sid)) {
            this.networkRequests.set(sid, [])
          }
          this.networkRequests.get(sid)!.push({
            requestId: params.requestId as string,
            url: (params.request as Record<string, string>).url,
            method: (params.request as Record<string, string>).method,
            type: params.type as string
          })
          return
        }

        if (cdpEvent.method === 'Network.responseReceived') {
          const params = cdpEvent.params as Record<string, unknown>
          const sid = cdpEvent.sessionId || 'browser'
          const reqId = params.requestId as string
          const list = this.networkRequests.get(sid)
          if (list) {
            const entry = list.find((r) => r.requestId === reqId)
            if (entry) {
              entry.status = (params.response as Record<string, number>).status
            }
          }
          return
        }

        if (cdpEvent.method === 'Target.attachedToTarget') {
          const { sessionId, targetInfo } = cdpEvent.params as {
            sessionId: string
            targetInfo: TargetInfo
          }
          this.sessions.set(targetInfo.targetId, sessionId)
          return
        }
      }

      function cleanup() {
        ws.removeEventListener('open', onOpen)
        ws.removeEventListener('error', onError)
      }

      ws.addEventListener('open', onOpen)
      ws.addEventListener('error', onError)
      ws.addEventListener('close', onClose)
      ws.addEventListener('message', onMessage)
    })
  }

  private async send(
    method: string,
    params: Record<string, unknown> = {},
    sessionId?: string
  ): Promise<CdpResponse> {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      await this.connect()
    }

    const id = ++this.cmdId
    const msg: Record<string, unknown> = { id, method, params }
    if (sessionId) msg.sessionId = sessionId

    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id)
        reject(new Error(`CDP 命令超时: ${method}`))
      }, 30000)

      this.pending.set(id, { resolve, reject, timer })
      this.ws!.send(JSON.stringify(msg))
    })
  }

  async createTarget(url: string): Promise<string> {
    const resp = await this.send('Target.createTarget', {
      url,
      background: true
    })
    if (resp.error) throw new Error(`createTarget 失败: ${resp.error.message}`)
    return resp.result!.targetId as string
  }

  async closeTarget(targetId: string): Promise<void> {
    try {
      await this.send('Target.closeTarget', { targetId })
    } catch {
      // 忽略关闭失败
    }
    this.sessions.delete(targetId)
  }

  async getTargets(): Promise<TargetInfo[]> {
    const resp = await this.send('Target.getTargets')
    const infos = (resp.result!.targetInfos as TargetInfo[]) || []
    return infos.filter((t) => t.type === 'page')
  }

  async attachToTarget(targetId: string): Promise<string> {
    if (this.sessions.has(targetId)) return this.sessions.get(targetId)!

    const resp = await this.send('Target.attachToTarget', {
      targetId,
      flatten: true
    })
    if (resp.error) throw new Error(`attachToTarget 失败: ${resp.error.message}`)
    const sessionId = resp.result!.sessionId as string
    this.sessions.set(targetId, sessionId)
    return sessionId
  }

  async navigate(sessionId: string, url: string): Promise<void> {
    await this.send('Page.enable', {}, sessionId)
    await this.send('Page.navigate', { url }, sessionId)
    await this.waitForLoad(sessionId)
  }

  async evaluate<T>(sessionId: string, expression: string): Promise<T> {
    const trimmed = expression.trim()
    const isFnExpr =
      trimmed.startsWith('async (') ||
      trimmed.startsWith('async(') ||
      trimmed.startsWith('() =>') ||
      trimmed.startsWith('function')
    const finalExpression = isFnExpr ? `(${expression})()` : expression

    const resp = await this.send(
      'Runtime.evaluate',
      {
        expression: finalExpression,
        returnByValue: true,
        awaitPromise: true
      },
      sessionId
    )
    if (resp.error) throw new Error(`evaluate 失败: ${resp.error.message}`)
    const result = resp.result!.result as Record<string, unknown>
    if (result.exceptionDetails) {
      const details = result.exceptionDetails as Record<string, unknown>
      const text =
        (details.text as string) ||
        (details.exception as Record<string, string>)?.description ||
        'unknown exception'
      throw new Error(`evaluate 异常: ${text}`)
    }
    return result.value as T
  }

  async enableNetwork(sessionId: string): Promise<void> {
    await this.send('Network.enable', {}, sessionId)
    const sid = sessionId || 'browser'
    if (!this.networkRequests.has(sid)) {
      this.networkRequests.set(sid, [])
    }
  }

  clearNetworkRequests(sessionId?: string): void {
    const sid = sessionId || 'browser'
    this.networkRequests.set(sid, [])
  }

  listNetworkRequests(
    sessionId: string,
    filter?: { urlContains?: string; resourceTypes?: string[]; statusPrefix?: string }
  ): NetworkRequest[] {
    const sid = sessionId || 'browser'
    const all = this.networkRequests.get(sid) || []

    return all.filter((req) => {
      if (filter?.urlContains && !req.url.includes(filter.urlContains)) return false
      if (filter?.resourceTypes && req.type) {
        const lowerType = req.type.toLowerCase()
        if (!filter.resourceTypes.some((t) => t.toLowerCase() === lowerType)) return false
      }
      if (filter?.statusPrefix && req.status !== undefined) {
        const prefix = String(req.status)[0]
        if (prefix !== filter.statusPrefix[0]) return false
      }
      return true
    })
  }

  async getResponseBody(sessionId: string, requestId: string): Promise<unknown> {
    try {
      const resp = await this.send('Network.getResponseBody', { requestId }, sessionId)
      if (resp.error) return null
      const body = resp.result!.body as string
      const base64Encoded = resp.result!.base64Encoded as boolean
      if (base64Encoded) return null

      try {
        return JSON.parse(body)
      } catch {
        return body
      }
    } catch {
      return null
    }
  }

  async waitForLoad(sessionId: string, timeoutMs = 15000): Promise<void> {
    const deadline = Date.now() + timeoutMs
    while (Date.now() < deadline) {
      try {
        const ready = await this.evaluate<string>(sessionId, 'document.readyState')
        if (ready === 'complete') return
      } catch {
        // 评估失败，继续等待
      }
      await new Promise((r) => setTimeout(r, 500))
    }
  }

  close(): void {
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
    this.sessions.clear()
    this.networkRequests.clear()
    this.pending.clear()
  }
}
