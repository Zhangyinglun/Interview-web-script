import { Models } from '../config/index.mjs'

export function modelNameToDesc(modelName) {
  if (modelName in Models) return Models[modelName].desc
  return modelName
}

export function getModelValue(configOrSession) {
  const { modelName } = configOrSession
  if (modelName in Models) return Models[modelName].value
  return modelName
}
