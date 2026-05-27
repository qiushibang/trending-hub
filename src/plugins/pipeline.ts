export type PluginName = 'github' | 'twitter' | 'bytetech'

export const runPluginPipeline = async (plugins: PluginName[]) => {
  return {
    completed: plugins
  }
}
