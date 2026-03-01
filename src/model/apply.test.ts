import { describe, it, expect } from 'vitest'
import { applyOperations } from './apply'
import { validateOp, validateOps } from './validate'
import { designSystem } from '../designSystem/default'
import type { SceneDocument } from './types'
import type { Operation } from './ops'

const mockDoc: SceneDocument = {
  id: 'test-doc',
  name: 'Test',
  version: 1,
  frames: ['frame-1'],
  nodes: {
    'frame-1': {
      id: 'frame-1', type: 'Frame', name: 'Frame',
      x: 0, y: 0, width: 1440, height: 900,
      rotation: 0, opacity: 1, zIndex: 0, locked: false, visible: true,
      style: { fill: '#0B0F19' },
      children: ['text-1', 'locked-1'],
    },
    'text-1': {
      id: 'text-1', type: 'Text', name: 'Headline',
      x: 100, y: 200, width: 600, height: 100,
      rotation: 0, opacity: 1, zIndex: 1, locked: false, visible: true,
      text: 'Hello World',
      style: { fontSize: 48, color: '#FFFFFF', fontFamily: 'Inter' },
    },
    'locked-1': {
      id: 'locked-1', type: 'Text', name: 'Logo',
      x: 100, y: 50, width: 200, height: 60,
      rotation: 0, opacity: 1, zIndex: 2, locked: true, visible: true,
      text: 'BRAND',
      style: { fontSize: 42, color: '#6EE7FF' },
    },
  }
}

const makeOp = (overrides: Partial<Operation>): Operation => ({
  opId: 'op-1',
  agentId: 'User',
  timestamp: Date.now(),
  targetId: 'text-1',
  type: 'updateNode',
  payload: {},
  ...overrides,
} as Operation)

describe('applyOperations', () => {
  it('applies updateNode', () => {
    const ops: Operation[] = [makeOp({ type: 'updateNode', payload: { text: 'Updated' } })]
    const result = applyOperations(mockDoc, ops)
    expect(result.nodes['text-1'].text).toBe('Updated')
    expect(result.version).toBe(2)
  })

  it('applies moveNode', () => {
    const ops: Operation[] = [makeOp({ type: 'moveNode', payload: { x: 300, y: 400 } })]
    const result = applyOperations(mockDoc, ops)
    expect(result.nodes['text-1'].x).toBe(300)
    expect(result.nodes['text-1'].y).toBe(400)
  })

  it('applies resizeNode', () => {
    const ops: Operation[] = [makeOp({ type: 'resizeNode', payload: { width: 800, height: 150 } })]
    const result = applyOperations(mockDoc, ops)
    expect(result.nodes['text-1'].width).toBe(800)
  })

  it('applies setFill', () => {
    const ops: Operation[] = [makeOp({ type: 'setFill', payload: { fill: '#FF0000' } })]
    const result = applyOperations(mockDoc, ops)
    expect(result.nodes['text-1'].style.fill).toBe('#FF0000')
  })

  it('applies applyTextStyle', () => {
    const ops: Operation[] = [makeOp({ type: 'applyTextStyle', payload: { fontSize: 64, color: '#ffffff' } })]
    const result = applyOperations(mockDoc, ops)
    expect(result.nodes['text-1'].style.fontSize).toBe(64)
  })

  it('creates a new node', () => {
    const newNode = {
      id: 'new-rect', type: 'Rect' as const, name: 'New Rect',
      x: 0, y: 0, width: 100, height: 100,
      rotation: 0, opacity: 1, zIndex: 3, locked: false, visible: true,
      style: { fill: '#6EE7FF' },
    }
    const ops: Operation[] = [makeOp({ type: 'createNode', targetId: 'new-rect', payload: { node: newNode } })]
    const result = applyOperations(mockDoc, ops)
    expect(result.nodes['new-rect']).toBeDefined()
  })

  it('deletes a node', () => {
    const ops: Operation[] = [makeOp({ type: 'deleteNode', payload: {} })]
    const result = applyOperations(mockDoc, ops)
    expect(result.nodes['text-1']).toBeUndefined()
  })

  it('increments version', () => {
    let doc = mockDoc
    for (let i = 0; i < 5; i++) {
      doc = applyOperations(doc, [makeOp({ type: 'updateNode', payload: { text: `v${i}` } })])
    }
    expect(doc.version).toBe(6)
  })
})

describe('validateOp', () => {
  it('rejects edits to locked nodes', () => {
    const op = makeOp({ targetId: 'locked-1', type: 'updateNode', payload: { text: 'hacked' } })
    const result = validateOp(mockDoc, op, designSystem)
    expect(result.valid).toBe(false)
    expect(result.reason).toContain('locked')
  })

  it('allows setLocked on locked nodes', () => {
    const op = makeOp({ targetId: 'locked-1', type: 'setLocked', payload: { locked: false } })
    const result = validateOp(mockDoc, op, designSystem)
    expect(result.valid).toBe(true)
  })

  it('rejects fontSize below minimum', () => {
    const op = makeOp({ type: 'applyTextStyle', payload: { fontSize: 8 } })
    const result = validateOp(mockDoc, op, designSystem)
    expect(result.valid).toBe(false)
    expect(result.reason).toContain('fontSize')
  })

  it('accepts fontSize above minimum', () => {
    const op = makeOp({ type: 'applyTextStyle', payload: { fontSize: 24 } })
    const result = validateOp(mockDoc, op, designSystem)
    expect(result.valid).toBe(true)
  })

  it('rejects low contrast text color', () => {
    const op = makeOp({ type: 'applyTextStyle', payload: { color: '#111111' } })
    const result = validateOp(mockDoc, op, designSystem)
    expect(result.valid).toBe(false)
  })

  it('accepts high contrast text color', () => {
    const op = makeOp({ type: 'applyTextStyle', payload: { color: '#FFFFFF' } })
    const result = validateOp(mockDoc, op, designSystem)
    expect(result.valid).toBe(true)
  })

  it('rejects op on nonexistent node', () => {
    const op = makeOp({ targetId: 'ghost-node', type: 'updateNode', payload: {} })
    const result = validateOp(mockDoc, op, designSystem)
    expect(result.valid).toBe(false)
  })
})

describe('validateOps batch', () => {
  it('separates valid from invalid ops', () => {
    const ops: Operation[] = [
      makeOp({ type: 'updateNode', payload: { text: 'Valid' } }),
      makeOp({ targetId: 'locked-1', type: 'updateNode', payload: { text: 'Invalid' } }),
      makeOp({ type: 'applyTextStyle', payload: { fontSize: 6 } }),
    ]
    const { validOps, rejectedOps } = validateOps(mockDoc, ops, designSystem)
    expect(validOps).toHaveLength(1)
    expect(rejectedOps).toHaveLength(2)
  })
})
