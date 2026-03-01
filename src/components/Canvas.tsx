'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { Stage, Layer, Rect, Text, Group, Line } from 'react-konva'
import { useCanvasStore } from '../realtime/store'
import type { SceneNode } from '../model/types'

const SCALE = 0.32

const AGENT_HEX_COLORS: Record<string, string> = {
  CreativeDirector: '#FF6B9D',
  Layout: '#00D4FF',
  Type:  '#FFB800',
  BrandGuardian: '#00FF88',
  User: '#E8F4FF',
}

// Animated cursor — tweens toward target position
function useAnimatedCursors(rawCursors: { agentId: string; x: number; y: number; color: string; active: boolean }[]) {
  const [animCursors, setAnimCursors] = useState<typeof rawCursors>([])
  const frameRef = useRef<number>()
  const currentRef = useRef<Record<string, { x: number; y: number }>>({})

  useEffect(() => {
    const targetMap: Record<string, typeof rawCursors[0]> = {}
    rawCursors.forEach(c => { targetMap[c.agentId] = c })

    // Initialise new cursors instantly
    rawCursors.forEach(c => {
      if (!currentRef.current[c.agentId]) {
        currentRef.current[c.agentId] = { x: c.x, y: c.y }
      }
    })

    // Remove stale
    Object.keys(currentRef.current).forEach(id => {
      if (!targetMap[id]) delete currentRef.current[id]
    })

    const animate = () => {
      let needsUpdate = false
      const next: typeof rawCursors = []

      rawCursors.forEach(target => {
        const cur = currentRef.current[target.agentId] || { x: target.x, y: target.y }
        const dx = target.x - cur.x
        const dy = target.y - cur.y
        const lerp = 0.1 // smoothing factor
        const nx = cur.x + dx * lerp
        const ny = cur.y + dy * lerp
        currentRef.current[target.agentId] = { x: nx, y: ny }
        if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) needsUpdate = true
        next.push({ ...target, x: nx, y: ny })
      })

      setAnimCursors(next)
      if (needsUpdate) {
        frameRef.current = requestAnimationFrame(animate)
      }
    }

    frameRef.current = requestAnimationFrame(animate)
    return () => { if (frameRef.current) cancelAnimationFrame(frameRef.current) }
  }, [rawCursors])

  return animCursors
}

function RenderNode({ node, allNodes, selectedId, onSelect }: {
  node: SceneNode
  allNodes: Record<string, SceneNode>
  selectedId: string | null
  onSelect: (id: string) => void
}) {
  if (!node.visible) return null
  const isSelected = selectedId === node.id
  const children = (node.children || [])
    .map(id => allNodes[id])
    .filter(Boolean)
    .sort((a, b) => a.zIndex - b.zIndex)

  const onClick = useCallback((e: { cancelBubble: boolean }) => {
    e.cancelBubble = true
    onSelect(node.id)
  }, [node.id, onSelect])

  const commonProps = {
    x: node.x, y: node.y,
    opacity: node.opacity,
    rotation: node.rotation,
    onClick,
  }

  if (node.type === 'Frame' || node.type === 'Group') {
    return (
      <Group {...commonProps}
        clipX={node.clipChildren ? 0 : undefined}
        clipY={node.clipChildren ? 0 : undefined}
        clipWidth={node.clipChildren ? node.width : undefined}
        clipHeight={node.clipChildren ? node.height : undefined}
      >
        {children.map(child => (
          <RenderNode key={child.id} node={child} allNodes={allNodes} selectedId={selectedId} onSelect={onSelect} />
        ))}
      </Group>
    )
  }

  if (node.type === 'Rect') {
    return (
      <Rect {...commonProps}
        width={node.width} height={node.height}
        fill={node.style.fill || '#1E2A40'}
        stroke={isSelected ? '#00D4FF' : (node.style.stroke || 'transparent')}
        strokeWidth={isSelected ? 2 / SCALE : (node.style.strokeWidth || 0)}
      />
    )
  }

  if (node.type === 'Text') {
    const h = Math.max(node.height, (node.style.fontSize || 16) * 1.4)
    return (
      <>
        <Text {...commonProps}
          width={node.width}
          text={node.text || ''}
          fontSize={node.style.fontSize || 16}
          fontFamily={node.style.fontFamily || 'Inter'}
          fontStyle={node.style.fontWeight || 'normal'}
          fill={node.style.color || '#E8F4FF'}
          align={node.style.textAlign || 'left'}
        />
        {isSelected && (
          <Rect x={node.x} y={node.y} width={node.width} height={h}
            stroke="#00D4FF" strokeWidth={1.5 / SCALE}
            fill="rgba(0,212,255,0.05)" dash={[6 / SCALE, 3 / SCALE]}
            listening={false}
          />
        )}
        {node.locked && (
          <Text
            x={node.x + node.width - 28 / SCALE}
            y={node.y - 22 / SCALE}
            text="🔒" fontSize={13 / SCALE} listening={false} opacity={0.5}
          />
        )}
      </>
    )
  }

  if (node.type === 'Image') {
    return (
      <Rect {...commonProps}
        width={node.width} height={node.height}
        fill={node.style.fill || '#0C1A26'}
        stroke={isSelected ? '#00D4FF' : 'rgba(0,212,255,0.2)'}
        strokeWidth={isSelected ? 2 / SCALE : 1 / SCALE}
        dash={[10 / SCALE, 5 / SCALE]}
      />
    )
  }

  return null
}

export default function Canvas() {
  const { doc, selectedNodeId, selectNode, agentCursors } = useCanvasStore()
  const containerRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 900, h: 700 })
  const animCursors = useAnimatedCursors(agentCursors)

  useEffect(() => {
    const update = () => {
      if (containerRef.current) {
        setSize({ w: containerRef.current.offsetWidth, h: containerRef.current.offsetHeight })
      }
    }
    update()
    const ro = new ResizeObserver(update)
    if (containerRef.current) ro.observe(containerRef.current)
    return () => ro.disconnect()
  }, [])

  const frames = doc.frames.map(id => doc.nodes[id]).filter(Boolean)
  const PADDING = 60
  const GAP = 48

  let xOffset = PADDING
  const frameOffsets: number[] = []
  frames.forEach((frame) => {
    frameOffsets.push(xOffset)
    xOffset += frame.width * SCALE + GAP
  })
  const totalW = xOffset - GAP + PADDING
  const maxH = Math.max(...frames.map(f => f.height * SCALE), 400) + PADDING * 2

  const stageW = Math.max(size.w, totalW)
  const stageH = Math.max(size.h, maxH)

  return (
    <div
      ref={containerRef}
      className="canvas-grid"
      style={{ width: '100%', height: '100%', overflow: 'auto', position: 'relative' }}
    >
      <Stage
        width={stageW}
        height={stageH}
        onClick={() => selectNode(null)}
        style={{ cursor: 'default' }}
      >
        {/* Corner markers */}
        <Layer listening={false}>
          {frames.map((frame, i) => {
            const ox = frameOffsets[i]
            const oy = PADDING
            const fw = frame.width * SCALE
            const fh = frame.height * SCALE
            const T = 7
            const C = '#1E3A54'
            return [
              <Line key={`tl-h-${i}`} points={[ox, oy, ox + T, oy]} stroke={C} strokeWidth={1} />,
              <Line key={`tl-v-${i}`} points={[ox, oy, ox, oy + T]} stroke={C} strokeWidth={1} />,
              <Line key={`tr-h-${i}`} points={[ox + fw, oy, ox + fw - T, oy]} stroke={C} strokeWidth={1} />,
              <Line key={`tr-v-${i}`} points={[ox + fw, oy, ox + fw, oy + T]} stroke={C} strokeWidth={1} />,
              <Line key={`bl-h-${i}`} points={[ox, oy + fh, ox + T, oy + fh]} stroke={C} strokeWidth={1} />,
              <Line key={`bl-v-${i}`} points={[ox, oy + fh, ox, oy + fh - T]} stroke={C} strokeWidth={1} />,
              <Line key={`br-h-${i}`} points={[ox + fw, oy + fh, ox + fw - T, oy + fh]} stroke={C} strokeWidth={1} />,
              <Line key={`br-v-${i}`} points={[ox + fw, oy + fh, ox + fw, oy + fh - T]} stroke={C} strokeWidth={1} />,
            ]
          })}
        </Layer>

        {/* Frame shadows + content */}
        <Layer>
          {frames.map((frame, i) => {
            const ox = frameOffsets[i]
            const oy = PADDING
            const isFrameSelected = selectedNodeId === frame.id
            return (
              <Group key={frame.id} x={ox} y={oy}>
                {/* Shadow */}
                <Rect
                  x={4} y={4}
                  width={frame.width * SCALE}
                  height={frame.height * SCALE}
                  fill="rgba(0,0,0,0.55)"
                />
                {/* Scaled content */}
                <Group scaleX={SCALE} scaleY={SCALE}>
                  <RenderNode
                    node={frame}
                    allNodes={doc.nodes}
                    selectedId={selectedNodeId}
                    onSelect={selectNode}
                  />
                </Group>
                {/* Frame selection ring */}
                {isFrameSelected && (
                  <Rect
                    x={0} y={0}
                    width={frame.width * SCALE}
                    height={frame.height * SCALE}
                    stroke="#00D4FF"
                    strokeWidth={1.5}
                    fill="transparent"
                    listening={false}
                    dash={[5, 3]}
                  />
                )}
              </Group>
            )
          })}
        </Layer>

        {/* Agent cursors overlay */}
        <Layer listening={false}>
          {animCursors.filter(c => c.active).map(cursor => {
            const color = AGENT_HEX_COLORS[cursor.agentId] || '#fff'
            // Map cursor coords to stage space (assume cursor is in doc-space of first frame)
            const px = (frameOffsets[0] || PADDING) + cursor.x * SCALE
            const py = PADDING + cursor.y * SCALE

            return (
              <Group key={cursor.agentId} x={px} y={py}>
                {/* Outer glow ring */}
                <Rect x={-10} y={-10} width={20} height={20}
                  cornerRadius={10} fill="transparent"
                  stroke={color} strokeWidth={1} opacity={0.2} />
                {/* Middle ring */}
                <Rect x={-5} y={-5} width={10} height={10}
                  cornerRadius={5} fill="transparent"
                  stroke={color} strokeWidth={1} opacity={0.5} />
                {/* Core dot */}
                <Rect x={-3} y={-3} width={6} height={6}
                  cornerRadius={3} fill={color} opacity={0.95} />
                {/* Label pill */}
                <Rect x={8} y={-9}
                  width={cursor.agentId.length * 6 + 10} height={16}
                  fill={`${color}22`} cornerRadius={2}
                  stroke={color} strokeWidth={0.5} opacity={0.8} />
                <Text
                  x={12} y={-4}
                  text={cursor.agentId}
                  fontSize={8}
                  fontFamily="'JetBrains Mono', monospace"
                  fill={color}
                  letterSpacing={0.5}
                />
              </Group>
            )
          })}
        </Layer>
      </Stage>

      {/* Frame labels */}
      <div style={{
        position: 'absolute', bottom: 10, left: 0, right: 0,
        display: 'flex', justifyContent: 'center', gap: 32,
        pointerEvents: 'none',
      }}>
        {frames.map(frame => (
          <div key={frame.id} style={{
            fontFamily: 'var(--font-mono)', fontSize: 8,
            color: 'var(--text-ghost)', letterSpacing: '0.14em',
            textTransform: 'uppercase',
          }}>
            {frame.name} · {frame.width}×{frame.height}
          </div>
        ))}
      </div>
    </div>
  )
}
