import type { SceneDocument, SceneNode } from './types'
import type { Operation } from './ops'

export function applyOperations(doc: SceneDocument, ops: Operation[]): SceneDocument {
  let result = { ...doc, nodes: { ...doc.nodes } }

  for (const op of ops) {
    switch (op.type) {
      case 'createNode': {
        const node = op.payload.node
        result.nodes[node.id] = node
        if (op.payload.parentId && result.nodes[op.payload.parentId]) {
          const parent = { ...result.nodes[op.payload.parentId] }
          parent.children = [...(parent.children || []), node.id]
          result.nodes[op.payload.parentId] = parent
        } else {
          result.frames = [...result.frames, node.id]
        }
        break
      }
      case 'updateNode': {
        if (result.nodes[op.targetId]) {
          result.nodes[op.targetId] = { ...result.nodes[op.targetId], ...op.payload }
        }
        break
      }
      case 'deleteNode': {
        const { [op.targetId]: _deleted, ...remaining } = result.nodes
        result.nodes = remaining
        result.frames = result.frames.filter(id => id !== op.targetId)
        // Remove from parent children
        Object.keys(result.nodes).forEach(id => {
          const n = result.nodes[id]
          if (n.children?.includes(op.targetId)) {
            result.nodes[id] = { ...n, children: n.children.filter(c => c !== op.targetId) }
          }
        })
        break
      }
      case 'moveNode': {
        if (result.nodes[op.targetId]) {
          result.nodes[op.targetId] = { ...result.nodes[op.targetId], x: op.payload.x, y: op.payload.y }
        }
        break
      }
      case 'resizeNode': {
        if (result.nodes[op.targetId]) {
          result.nodes[op.targetId] = { ...result.nodes[op.targetId], width: op.payload.width, height: op.payload.height }
        }
        break
      }
      case 'reorderNode': {
        if (result.nodes[op.targetId]) {
          result.nodes[op.targetId] = { ...result.nodes[op.targetId], zIndex: op.payload.zIndex }
        }
        break
      }
      case 'applyTextStyle': {
        if (result.nodes[op.targetId]) {
          const n = result.nodes[op.targetId]
          result.nodes[op.targetId] = {
            ...n,
            style: { ...n.style, ...op.payload }
          }
        }
        break
      }
      case 'setLocked': {
        if (result.nodes[op.targetId]) {
          result.nodes[op.targetId] = { ...result.nodes[op.targetId], locked: op.payload.locked }
        }
        break
      }
      case 'setFill': {
        if (result.nodes[op.targetId]) {
          const n = result.nodes[op.targetId]
          result.nodes[op.targetId] = { ...n, style: { ...n.style, fill: op.payload.fill } }
        }
        break
      }
      case 'setStroke': {
        if (result.nodes[op.targetId]) {
          const n = result.nodes[op.targetId]
          result.nodes[op.targetId] = { ...n, style: { ...n.style, stroke: op.payload.stroke, strokeWidth: op.payload.strokeWidth } }
        }
        break
      }
      case 'setImageSource': {
        if (result.nodes[op.targetId]) {
          result.nodes[op.targetId] = { ...result.nodes[op.targetId], src: op.payload.src }
        }
        break
      }
    }
  }

  return { ...result, version: result.version + 1 }
}
