import { CdpClient, type NetworkRequest } from '../browser/cdpClient.js'

import type { TrendSource } from '../models/types.js'

type ProtectedSource = Exclude<TrendSource, 'github'>

export type BrowserNetworkRequest = {
  requestId: string
  id?: string
  reqid?: string
  url?: string
  method?: string
  resourceType?: string
  resource_type?: string
  status?: number
}

export type SessionValidation = {
  valid: boolean
  currentUrl: string | null
  reason?: string
}

export type BrowserClient = {
  validateSession: (source: ProtectedSource, url: string) => Promise<SessionValidation>
  openPage: (source: ProtectedSource, url: string) => Promise<void>
  waitFor: (source: ProtectedSource, value: string) => Promise<void>
  evaluate<T>(source: ProtectedSource, script: string): Promise<T>
  clearNetworkRequests: (source: ProtectedSource) => Promise<void>
  listNetworkRequests: (
    source: ProtectedSource,
    options?: { filter?: string; type?: string; method?: string; status?: string }
  ) => Promise<BrowserNetworkRequest[]>
  getNetworkRequest: (source: ProtectedSource, requestId: string) => Promise<unknown>
}

const SESSION_LOGIN_PATTERNS = ['accounts.feishu.cn', 'login', 'signin']

const isSessionExpiredUrl = (value: string): boolean => {
  return SESSION_LOGIN_PATTERNS.some((p) => value.includes(p))
}

const sourcePageMap = new Map<ProtectedSource, string>()

export const createBrowserClient = (): BrowserClient => {
  const cdp = new CdpClient()

  const getOrCreateSession = async (source: ProtectedSource): Promise<string> => {
    const existingTargetId = sourcePageMap.get(source)
    if (existingTargetId) {
      try {
        return await cdp.attachToTarget(existingTargetId)
      } catch {
        sourcePageMap.delete(source)
      }
    }
    // session 没有 active page — 等 openPage 创建
    throw new Error(`no active page for ${source}`)
  }

  return {
    validateSession: async (_source, url) => {
      try {
        const targetId = await cdp.createTarget(url)
        sourcePageMap.set(_source, targetId)

        const sessionId = await cdp.attachToTarget(targetId)
        await cdp.waitForLoad(sessionId, 30000)

        const currentUrl = await cdp.evaluate<string>(sessionId, 'window.location.href')

        if (!currentUrl) {
          return { valid: false, currentUrl: null, reason: 'empty current url' }
        }

        if (isSessionExpiredUrl(currentUrl)) {
          return { valid: false, currentUrl, reason: 'session redirected to login' }
        }

        return { valid: true, currentUrl }
      } catch (error) {
        return {
          valid: false,
          currentUrl: null,
          reason: error instanceof Error ? error.message : 'cdp unavailable'
        }
      }
    },

    openPage: async (_source, url) => {
      const targetId = await cdp.createTarget(url)
      sourcePageMap.set(_source, targetId)

      const sessionId = await cdp.attachToTarget(targetId)
      await cdp.enableNetwork(sessionId)
      await cdp.waitForLoad(sessionId, 30000)
    },

    waitFor: async (_source, value) => {
      if (/^\d+$/.test(value)) {
        await new Promise((r) => setTimeout(r, parseInt(value, 10)))
        return
      }

      const sessionId = await getOrCreateSession(_source)
      const deadline = Date.now() + 15000
      while (Date.now() < deadline) {
        try {
          const text = await cdp.evaluate<string>(sessionId, 'document.body?.innerText || ""')
          if (text.includes(value)) return
        } catch {
          // 重试
        }
        await new Promise((r) => setTimeout(r, 500))
      }
    },

    evaluate: async <T>(_source: ProtectedSource, script: string): Promise<T> => {
      const sessionId = await getOrCreateSession(_source)
      return cdp.evaluate<T>(sessionId, script)
    },

    clearNetworkRequests: async (_source) => {
      const targetId = sourcePageMap.get(_source)
      if (!targetId) return

      try {
        const sessionId = await cdp.attachToTarget(targetId)
        cdp.clearNetworkRequests(sessionId)
      } catch {
        // 忽略清理失败
      }
    },

    listNetworkRequests: async (_source, options) => {
      const targetId = sourcePageMap.get(_source)
      if (!targetId) return []

      let sessionId: string
      try {
        sessionId = await cdp.attachToTarget(targetId)
      } catch {
        return []
      }

      const resourceTypes = options?.type
        ? options.type
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
        : undefined

      return cdp
        .listNetworkRequests(sessionId, {
          urlContains: options?.filter,
          resourceTypes,
          statusPrefix: options?.status === '2xx' ? '2' : undefined
        })
        .map((req) => ({
          requestId: req.requestId,
          reqid: req.requestId,
          id: req.requestId,
          url: req.url,
          method: req.method,
          status: req.status,
          resourceType: req.type,
          resource_type: req.type
        }))
    },

    getNetworkRequest: async (_source, requestId) => {
      const targetId = sourcePageMap.get(_source)
      if (!targetId) return null

      try {
        const sessionId = await cdp.attachToTarget(targetId)
        return await cdp.getResponseBody(sessionId, requestId)
      } catch {
        return null
      }
    }
  }
}
