export type NodeType = 'Frame' | 'Text' | 'Image' | 'Rect' | 'Group'

export interface StyleRef {
  fontFamily?: string
  fontSize?: number
  fontWeight?: string
  color?: string
  fill?: string
  stroke?: string
  strokeWidth?: number
  textAlign?: 'left' | 'center' | 'right'
  lineHeight?: number
}

export interface SceneNode {
  id: string
  type: NodeType
  name: string
  x: number
  y: number
  width: number
  height: number
  rotation: number
  opacity: number
  zIndex: number
  locked: boolean
  visible: boolean
  style: StyleRef
  // Text specific
  text?: string
  // Image specific
  src?: string
  // Children (Frame, Group)
  children?: string[]
  // Frame specific
  clipChildren?: boolean
}

export interface SceneDocument {
  id: string
  name: string
  version: number
  frames: string[] // top-level frame IDs
  nodes: Record<string, SceneNode>
}
