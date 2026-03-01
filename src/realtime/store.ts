import { create } from 'zustand'
import type { SceneDocument, SceneNode } from '../model/types'
import type { Operation, AgentResponse } from '../model/ops'
import { applyOperations } from '../model/apply'
import { createTemplate } from '../model/templates'
import { v4 as uuid } from 'uuid'

export interface AgentCursor {
  agentId: string
  x: number
  y: number
  color: string
  active: boolean
}

export interface ActivityLogEntry {
  id: string
  timestamp: number
  message: string
}

interface CanvasStore {
  doc: SceneDocument
  selectedNodeId: string | null
  agentCursors: AgentCursor[]
  activityLog: ActivityLogEntry[]
  isRunningSwarm: boolean
  
  // Actions
  setDoc: (doc: SceneDocument) => void
  selectNode: (id: string | null) => void
  loadTemplate: (name: 'desktop-hero' | 'ig-story' | 'ig-square') => void
  applyOps: (ops: Operation[]) => void
  setAgentCursors: (cursors: AgentCursor[]) => void
  addLog: (message: string) => void
  clearLog: () => void
  setRunningSwarm: (running: boolean) => void
  updateNodeFromEditor: (nodeId: string, changes: Partial<SceneNode>) => void
}

const AGENT_COLORS: Record<string, string> = {
  CreativeDirector: '#FF6B9D',
  Layout: '#6EE7FF',
  Type: '#FFD93D',
  BrandGuardian: '#6BCB77',
  User: '#FFFFFF',
}

export const useCanvasStore = create<CanvasStore>((set, get) => ({
  doc: createTemplate('desktop-hero'),
  selectedNodeId: null,
  agentCursors: [],
  activityLog: [],
  isRunningSwarm: false,

  setDoc: (doc) => set({ doc }),
  
  selectNode: (id) => set({ selectedNodeId: id }),
  
  loadTemplate: (name) => {
    const doc = createTemplate(name)
    set({ doc, selectedNodeId: null })
    get().addLog(`📐 Loaded template: ${name}`)
  },
  
  applyOps: (ops) => {
    const { doc } = get()
    const newDoc = applyOperations(doc, ops)
    set({ doc: newDoc })
  },
  
  setAgentCursors: (cursors) => set({ agentCursors: cursors }),
  
  addLog: (message) => set(state => ({
    activityLog: [
      { id: uuid(), timestamp: Date.now(), message },
      ...state.activityLog,
    ].slice(0, 100)
  })),
  
  clearLog: () => set({ activityLog: [] }),
  
  setRunningSwarm: (running) => set({ isRunningSwarm: running }),

  updateNodeFromEditor: (nodeId, changes) => {
    const ops: Operation[] = [{
      opId: uuid(),
      agentId: 'User',
      timestamp: Date.now(),
      targetId: nodeId,
      type: 'updateNode',
      payload: changes,
    }]
    get().applyOps(ops)
  },
}))

export { AGENT_COLORS }
