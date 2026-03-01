export type AgentId = 'User' | 'CreativeDirector' | 'Layout' | 'Type' | 'BrandGuardian' | 'QA'

interface BaseOp {
  opId: string
  agentId: AgentId
  timestamp: number
  targetId: string
}

export interface CreateNodeOp extends BaseOp {
  type: 'createNode'
  payload: {
    node: import('./types').SceneNode
    parentId?: string
  }
}

export interface UpdateNodeOp extends BaseOp {
  type: 'updateNode'
  payload: Partial<import('./types').SceneNode>
}

export interface DeleteNodeOp extends BaseOp {
  type: 'deleteNode'
  payload: Record<string, never>
}

export interface MoveNodeOp extends BaseOp {
  type: 'moveNode'
  payload: { x: number; y: number }
}

export interface ResizeNodeOp extends BaseOp {
  type: 'resizeNode'
  payload: { width: number; height: number }
}

export interface ReorderNodeOp extends BaseOp {
  type: 'reorderNode'
  payload: { zIndex: number }
}

export interface ApplyTextStyleOp extends BaseOp {
  type: 'applyTextStyle'
  payload: {
    fontSize?: number
    fontFamily?: string
    fontWeight?: string
    color?: string
    textAlign?: 'left' | 'center' | 'right'
  }
}

export interface SetLockedOp extends BaseOp {
  type: 'setLocked'
  payload: { locked: boolean }
}

export interface SetFillOp extends BaseOp {
  type: 'setFill'
  payload: { fill: string }
}

export interface SetStrokeOp extends BaseOp {
  type: 'setStroke'
  payload: { stroke: string; strokeWidth: number }
}

export interface SetImageSourceOp extends BaseOp {
  type: 'setImageSource'
  payload: { src: string }
}

export type Operation =
  | CreateNodeOp
  | UpdateNodeOp
  | DeleteNodeOp
  | MoveNodeOp
  | ResizeNodeOp
  | ReorderNodeOp
  | ApplyTextStyleOp
  | SetLockedOp
  | SetFillOp
  | SetStrokeOp
  | SetImageSourceOp

export interface AgentResponse {
  agentId: AgentId
  cursor: { x: number; y: number }
  ops: Operation[]
  notes?: string[]
}
