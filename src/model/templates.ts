import type { SceneDocument, SceneNode } from './types'
import { v4 as uuid } from 'uuid'

function makeNode(overrides: Partial<SceneNode> & { id: string; type: SceneNode['type'] }): SceneNode {
  return {
    name: overrides.id,
    x: 0, y: 0,
    width: 100, height: 100,
    rotation: 0,
    opacity: 1,
    zIndex: 0,
    locked: false,
    visible: true,
    style: {},
    ...overrides,
  }
}

export function createTemplate(templateName: 'desktop-hero' | 'ig-story' | 'ig-square'): SceneDocument {
  const configs = {
    'desktop-hero': { width: 1440, height: 900, label: 'Desktop Hero' },
    'ig-story': { width: 1080, height: 1920, label: 'IG Story' },
    'ig-square': { width: 1080, height: 1080, label: 'IG Square' },
  }

  const cfg = configs[templateName]
  const frameId = uuid()
  const bgId = uuid()
  const headlineId = uuid()
  const sublineId = uuid()
  const ctaRectId = uuid()
  const ctaTextId = uuid()
  const logoId = uuid()

  const isStory = templateName === 'ig-story'
  const isSquare = templateName === 'ig-square'

  // Layout positions based on format
  const headlineY = isStory ? 800 : isSquare ? 300 : 250
  const headlineX = isStory ? 80 : isSquare ? 80 : 120
  const headlineW = isStory ? 920 : isSquare ? 920 : 700
  const fontSize = isStory ? 72 : isSquare ? 60 : 72
  const sublineY = headlineY + (isStory ? 100 : 90)
  const ctaY = sublineY + 80
  const logoY = isStory ? 200 : 60

  const nodes: Record<string, SceneNode> = {
    [frameId]: makeNode({
      id: frameId,
      type: 'Frame',
      name: cfg.label,
      width: cfg.width,
      height: cfg.height,
      clipChildren: true,
      style: { fill: '#0B0F19' },
      children: [bgId, headlineId, sublineId, ctaRectId, ctaTextId, logoId],
      zIndex: 0,
    }),
    [bgId]: makeNode({
      id: bgId,
      type: 'Rect',
      name: 'Background',
      x: 0, y: 0,
      width: cfg.width,
      height: cfg.height,
      style: { fill: '#0B0F19' },
      zIndex: 0,
    }),
    [headlineId]: makeNode({
      id: headlineId,
      type: 'Text',
      name: 'Headline',
      x: headlineX, y: headlineY,
      width: headlineW, height: fontSize * 2,
      text: 'Experience Alta',
      style: {
        fontFamily: 'Inter',
        fontSize,
        fontWeight: '700',
        color: '#FFFFFF',
        textAlign: 'left',
      },
      zIndex: 2,
    }),
    [sublineId]: makeNode({
      id: sublineId,
      type: 'Text',
      name: 'Subline',
      x: headlineX, y: sublineY,
      width: headlineW, height: 60,
      text: 'Where every dish tells a story',
      style: {
        fontFamily: 'Inter',
        fontSize: 24,
        fontWeight: '400',
        color: '#A7B0C0',
        textAlign: 'left',
      },
      zIndex: 2,
    }),
    [ctaRectId]: makeNode({
      id: ctaRectId,
      type: 'Rect',
      name: 'CTA Background',
      x: headlineX, y: ctaY,
      width: 220, height: 56,
      style: { fill: '#6EE7FF' },
      zIndex: 3,
    }),
    [ctaTextId]: makeNode({
      id: ctaTextId,
      type: 'Text',
      name: 'CTA Text',
      x: headlineX + 16, y: ctaY + 14,
      width: 188, height: 28,
      text: 'Book a Table',
      style: {
        fontFamily: 'Inter',
        fontSize: 18,
        fontWeight: '600',
        color: '#0B0F19',
        textAlign: 'center',
      },
      zIndex: 4,
    }),
    [logoId]: makeNode({
      id: logoId,
      type: 'Text',
      name: 'Logo',
      x: headlineX, y: logoY,
      width: 200, height: 60,
      text: 'ALTA',
      locked: true,
      style: {
        fontFamily: 'Inter',
        fontSize: 42,
        fontWeight: '800',
        color: '#6EE7FF',
        textAlign: 'left',
      },
      zIndex: 5,
    }),
  }

  return {
    id: uuid(),
    name: cfg.label,
    version: 1,
    frames: [frameId],
    nodes,
  }
}
