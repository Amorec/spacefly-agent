// Claudia 2025-12-05: Contratos internos del motor del agente (servidor).
// Mismo patrón que los proveedores de vuelos: una interfaz y varios motores.

import type { AgentMessage, AgentSlots, AgentField, AgentSuggestion, AgentToolName } from '#shared/types/agent'

export interface AgentContext {
  message: string
  history: AgentMessage[]
  slots: AgentSlots
  locale: string
}

/** Resultado que produce un motor (aún sin resultados de búsqueda). */
export interface AgentInterpretation {
  reply: string
  slots: AgentSlots
  missing: AgentField[]
  ready: boolean
  suggestions: AgentSuggestion[]
  /** Herramienta (Tool) que el motor decide invocar. Por defecto, búsqueda flexible. */
  tool?: AgentToolName
  /** offer_id real detectado en el mensaje (para prepare_duffel_payment). */
  offerId?: string
}

export interface AgentEngine {
  readonly name: 'rules' | 'llm'
  interpret(ctx: AgentContext): Promise<AgentInterpretation>
}
