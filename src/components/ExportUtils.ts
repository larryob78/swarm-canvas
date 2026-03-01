'use client'

import type { SceneDocument } from '../model/types'

export function exportJSON(doc: SceneDocument) {
  const json = JSON.stringify(doc, null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${doc.name.replace(/\s+/g, '-').toLowerCase()}-${Date.now()}.json`
  a.click()
  URL.revokeObjectURL(url)
}

export function exportPNG(doc: SceneDocument, frameId?: string) {
  const targetFrameId = frameId || doc.frames[0]
  const frame = doc.nodes[targetFrameId]
  if (!frame) return

  const scale = 1
  const canvas = document.createElement('canvas')
  canvas.width = frame.width * scale
  canvas.height = frame.height * scale
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.scale(scale, scale)

  // Draw background
  ctx.fillStyle = frame.style.fill || '#0B0F19'
  ctx.fillRect(0, 0, frame.width, frame.height)

  // Draw children sorted by zIndex
  const children = (frame.children || [])
    .map(id => doc.nodes[id])
    .filter(Boolean)
    .sort((a, b) => a.zIndex - b.zIndex)

  for (const node of children) {
    if (!node.visible) continue
    ctx.save()
    ctx.globalAlpha = node.opacity

    if (node.type === 'Rect') {
      ctx.fillStyle = node.style.fill || '#333'
      ctx.fillRect(node.x, node.y, node.width, node.height)
    } else if (node.type === 'Text') {
      ctx.fillStyle = node.style.color || '#fff'
      const fontSize = node.style.fontSize || 16
      const fontWeight = node.style.fontWeight || '400'
      const fontFamily = node.style.fontFamily || 'Inter'
      ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`
      ctx.textBaseline = 'top'
      ctx.textAlign = (node.style.textAlign as CanvasTextAlign) || 'left'
      const x = node.style.textAlign === 'center' ? node.x + node.width / 2
              : node.style.textAlign === 'right' ? node.x + node.width : node.x
      ctx.fillText(node.text || '', x, node.y)
    }
    ctx.restore()
  }

  canvas.toBlob(blob => {
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${doc.name.replace(/\s+/g, '-').toLowerCase()}-${Date.now()}.png`
    a.click()
    URL.revokeObjectURL(url)
  }, 'image/png')
}
