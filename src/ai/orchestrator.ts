import type { SceneDocument } from '../model/types'
import type { Operation, AgentResponse } from '../model/ops'
import { validateOps } from '../model/validate'
import { applyOperations } from '../model/apply'
import { designSystem } from '../designSystem/default'
import { CreativeDirectorAgent, LayoutAgent, TypeAgent, BrandGuardianAgent, qaValidator } from './agents'
import { createTemplate } from '../model/templates'
import { v4 as uuid } from 'uuid'

export interface OrchestratorResult {
  doc: SceneDocument
  agentResponses: AgentResponse[]
  log: string[]
  rejected: { op: Operation; reason: string }[]
  variantIndex: number
}

// Conflict resolution: higher priority agent wins on contested property
const AGENT_PRIORITY: Record<string, number> = {
  User: 10,
  BrandGuardian: 4,  // color + locks
  Type: 3,           // typography
  Layout: 2,         // position + size
  CreativeDirector: 1, // copy
}

function conflictResolve(ops: Operation[]): Operation[] {
  const seen = new Map<string, Operation>()
  for (const newOp of ops) {
    const key = `${newOp.targetId}:${newOp.type}`
    const existing = seen.get(key)
    if (!existing || (AGENT_PRIORITY[newOp.agentId] || 0) > (AGENT_PRIORITY[existing.agentId] || 0)) {
      seen.set(key, newOp)
    }
  }
  return Array.from(seen.values())
}

export async function runOrchestrator(
  doc: SceneDocument,
  instruction: string,
  variantIndex = 0,
  onProgress?: (log: string) => void,
): Promise<OrchestratorResult> {
  const log: string[] = []
  const addLog = (msg: string) => { log.push(msg); onProgress?.(msg) }

  addLog(`[${variantIndex + 1}] Decomposing: "${instruction.slice(0, 60)}..."`)

  const seed = variantIndex
  const primaryFrameId = doc.frames[0]

  const agents = [CreativeDirectorAgent, LayoutAgent, TypeAgent, BrandGuardianAgent]
  const responses: AgentResponse[] = []

  for (const agent of agents) {
    addLog(`> ${agent.id} running...`)
    try {
      const response = await agent.run(doc, instruction, seed)
      responses.push(response)
      addLog(`✓ ${agent.id}: ${response.ops.length} ops — ${response.notes?.[0] || ''}`)
    } catch (err) {
      addLog(`✗ ${agent.id}: ERROR — ${err}`)
    }
  }

  // Merge all ops
  const allOps = responses.flatMap(r => r.ops)
  addLog(`→ ${allOps.length} ops before conflict resolution`)

  const resolved = conflictResolve(allOps)
  addLog(`→ ${resolved.length} ops after conflict resolution`)

  // Validate
  const { validOps, rejectedOps } = validateOps(doc, resolved, designSystem)
  if (rejectedOps.length > 0) {
    rejectedOps.forEach(r => addLog(`  ✗ REJECTED [${r.op.agentId}]: ${r.reason}`))
  }
  addLog(`✓ Validated: ${validOps.length} ops, ${rejectedOps.length} rejected`)

  // Apply
  const newDoc = applyOperations(doc, validOps)

  // QA pass
  const qa = qaValidator(newDoc)
  if (qa.passed) {
    addLog('✓ QA: All checks passed')
  } else {
    qa.issues.forEach(i => addLog(`⚠ QA: ${i}`))
  }

  return { doc: newDoc, agentResponses: responses, log, rejected: rejectedOps, variantIndex }
}

// Generate N layout variants from a single doc
// Each variant is run on a fresh copy of the original doc
export async function runSwarmVariants(
  baseDoc: SceneDocument,
  instruction: string,
  count = 3,
  onProgress?: (log: string) => void,
): Promise<OrchestratorResult[]> {
  const results: OrchestratorResult[] = []

  onProgress?.(`▶ SWARM LAUNCH — ${count} variants requested`)
  onProgress?.(`  Instruction: "${instruction}"`)
  onProgress?.(`  Base: ${baseDoc.name} (${Object.keys(baseDoc.nodes).length} nodes)`)

  for (let i = 0; i < count; i++) {
    onProgress?.(`\n── VARIANT ${i + 1}/${count} ──`)

    // Clone the base doc so each variant starts fresh
    const docCopy: SceneDocument = {
      ...baseDoc,
      id: uuid(),
      name: `${baseDoc.name} V${i + 1}`,
      version: baseDoc.version,
      nodes: { ...baseDoc.nodes },
    }

    const result = await runOrchestrator(docCopy, instruction, i, onProgress)
    results.push(result)

    // Small delay so UI can update
    await new Promise(r => setTimeout(r, 80))
  }

  onProgress?.(`\n✓ SWARM COMPLETE — ${count} variants generated`)
  return results
}
