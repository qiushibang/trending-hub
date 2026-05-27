import { createTraceContext, logger } from '../../observability/logger.js'
import { filterStaticPaths } from '../filter/pathRuleFilter.js'
import { deduplicatePaths, normalizeCandidatePath } from '../filter/candidateSanitizer.js'

type CaptureFlowInput = {
  targetUrl: string
  requests: Array<{ method: string; path: string; status: number }>
}

type Candidate = {
  method: string
  pathTemplate: string
  status: number
}

export const runCaptureFlow = async (
  input: CaptureFlowInput
): Promise<{ candidates: Candidate[] }> => {
  const trace = createTraceContext('capture.runCaptureFlow', {
    targetUrl: input.targetUrl,
    requestCount: input.requests.length
  })

  logger.info({ ...trace, event: 'capture_started' })

  const requestPaths = input.requests.map((request) => request.path)
  const dynamicPaths = filterStaticPaths(requestPaths)
  const deduplicated = deduplicatePaths(dynamicPaths)

  const candidateMap = new Map<string, Candidate>()

  for (const request of input.requests) {
    if (!deduplicated.includes(request.path)) {
      continue
    }

    const pathTemplate = normalizeCandidatePath(request.path)
    const key = `${request.method}:${pathTemplate}`

    if (!candidateMap.has(key)) {
      candidateMap.set(key, {
        method: request.method,
        pathTemplate,
        status: request.status
      })
    }
  }

  const candidates = Array.from(candidateMap.values())
  logger.info({ ...trace, event: 'capture_completed', candidateCount: candidates.length })

  return {
    candidates
  }
}
