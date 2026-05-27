export const renderClientApiScript = () => `
  const refreshButton = document.getElementById('refresh-all')
  const refreshStatus = document.getElementById('refresh-status')
  const themeToggle = document.getElementById('theme-toggle')
  const html = document.documentElement

  // 初始化主题：优先 localStorage，否则保持默认 dark
  const savedTheme = localStorage.getItem('theme')
  if (savedTheme === 'light' || savedTheme === 'dark') {
    html.setAttribute('data-theme', savedTheme)
  }

  themeToggle?.addEventListener('click', () => {
    const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'
    html.setAttribute('data-theme', next)
    localStorage.setItem('theme', next)
  })
  const statusToneMap = {
    fresh: { label: 'NORMAL', tone: 'success' },
    fallback: { label: 'FALLBACK', tone: 'warning' },
    failed: { label: 'FAILED', tone: 'danger' },
    unknown: { label: 'IDLE', tone: 'neutral' }
  }

  const formatTime = (iso) => {
    if (!iso) return '--'
    const d = new Date(iso)
    return String(d.getMonth() + 1).padStart(2, '0') + '/' +
           String(d.getDate()).padStart(2, '0') + ' ' +
           String(d.getHours()).padStart(2, '0') + ':' +
           String(d.getMinutes()).padStart(2, '0')
  }

  const syncSourcePanel = (sourceStatus) => {
    const panel = document.querySelector('[data-source="' + sourceStatus.source + '"]')
    if (!panel) return

    const state = statusToneMap[sourceStatus.lastStatus] || statusToneMap.unknown
    const badge = panel.querySelector('[data-role="status-badge"]')
    const updatedAt = panel.querySelector('[data-role="updated-at"]')
    const itemCount = panel.querySelector('[data-role="item-count"]')
    const errorBanner = panel.querySelector('[data-role="error-banner"]')

    if (badge) {
      badge.textContent = state.label
      badge.className = 'status-badge status-' + state.tone
    }

    if (updatedAt) {
      updatedAt.textContent = formatTime(sourceStatus.lastUpdatedAt)
    }

    if (itemCount) {
      itemCount.textContent = (sourceStatus.itemCount || 0) + ' 条'
    }

    if (errorBanner) {
      if (sourceStatus.message) {
        errorBanner.textContent = sourceStatus.message
        errorBanner.classList.remove('hidden')
      } else {
        errorBanner.textContent = ''
        errorBanner.classList.add('hidden')
      }
    }
  }

  const reloadStatuses = async () => {
    refreshStatus.textContent = '> 状态加载中...'
    try {
      const response = await fetch('/api/status')
      const payload = await response.json()
      const lines = (payload.data.sources || []).map((s) => {
        const label = (statusToneMap[s.lastStatus] || statusToneMap.unknown).label
        syncSourcePanel(s)
        return '  ' + s.source.toUpperCase().padEnd(10, ' ') + label.padEnd(10, ' ') + formatTime(s.lastUpdatedAt)
      })
      refreshStatus.textContent = '> STATUS\\n' + lines.join('\\n')
    } catch (err) {
      refreshStatus.textContent = '> ERR ' + (err instanceof Error ? err.message : 'fetch failed')
    }
  }

  refreshButton?.addEventListener('click', async () => {
    refreshButton.setAttribute('disabled', 'true')
    refreshStatus.textContent = '> 正在刷新全部来源...'
    try {
      const response = await fetch('/api/refresh', { method: 'POST' })
      const payload = await response.json()
      refreshStatus.textContent = '> OK\\\\n  job: ' + payload.data.jobId + '\\\\n  即将重新加载...'
      setTimeout(() => window.location.reload(), 800)
    } catch (error) {
      refreshStatus.textContent = '> ERR ' + (error instanceof Error ? error.message : 'unknown')
      refreshButton.removeAttribute('disabled')
    }
  })

  void reloadStatuses()
`