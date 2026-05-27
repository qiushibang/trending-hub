const STATIC_EXTENSIONS = ['.js', '.css', '.png', '.jpg', '.jpeg', '.svg', '.ico', '.woff2']

export const filterStaticPaths = (paths: string[]): string[] => {
  return paths.filter((path) => {
    return !STATIC_EXTENSIONS.some((ext) => path.toLowerCase().includes(ext))
  })
}
