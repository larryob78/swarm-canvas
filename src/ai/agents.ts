import type { SceneDocument } from '../model/types'
import type { AgentResponse, Operation } from '../model/ops'
import { v4 as uuid } from 'uuid'

function op(type: Operation['type'], agentId: string, targetId: string, payload: Record<string, unknown>): Operation {
  return { opId: uuid(), agentId: agentId as Operation['agentId'], timestamp: Date.now(), targetId, type, payload } as Operation
}

function findByName(doc: SceneDocument, name: string): string | undefined {
  return Object.values(doc.nodes).find(n => n.name === name)?.id
}

const HEADLINES = [
  'Taste the Extraordinary',
  'Crafted with Passion',
  'Dine Above the Rest',
  'Where Every Dish Tells a Story',
  'An Experience Beyond Food',
  'Elevated. Refined. Unforgettable.',
]

const SUBLINES = [
  'Alta — where flavours come alive every evening',
  'Reserve your table and discover something new',
  'Award-winning cuisine in the heart of Dublin',
  'From farm to fork — the Alta promise',
  'Fine dining that moves with the seasons',
]

export const CreativeDirectorAgent = {
  id: 'CreativeDirector' as const,
  async run(doc: SceneDocument, task: string, seed = 0): Promise<AgentResponse> {
    const ops: Operation[] = []
    const headlineId = findByName(doc, 'Headline')
    const sublineId = findByName(doc, 'Subline')
    const ctaTextId = findByName(doc, 'CTA Text')

    const h = HEADLINES[seed % HEADLINES.length]
    const s = SUBLINES[seed % SUBLINES.length]
    const ctas = ['Book a Table', 'Reserve Now', 'Discover Alta']

    if (headlineId) ops.push(op('updateNode', 'CreativeDirector', headlineId, { text: h }))
    if (sublineId) ops.push(op('updateNode', 'CreativeDirector', sublineId, { text: s }))
    if (ctaTextId) ops.push(op('updateNode', 'CreativeDirector', ctaTextId, { text: ctas[seed % 3] }))

    const target = headlineId ? doc.nodes[headlineId] : null
    return {
      agentId: 'CreativeDirector',
      cursor: { x: (target?.x || 200) + 50, y: target?.y || 300 },
      ops,
      notes: [`Variant ${seed + 1}: "${h}"`],
    }
  }
}

export const LayoutAgent = {
  id: 'Layout' as const,
  async run(doc: SceneDocument, task: string, seed = 0): Promise<AgentResponse> {
    const ops: Operation[] = []
    const frame = Object.values(doc.nodes).find(n => n.type === 'Frame')
    if (!frame) return { agentId: 'Layout', cursor: { x: 0, y: 0 }, ops: [], notes: [] }

    const isVertical = frame.height > frame.width
    const fw = frame.width
    const fh = frame.height

    // 3 distinct layout strategies
    const layouts = [
      // Layout 0: Bottom-left headline, logo top
      {
        headline: { x: isVertical ? 80 : 120, y: isVertical ? fh * 0.45 : fh * 0.3, w: fw - (isVertical ? 160 : 240), h: 140 },
        subline:  { x: isVertical ? 80 : 120, y: isVertical ? fh * 0.45 + 150 : fh * 0.3 + 140 },
        cta:      { x: isVertical ? 80 : 120, y: isVertical ? fh * 0.45 + 240 : fh * 0.3 + 220 },
        ctaTxt:   { x: isVertical ? 96 : 136, y: isVertical ? fh * 0.45 + 254 : fh * 0.3 + 234 },
        logo:     { x: isVertical ? 80 : 120, y: isVertical ? 120 : 60 },
      },
      // Layout 1: Centered, larger type
      {
        headline: { x: fw * 0.1, y: isVertical ? fh * 0.38 : fh * 0.25, w: fw * 0.8, h: 160 },
        subline:  { x: fw * 0.1, y: isVertical ? fh * 0.38 + 170 : fh * 0.25 + 160 },
        cta:      { x: fw * 0.35, y: isVertical ? fh * 0.38 + 260 : fh * 0.25 + 240 },
        ctaTxt:   { x: fw * 0.35 + 16, y: isVertical ? fh * 0.38 + 274 : fh * 0.25 + 254 },
        logo:     { x: fw * 0.1, y: isVertical ? 100 : 50 },
      },
      // Layout 2: Right-aligned
      {
        headline: { x: fw * 0.5, y: isVertical ? fh * 0.5 : fh * 0.35, w: fw * 0.45, h: 140 },
        subline:  { x: fw * 0.5, y: isVertical ? fh * 0.5 + 150 : fh * 0.35 + 140 },
        cta:      { x: fw * 0.5, y: isVertical ? fh * 0.5 + 240 : fh * 0.35 + 220 },
        ctaTxt:   { x: fw * 0.5 + 16, y: isVertical ? fh * 0.5 + 254 : fh * 0.35 + 234 },
        logo:     { x: fw - 300, y: isVertical ? 120 : 60 },
      },
    ]

    const layout = layouts[seed % 3]
    const headlineId = findByName(doc, 'Headline')
    const sublineId  = findByName(doc, 'Subline')
    const ctaRectId  = findByName(doc, 'CTA Background')
    const ctaTextId  = findByName(doc, 'CTA Text')
    const logoId     = findByName(doc, 'Logo')

    if (headlineId) {
      ops.push(op('moveNode', 'Layout', headlineId, { x: layout.headline.x, y: layout.headline.y }))
      ops.push(op('resizeNode', 'Layout', headlineId, { width: layout.headline.w, height: layout.headline.h }))
    }
    if (sublineId) ops.push(op('moveNode', 'Layout', sublineId, { x: layout.subline.x, y: layout.subline.y }))
    if (ctaRectId) ops.push(op('moveNode', 'Layout', ctaRectId, { x: layout.cta.x, y: layout.cta.y }))
    if (ctaTextId) ops.push(op('moveNode', 'Layout', ctaTextId, { x: layout.ctaTxt.x, y: layout.ctaTxt.y }))
    if (logoId && !doc.nodes[logoId]?.locked) ops.push(op('moveNode', 'Layout', logoId, { x: layout.logo.x, y: layout.logo.y }))

    return {
      agentId: 'Layout',
      cursor: { x: fw / 2, y: fh / 2 },
      ops,
      notes: [`Applied layout strategy ${seed % 3}`],
    }
  }
}

export const TypeAgent = {
  id: 'Type' as const,
  async run(doc: SceneDocument, task: string, seed = 0): Promise<AgentResponse> {
    const ops: Operation[] = []
    const frame = Object.values(doc.nodes).find(n => n.type === 'Frame')
    const isSmall = frame && (frame.width < 800 || frame.height > frame.width * 1.5)

    const typeSets = [
      { headlineSize: isSmall ? 56 : 72, sublineSize: 22, weight: '700' },
      { headlineSize: isSmall ? 48 : 64, sublineSize: 24, weight: '800' },
      { headlineSize: isSmall ? 64 : 80, sublineSize: 20, weight: '600' },
    ]
    const ts = typeSets[seed % 3]

    const headlineId = findByName(doc, 'Headline')
    const sublineId  = findByName(doc, 'Subline')
    const ctaTextId  = findByName(doc, 'CTA Text')

    if (headlineId) ops.push(op('applyTextStyle', 'Type', headlineId, { fontSize: ts.headlineSize, fontWeight: ts.weight, fontFamily: 'Inter' }))
    if (sublineId) ops.push(op('applyTextStyle', 'Type', sublineId, { fontSize: ts.sublineSize, fontWeight: '400', fontFamily: 'Inter' }))
    if (ctaTextId) ops.push(op('applyTextStyle', 'Type', ctaTextId, { fontSize: 16, fontWeight: '600' }))

    return {
      agentId: 'Type',
      cursor: { x: 300, y: 400 },
      ops,
      notes: [`Typography set: H=${ts.headlineSize}px ${ts.weight}`],
    }
  }
}

export const BrandGuardianAgent = {
  id: 'BrandGuardian' as const,
  async run(doc: SceneDocument, task: string, seed = 0): Promise<AgentResponse> {
    const ops: Operation[] = []

    // Variant accent colors — all on-brand
    const accentSets = [
      { cta: '#00D4FF', ctaText: '#020408' },  // cyan
      { cta: '#E8F4FF', ctaText: '#020408' },  // white
      { cta: '#00FF88', ctaText: '#020408' },  // green
    ]
    const accent = accentSets[seed % 3]

    const ctaRectId = findByName(doc, 'CTA Background')
    const headlineId = findByName(doc, 'Headline')
    const sublineId  = findByName(doc, 'Subline')
    const ctaTextId  = findByName(doc, 'CTA Text')

    if (ctaRectId && !doc.nodes[ctaRectId]?.locked) ops.push(op('setFill', 'BrandGuardian', ctaRectId, { fill: accent.cta }))
    if (ctaTextId && !doc.nodes[ctaTextId]?.locked) ops.push(op('applyTextStyle', 'BrandGuardian', ctaTextId, { color: accent.ctaText }))
    if (headlineId && !doc.nodes[headlineId]?.locked) ops.push(op('applyTextStyle', 'BrandGuardian', headlineId, { color: '#E8F4FF' }))
    if (sublineId && !doc.nodes[sublineId]?.locked) ops.push(op('applyTextStyle', 'BrandGuardian', sublineId, { color: '#7AA8C8' }))

    return {
      agentId: 'BrandGuardian',
      cursor: { x: 100, y: 80 },
      ops,
      notes: [`Brand variant: CTA accent ${accent.cta}`],
    }
  }
}

export function qaValidator(doc: SceneDocument): { passed: boolean; issues: string[] } {
  const issues: string[] = []
  Object.values(doc.nodes).forEach(node => {
    if (node.type === 'Text' && node.style.fontSize && node.style.fontSize < 12) {
      issues.push(`"${node.name}" fontSize ${node.style.fontSize} below minimum 12`)
    }
    if (node.x < -50 || node.y < -50) {
      issues.push(`"${node.name}" has out-of-bounds position (${Math.round(node.x)}, ${Math.round(node.y)})`)
    }
  })
  return { passed: issues.length === 0, issues }
}
