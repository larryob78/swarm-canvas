import type { SceneDocument } from './types'
import type { Operation } from './ops'
import type { DesignSystem } from '../designSystem/default'

export interface ValidationResult {
  valid: boolean
  reason?: string
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  return result
    ? { r: parseInt(result[1], 16), g: parseInt(result[2], 16), b: parseInt(result[3], 16) }
    : null
}

function relativeLuminance(r: number, g: number, b: number): number {
  const sRGB = [r, g, b].map(v => {
    v /= 255
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * sRGB[0] + 0.7152 * sRGB[1] + 0.0722 * sRGB[2]
}

function contrastRatio(hex1: string, hex2: string): number {
  const c1 = hexToRgb(hex1)
  const c2 = hexToRgb(hex2)
  if (!c1 || !c2) return 21
  const l1 = relativeLuminance(c1.r, c1.g, c1.b)
  const l2 = relativeLuminance(c2.r, c2.g, c2.b)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

export function validateOp(doc: SceneDocument, op: Operation, ds: DesignSystem): ValidationResult {
  const node = doc.nodes[op.targetId]

  // Allow createNode without existing node
  if (op.type === 'createNode') return { valid: true }

  if (!node) {
    return { valid: false, reason: `Node ${op.targetId} not found` }
  }

  // Locked check
  if (node?.locked && op.type !== 'setLocked') {
    return { valid: false, reason: `Node ${op.targetId} is locked` }
  }

  if (op.type === 'applyTextStyle') {
    if (op.payload.fontSize !== undefined && op.payload.fontSize < ds.minFontSize) {
      return { valid: false, reason: `fontSize ${op.payload.fontSize} below minimum ${ds.minFontSize}` }
    }
    // Contrast check for body/caption text
    if (op.payload.color) {
      const bg = ds.colors.background
      const ratio = contrastRatio(op.payload.color, bg)
      if (ratio < 3.0) {
        return { valid: false, reason: `Contrast ratio ${ratio.toFixed(2)} too low (min 3.0)` }
      }
    }
  }

  if (op.type === 'moveNode') {
    // Find parent frame to check bounds
    const parentFrame = Object.values(doc.nodes).find(n =>
      n.type === 'Frame' && n.children?.includes(op.targetId)
    )
    if (parentFrame) {
      const clamped_x = Math.max(0, Math.min(op.payload.x, parentFrame.width - (node?.width || 0)))
      const clamped_y = Math.max(0, Math.min(op.payload.y, parentFrame.height - (node?.height || 0)))
      if (clamped_x !== op.payload.x || clamped_y !== op.payload.y) {
        // Allow but warn - clamp in apply
      }
    }
  }

  return { valid: true }
}

export function validateOps(doc: SceneDocument, ops: Operation[], ds: DesignSystem): {
  validOps: Operation[]
  rejectedOps: { op: Operation; reason: string }[]
} {
  const validOps: Operation[] = []
  const rejectedOps: { op: Operation; reason: string }[] = []

  for (const op of ops) {
    const result = validateOp(doc, op, ds)
    if (result.valid) {
      validOps.push(op)
    } else {
      rejectedOps.push({ op, reason: result.reason! })
    }
  }

  return { validOps, rejectedOps }
}
