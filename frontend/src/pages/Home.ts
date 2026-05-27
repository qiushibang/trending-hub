import type { DailyTrendSnapshot, TrendSource } from '../../../backend/src/models/types.js'
import { renderClientApiScript } from '../services/api.js'

type HomePageModel = {
  snapshots: Record<TrendSource, DailyTrendSnapshot | null>
}

const renderItems = (snapshot: DailyTrendSnapshot | null) => {
  if (!snapshot || snapshot.items.length === 0) {
    return '<div class="empty-state"><span class="empty-icon">&#9670;</span>暂无数据</div>'
  }

  return `
    <ol class="trend-list">
      ${snapshot.items
        .map(
          (item, idx) => `
            <li class="trend-card" style="--stagger: ${idx}">
              <div class="trend-rank">${String(item.rank).padStart(2, '0')}</div>
              <div class="trend-body">
                <a class="trend-title" href="${item.url}" target="_blank" rel="noreferrer">${item.title}</a>
                <p class="trend-summary">${item.summary ?? ''}</p>
                <div class="trend-meta">
                  <span class="trend-source">${item.source.toUpperCase()}</span>
                  <span class="trend-date">${item.capturedAt.slice(0, 10)}</span>
                </div>
              </div>
            </li>
          `
        )
        .join('')}
    </ol>
  `
}

const renderSection = (source: TrendSource, snapshot: DailyTrendSnapshot | null) => {
  const sourceTitleMap: Record<TrendSource, string> = {
    github: 'GitHub Trending',
    twitter: 'Twitter / X',
    bytetech: 'ByteTech'
  }

  const sourceIcons: Record<TrendSource, string> = {
    github: '&#9654;',
    twitter: '&#9670;',
    bytetech: '&#9672;'
  }

  const state = !snapshot
    ? { label: '未抓取', tone: 'neutral' }
    : snapshot.status === 'fresh'
      ? { label: '正常', tone: 'success' }
      : snapshot.status === 'fallback'
        ? { label: '回退展示', tone: 'warning' }
        : { label: '抓取失败', tone: 'danger' }

  return `
    <section class="source-panel" data-source="${source}">
      <div class="source-panel-header">
        <div class="source-panel-title-row">
          <span class="source-icon">${sourceIcons[source]}</span>
          <h2>${sourceTitleMap[source]}</h2>
        </div>
        <span class="status-badge status-${state.tone}" data-role="status-badge">${state.label}</span>
      </div>
      <div class="source-panel-meta">
        <span data-role="updated-at">${snapshot?.updatedAt ? new Date(snapshot.updatedAt).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '暂无'}</span>
        <span data-role="item-count">${snapshot?.items.length ?? 0} 条</span>
      </div>
      <div class="error-banner${snapshot?.errorMessage ? '' : ' hidden'}" data-role="error-banner">${snapshot?.errorMessage ? snapshot.errorMessage : ''}</div>
      ${renderItems(snapshot)}
    </section>
  `
}

export const renderHomePage = (model: HomePageModel): string => {
  return `
    <!doctype html>
    <html lang="zh-CN" data-theme="dark">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>热点聚合 · Trending Hub</title>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
        <link href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400..700&family=DM+Serif+Display:ital@0;1&family=JetBrains+Mono:ital,wght@0,400..700;1,400..700&display=swap" rel="stylesheet" />
        <style>
          /* ===== RESET & VARIABLES ===== */
          *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

          :root {
            --radius-sm: 6px;
            --radius-md: 10px;
            --radius-lg: 16px;
            --font-display: "DM Serif Display", "Georgia", "Times New Roman", serif;
            --font-body: "DM Sans", -apple-system, "Helvetica Neue", sans-serif;
            --font-mono: "JetBrains Mono", "SF Mono", "Fira Code", monospace;
          }

          [data-theme="dark"] {
            --bg-root: #08080e;
            --bg-surface: #0e0e18;
            --bg-card: #11111c;
            --bg-card-hover: #181826;
            --bg-input: #0a0a12;
            --text-primary: #e6e2da;
            --text-secondary: #908c80;
            --text-muted: #5a564e;
            --accent-amber: #e0a030;
            --accent-amber-dim: rgba(224, 160, 48, 0.12);
            --accent-green: #40b070;
            --accent-green-dim: rgba(64, 176, 112, 0.12);
            --accent-red: #d04545;
            --accent-red-dim: rgba(208, 69, 69, 0.12);
            --accent-blue: #5888d0;
            --accent-blue-dim: rgba(88, 136, 208, 0.12);
            --border: rgba(255, 255, 255, 0.05);
            --border-hover: rgba(255, 255, 255, 0.10);
            --toggle-bg: rgba(255,255,255,0.06);
            --toggle-dot: var(--accent-amber);
            --glow-color: rgba(224,160,48,0.04);
            --grid-color: rgba(255,255,255,0.012);
            --shadow-panel: 0 4px 24px rgba(0,0,0,0.3);
          }

          [data-theme="light"] {
            --bg-root: #faf8f5;
            --bg-surface: #f3f0eb;
            --bg-card: #ffffff;
            --bg-card-hover: #faf8f2;
            --bg-input: #f3f0eb;
            --text-primary: #1a1815;
            --text-secondary: #6b6560;
            --text-muted: #9b9590;
            --accent-amber: #b87820;
            --accent-amber-dim: rgba(184, 120, 32, 0.10);
            --accent-green: #2d8a50;
            --accent-green-dim: rgba(45, 138, 80, 0.10);
            --accent-red: #c03030;
            --accent-red-dim: rgba(192, 48, 48, 0.08);
            --accent-blue: #4878c0;
            --accent-blue-dim: rgba(72, 120, 192, 0.10);
            --border: rgba(0, 0, 0, 0.06);
            --border-hover: rgba(0, 0, 0, 0.12);
            --toggle-bg: rgba(0,0,0,0.06);
            --toggle-dot: #1a1815;
            --glow-color: rgba(184,120,32,0.06);
            --grid-color: rgba(0,0,0,0.015);
            --shadow-panel: 0 2px 16px rgba(0,0,0,0.06);
          }

          html { font-size: 16px; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; }

          body {
            font-family: var(--font-body);
            background: var(--bg-root);
            color: var(--text-primary);
            line-height: 1.6;
            min-height: 100vh;
            position: relative;
          }

          /* Subtle grid texture overlay */
          body::before {
            content: '';
            position: fixed;
            inset: 0;
            pointer-events: none;
            z-index: 0;
            background-image:
              linear-gradient(var(--grid-color) 1px, transparent 1px),
              linear-gradient(90deg, var(--grid-color) 1px, transparent 1px);
            background-size: 64px 64px;
            mask-image: radial-gradient(ellipse 80% 60% at 50% 0%, black 40%, transparent 100%);
          }

          /* Ambient glow */
          body::after {
            content: '';
            position: fixed;
            top: -20%;
            left: 50%;
            transform: translateX(-50%);
            width: 900px;
            height: 600px;
            background: radial-gradient(ellipse, var(--glow-color) 0%, transparent 70%);
            pointer-events: none;
            z-index: 0;
          }

          main {
            position: relative;
            z-index: 1;
            max-width: 1440px;
            margin: 0 auto;
            padding: 40px 24px 64px;
          }

          /* ===== HERO ===== */
          .hero {
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
            gap: 32px;
            margin-bottom: 40px;
            padding-bottom: 32px;
            border-bottom: 1px solid var(--border);
          }

          .hero h1 {
            font-family: var(--font-display);
            font-size: clamp(36px, 5vw, 56px);
            font-weight: 400;
            line-height: 1.08;
            letter-spacing: -0.01em;
            color: var(--text-primary);
            margin-bottom: 10px;
          }

          .hero h1 span {
            color: var(--accent-amber);
            font-style: italic;
          }

          .hero .subtitle {
            font-size: 15px;
            color: var(--text-secondary);
            max-width: 520px;
            line-height: 1.7;
          }

          .actions {
            display: flex;
            flex-direction: column;
            gap: 10px;
            min-width: 300px;
            flex-shrink: 0;
          }

          /* ===== THEME TOGGLE ===== */
          .theme-toggle {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            padding: 6px;
            border: 1px solid var(--border);
            border-radius: 999px;
            background: var(--toggle-bg);
            cursor: pointer;
            transition: all 0.35s ease;
            width: fit-content;
            align-self: flex-end;
          }

          .theme-toggle:hover {
            border-color: var(--border-hover);
          }

          .theme-toggle-track {
            position: relative;
            width: 38px;
            height: 22px;
            border-radius: 999px;
            background: var(--border);
            transition: background 0.35s ease;
          }

          .theme-toggle-dot {
            position: absolute;
            top: 2px;
            left: 2px;
            width: 18px;
            height: 18px;
            border-radius: 50%;
            background: var(--toggle-dot);
            transition: all 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
            box-shadow: 0 1px 3px rgba(0,0,0,0.15);
          }

          [data-theme="light"] .theme-toggle-dot {
            transform: translateX(16px);
          }

          .theme-toggle-label {
            font-family: var(--font-mono);
            font-size: 10px;
            font-weight: 600;
            letter-spacing: 0.06em;
            color: var(--text-muted);
            transition: color 0.35s ease;
            user-select: none;
          }

          [data-theme="dark"] .theme-toggle-label::after { content: 'DARK'; }
          [data-theme="light"] .theme-toggle-label::after { content: 'LIGHT'; }

          /* ===== BUTTON ===== */
          .btn-refresh {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            padding: 14px 28px;
            border: 1px solid var(--accent-amber);
            border-radius: var(--radius-md);
            background: var(--accent-amber-dim);
            color: var(--accent-amber);
            font-family: var(--font-body);
            font-size: 14px;
            font-weight: 600;
            letter-spacing: 0.02em;
            cursor: pointer;
            transition: all 0.25s ease;
            position: relative;
            overflow: hidden;
          }

          .btn-refresh::before {
            content: '';
            position: absolute;
            inset: 0;
            background: var(--accent-amber);
            opacity: 0;
            transition: opacity 0.25s ease;
          }

          .btn-refresh:hover::before { opacity: 0.08; }
          .btn-refresh:hover { border-color: rgba(224,160,48,0.5); }

          .btn-refresh:active { transform: scale(0.98); }

          .btn-refresh[disabled] {
            opacity: 0.5;
            cursor: wait;
            pointer-events: none;
          }

          /* ===== STATUS CONSOLE ===== */
          .status-console {
            background: var(--bg-input);
            border: 1px solid var(--border);
            border-radius: var(--radius-sm);
            padding: 12px 16px;
            font-family: var(--font-mono);
            font-size: 12px;
            line-height: 1.7;
            color: var(--text-secondary);
            min-height: 60px;
            max-height: 120px;
            overflow-y: auto;
            white-space: pre-wrap;
            word-break: break-all;
          }

          .status-console::-webkit-scrollbar { width: 4px; }
          .status-console::-webkit-scrollbar-thumb { background: var(--border-hover); border-radius: 2px; }

          /* ===== GRID ===== */
          .grid {
            display: grid;
            gap: 20px;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            align-items: start;
          }

          /* ===== SOURCE PANEL ===== */
          .source-panel {
            background: var(--bg-card);
            border: 1px solid var(--border);
            border-radius: var(--radius-lg);
            padding: 22px;
            transition: border-color 0.3s ease, box-shadow 0.3s ease;
            position: relative;
          }

          .source-panel:hover {
            border-color: var(--border-hover);
            box-shadow: var(--shadow-panel);
          }

          .source-panel-header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            gap: 12px;
            margin-bottom: 12px;
          }

          .source-panel-title-row {
            display: flex;
            align-items: center;
            gap: 10px;
            min-width: 0;
          }

          .source-icon {
            font-size: 14px;
            color: var(--accent-amber);
            flex-shrink: 0;
          }

          .source-panel h2 {
            font-family: var(--font-display);
            font-size: 24px;
            font-weight: 400;
            letter-spacing: -0.01em;
            color: var(--text-primary);
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }

          .source-panel-meta {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 12px;
            font-family: var(--font-mono);
            font-size: 11px;
            color: var(--text-muted);
            margin-bottom: 16px;
            padding-bottom: 14px;
            border-bottom: 1px solid var(--border);
          }

          /* ===== STATUS BADGE ===== */
          .status-badge {
            display: inline-flex;
            align-items: center;
            padding: 5px 12px;
            border-radius: 999px;
            font-family: var(--font-mono);
            font-size: 10px;
            font-weight: 600;
            letter-spacing: 0.04em;
            text-transform: uppercase;
            flex-shrink: 0;
          }

          .status-success {
            background: var(--accent-green-dim);
            color: var(--accent-green);
            box-shadow: 0 0 12px rgba(64,176,112,0.08);
          }

          .status-warning {
            background: var(--accent-amber-dim);
            color: var(--accent-amber);
            box-shadow: 0 0 12px rgba(224,160,48,0.08);
          }

          .status-danger {
            background: var(--accent-red-dim);
            color: var(--accent-red);
            box-shadow: 0 0 12px rgba(208,69,69,0.08);
          }

          .status-neutral {
            background: rgba(255,255,255,0.04);
            color: var(--text-muted);
          }

          /* ===== ERROR BANNER ===== */
          .error-banner {
            padding: 10px 14px;
            border-radius: var(--radius-sm);
            background: var(--accent-red-dim);
            color: var(--accent-red);
            font-family: var(--font-mono);
            font-size: 12px;
            margin-bottom: 14px;
            border-left: 3px solid var(--accent-red);
          }

          .hidden { display: none !important; }

          /* ===== TREND CARDS ===== */
          .trend-list {
            list-style: none;
            display: grid;
            gap: 8px;
          }

          .trend-card {
            display: flex;
            gap: 14px;
            padding: 14px;
            border-radius: var(--radius-md);
            background: var(--bg-surface);
            border: 1px solid transparent;
            transition: all 0.3s ease;
            animation: cardReveal 0.5s ease-out both;
            animation-delay: calc(var(--stagger, 0) * 60ms);
          }

          .trend-card:hover {
            border-color: var(--border-hover);
            background: var(--bg-card-hover);
            transform: translateX(4px);
          }

          @keyframes cardReveal {
            from {
              opacity: 0;
              transform: translateY(16px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }

          .trend-rank {
            width: 40px;
            min-width: 40px;
            height: 40px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-family: var(--font-mono);
            font-size: 14px;
            font-weight: 700;
            color: var(--accent-amber);
            background: var(--accent-amber-dim);
            border-radius: var(--radius-sm);
            letter-spacing: 0.02em;
          }

          .trend-card:nth-child(1) .trend-rank {
            background: var(--accent-amber-dim);
            filter: brightness(1.6);
            box-shadow: 0 0 16px var(--accent-amber-dim);
          }

          .trend-body { min-width: 0; }

          .trend-title {
            color: var(--text-primary);
            text-decoration: none;
            font-weight: 600;
            font-size: 15px;
            line-height: 1.4;
            display: block;
            margin-bottom: 6px;
            transition: color 0.2s ease;
          }

          .trend-title:hover {
            color: var(--accent-amber);
            text-decoration: none;
          }

          .trend-summary {
            margin: 0 0 10px;
            color: var(--text-secondary);
            font-size: 13px;
            line-height: 1.6;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
          }

          .trend-meta {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 8px;
            font-family: var(--font-mono);
            font-size: 10px;
            color: var(--text-muted);
          }

          .trend-source {
            padding: 2px 8px;
            border-radius: 4px;
            background: rgba(255,255,255,0.03);
            letter-spacing: 0.04em;
          }

          .trend-date {
            letter-spacing: 0.02em;
          }

          /* ===== EMPTY STATE ===== */
          .empty-state {
            padding: 32px 16px;
            text-align: center;
            border-radius: var(--radius-md);
            border: 1px dashed var(--border);
            color: var(--text-muted);
            font-family: var(--font-mono);
            font-size: 13px;
          }

          .empty-icon {
            display: block;
            font-size: 24px;
            margin-bottom: 8px;
            color: var(--text-muted);
          }

          /* ===== RESPONSIVE ===== */
          @media (max-width: 1200px) {
            .grid { grid-template-columns: repeat(2, 1fr); }
          }

          @media (max-width: 800px) {
            .grid { grid-template-columns: 1fr; }
            .hero { flex-direction: column; align-items: flex-start; }
            .actions { min-width: 100%; width: 100%; }
            main { padding: 24px 16px 40px; }
            .hero h1 { font-size: 32px; }
          }

          @media (max-width: 480px) {
            .source-panel { padding: 16px; }
            .trend-card { gap: 10px; padding: 12px; }
            .trend-rank { width: 34px; min-width: 34px; height: 34px; font-size: 12px; }
          }
        </style>
      </head>
      <body>
        <main>
          <section class="hero">
            <div>
              <h1>热点<span>&#x279C;</span>聚合</h1>
              <p class="subtitle">实时追踪 GitHub、Twitter/X 与 ByteTech 的技术热点，每日更新 Top 10 趋势项目。支持一键刷新，抓取失败时自动回退至上次成功快照。</p>
            </div>
            <div class="actions">
              <button class="theme-toggle" id="theme-toggle" type="button" aria-label="切换明暗主题">
                <span class="theme-toggle-track">
                  <span class="theme-toggle-dot"></span>
                </span>
                <span class="theme-toggle-label"></span>
              </button>
              <button class="btn-refresh" id="refresh-all" type="button">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 8a6 6 0 0 1 10.47-4M14 8a6 6 0 0 1-10.47 4"/><path d="M14 2v4h-4M2 14v-4h4"/></svg>
                刷新全部来源
              </button>
              <pre class="status-console" id="refresh-status">状态加载中...</pre>
            </div>
          </section>
          <div class="grid">
            ${renderSection('github', model.snapshots.github)}
            ${renderSection('twitter', model.snapshots.twitter)}
            ${renderSection('bytetech', model.snapshots.bytetech)}
          </div>
        </main>
        <script>${renderClientApiScript()}</script>
      </body>
    </html>
  `
}
