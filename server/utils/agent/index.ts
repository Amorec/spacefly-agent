// Claudia 2025-12-05: Selector del motor del agente (patrón híbrido).
//
// AGENT_ENGINE=auto  -> LLM si hay LLM_API_KEY, si no reglas (por defecto).
// AGENT_ENGINE=rules -> siempre reglas (coste 0).
// AGENT_ENGINE=llm   -> siempre LLM (si no hay key, cae a reglas).

import { rulesEngine } from './rules'
import { createLlmEngine } from './llm'
import type { AgentContext, AgentEngine, AgentInterpretation } from './types'

export { isSupportedLocale } from './i18n'

function getEngine(): AgentEngine {
  const configured = (process.env.AGENT_ENGINE || 'auto').toLowerCase()
  const apiKey = process.env.LLM_API_KEY || ''

  if (configured === 'rules') return rulesEngine
  if (configured === 'llm' || (configured === 'auto' && apiKey)) {
    if (!apiKey) return rulesEngine
    return createLlmEngine({
      apiKey,
      model: process.env.LLM_MODEL || 'gpt-4o-mini',
      baseUrl: (process.env.LLM_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, ''),
      thinking: process.env.LLM_THINKING || undefined
    })
  }
  return rulesEngine
}

/** Ejecuta el agente con respaldo automático al motor de reglas. */
export async function runAgent(
  ctx: AgentContext
): Promise<{ engine: 'rules' | 'llm'; interpretation: AgentInterpretation }> {
  const engine = getEngine()
  try {
    const interpretation = await engine.interpret(ctx)
    return { engine: engine.name, interpretation }
  } catch {
    // Si el LLM falla (sin red, sin cuota...), seguimos con reglas: el usuario nunca se queda sin respuesta.
    if (engine.name === 'llm') {
      return { engine: 'rules', interpretation: await rulesEngine.interpret(ctx) }
    }
    throw new Error('El agente no pudo procesar la petición.')
  }
}
