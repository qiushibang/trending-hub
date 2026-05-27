export type TrendSource = 'github' | 'twitter' | 'bytetech'

export type TrendingProject = {
  id: string
  source: TrendSource
  title: string
  summary?: string
  url: string
  rank: number
  capturedAt: string // ISO
}

export type DailyTrendSnapshot = {
  source: TrendSource
  date: string // YYYY-MM-DD
  status: 'fresh' | 'fallback' | 'failed'
  capturePath?: 'public_fetch' | 'page_api' | 'network_response' | 'dom_fallback'
  updatedAt: string // ISO
  errorMessage?: string
  items: TrendingProject[]
}
