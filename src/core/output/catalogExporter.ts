type CatalogItem = {
  method: string
  pathTemplate: string
  score: number
  site: string
}

export const exportCatalog = (items: CatalogItem[]): { json: CatalogItem[]; report: string } => {
  const reportLines = ['# API Candidate Catalog', '']
  for (const item of items) {
    reportLines.push(`- [${item.site}] ${item.method} ${item.pathTemplate} (score=${item.score})`)
  }

  return {
    json: items,
    report: reportLines.join('\n')
  }
}
