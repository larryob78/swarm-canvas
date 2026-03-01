'use client'

import { useState, useRef } from 'react'
import { useCanvasStore } from '../realtime/store'
import { runSwarmVariants } from '../ai/orchestrator'
import type { SceneDocument } from '../model/types'
import { v4 as uuid } from 'uuid'

const TEMPLATES = [
  { id: 'desktop-hero' as const, label: 'Desktop Hero', size: '1440×900', aspect: '16:10' },
  { id: 'ig-story' as const, label: 'IG Story',      size: '1080×1920', aspect: '9:16' },
  { id: 'ig-square' as const, label: 'IG Square',    size: '1080×1080', aspect: '1:1' },
]

const AGENT_INFO = [
  { id: 'CreativeDirector', role: 'COPY · HEADLINES', color: '#FF6B9D' },
  { id: 'Layout',           role: 'POSITION · SIZE',  color: '#00D4FF' },
  { id: 'Type',             role: 'TYPOGRAPHY',       color: '#FFB800' },
  { id: 'BrandGuardian',    role: 'COLOR · LOCKS',    color: '#00FF88' },
]

function SectionHead({ label, sub }: { label: string; sub?: string }) {
  return (
    <div style={{ padding: '9px 14px 7px', borderBottom: '1px solid var(--border-dim)', position: 'relative' }}>
      <div style={{ position:'absolute', left:0, top:'50%', transform:'translateY(-50%)', width:2, height:'60%', background:'var(--accent-cyan-dim)', opacity:0.5 }} />
      <div style={{ fontFamily:'var(--font-mono)', fontSize:9, fontWeight:600, letterSpacing:'0.2em', color:'var(--text-muted)', textTransform:'uppercase' }}>{label}</div>
      {sub && <div style={{ fontFamily:'var(--font-mono)', fontSize:7.5, color:'var(--text-ghost)', marginTop:1, letterSpacing:'0.08em' }}>{sub}</div>}
    </div>
  )
}

export default function LeftPanel() {
  const { doc, loadTemplate, addLog, setDoc, setRunningSwarm, isRunningSwarm, setAgentCursors, activityLog, clearLog } = useCanvasStore()
  const [instruction, setInstruction] = useState('make this mobile, try 3 layouts, size for social')
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const abortRef = useRef(false)

  async function handleRunSwarm() {
    if (isRunningSwarm) return
    setRunningSwarm(true)
    clearLog()
    abortRef.current = false

    const agentIds = AGENT_INFO.map(a => a.id)

    const animateCursor = (agentId: string) => {
      setActiveAgentId(agentId)
      const frame = Object.values(doc.nodes).find(n => n.type === 'Frame')
      const fw = frame?.width || 1440
      const fh = frame?.height || 900
      setAgentCursors(agentIds.map(id => ({
        agentId: id,
        x: id === agentId ? 80 + Math.random() * (fw * 0.8) : 40,
        y: id === agentId ? 100 + Math.random() * (fh * 0.7) : 40,
        color: AGENT_INFO.find(a => a.id === id)?.color || '#fff',
        active: id === agentId,
      })))
    }

    try {
      const results = await runSwarmVariants(
        doc,
        instruction,
        3,
        (msg) => {
          addLog(msg)
          // Detect which agent is running and animate their cursor
          const matched = agentIds.find(id => msg.includes(id) && (msg.includes('running') || msg.includes('✓')))
          if (matched) animateCursor(matched)
        }
      )

      if (results.length > 0) {
        // Build merged doc: variant 1 becomes the base, append extra frames from 2 & 3
        let mergedDoc = results[0].doc

        for (let i = 1; i < results.length; i++) {
          const varDoc = results[i].doc
          const varFrameId = varDoc.frames[0]
          if (!varFrameId) continue

          // Offset frames horizontally so they sit side-by-side
          const prevFrames = mergedDoc.frames.map(id => mergedDoc.nodes[id]).filter(Boolean)
          const totalW = prevFrames.reduce((acc, f) => acc + f.width + 120, 0)

          // Shift all nodes in this variant's frame
          const newNodes = { ...mergedDoc.nodes }
          const shiftFrame = (nodeId: string, xOff: number) => {
            const node = varDoc.nodes[nodeId]
            if (!node) return
            newNodes[nodeId] = { ...node, x: node.x + xOff, name: `${node.name}` }
            if (node.children) node.children.forEach(cid => {
              const child = varDoc.nodes[cid]
              if (child) newNodes[cid] = child // children are relative to parent, no offset
            })
          }

          Object.values(varDoc.nodes).forEach(node => {
            if (!newNodes[node.id]) newNodes[node.id] = node
          })

          mergedDoc = {
            ...mergedDoc,
            nodes: newNodes,
            frames: [...mergedDoc.frames, varFrameId],
          }
        }

        setDoc(mergedDoc)
        addLog(`\n✓ ${results.length} variants visible on canvas`)
      }
    } catch (err) {
      addLog(`✗ SWARM ERROR: ${err}`)
    } finally {
      setRunningSwarm(false)
      setActiveAgentId(null)
      setTimeout(() => setAgentCursors([]), 3500)
    }
  }

  const logColor = (msg: string) => {
    if (msg.includes('✓') || msg.includes('COMPLETE') || msg.includes('variants visible')) return 'var(--accent-green)'
    if (msg.includes('✗') || msg.includes('ERROR') || msg.includes('REJECTED')) return 'var(--accent-red)'
    if (msg.includes('⚠') || msg.includes('QA:')) return 'var(--accent-amber)'
    if (msg.includes('▶') || msg.includes('LAUNCH') || msg.includes('SWARM')) return 'var(--accent-cyan)'
    if (msg.includes('──') || msg.includes('VARIANT')) return 'var(--text-secondary)'
    if (msg.startsWith('>')) return '#7AA8C8'
    return 'var(--text-muted)'
  }

  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100%', background:'var(--bg-panel)', borderRight:'1px solid var(--border-mid)', overflow:'hidden' }}>

      {/* Logo mark */}
      <div style={{ padding:'12px 14px 10px', borderBottom:'1px solid var(--border-dim)', display:'flex', alignItems:'center', gap:8 }}>
        <svg width="14" height="14" viewBox="0 0 24 24" style={{ flexShrink:0 }}>
          <polygon points="12,2 20,7 20,17 12,22 4,17 4,7" fill="none" stroke="var(--accent-cyan-dim)" strokeWidth="2"/>
        </svg>
        <span style={{ fontFamily:'var(--font-mono)', fontSize:8, letterSpacing:'0.2em', color:'var(--text-muted)', textTransform:'uppercase' }}>Control Panel</span>
      </div>

      {/* Templates */}
      <SectionHead label="Templates" sub="Load to canvas" />
      <div style={{ padding:'6px 10px 8px', borderBottom:'1px solid var(--border-dim)' }}>
        {TEMPLATES.map(t => (
          <button key={t.id} onClick={() => loadTemplate(t.id)}
            style={{ display:'flex', alignItems:'center', justifyContent:'space-between', width:'100%', padding:'6px 10px', marginBottom:3, background:'transparent', border:'1px solid var(--border-dim)', borderRadius:2, cursor:'pointer', transition:'all 0.15s', textAlign:'left' }}
            onMouseOver={e=>{e.currentTarget.style.background='rgba(0,212,255,0.04)';e.currentTarget.style.borderColor='var(--accent-cyan-dim)'}}
            onMouseOut={e=>{e.currentTarget.style.background='transparent';e.currentTarget.style.borderColor='var(--border-dim)'}}>
            <span style={{ fontFamily:'var(--font-mono)', fontSize:10, color:'var(--text-secondary)', letterSpacing:'0.06em' }}>{t.label.toUpperCase()}</span>
            <span style={{ fontFamily:'var(--font-mono)', fontSize:8, color:'var(--text-ghost)' }}>{t.size}</span>
          </button>
        ))}
      </div>

      {/* Design System Tokens */}
      <SectionHead label="Design System" sub="Alta brand tokens" />
      <div style={{ padding:'8px 12px', borderBottom:'1px solid var(--border-dim)' }}>
        <div style={{ display:'flex', gap:3, marginBottom:8, alignItems:'flex-end' }}>
          {[
            { c:'#020408', l:'BG' }, { c:'#E8F4FF', l:'TEXT' },
            { c:'#7AA8C8', l:'MUT' }, { c:'#00D4FF', l:'ACC' }, { c:'#FF3355', l:'DNG' },
          ].map(({ c, l }) => (
            <div key={c} style={{ flex:1, cursor:'default' }} title={c}>
              <div style={{ height:20, borderRadius:1, background:c, border:'1px solid rgba(255,255,255,0.06)', marginBottom:2 }} />
              <div style={{ fontFamily:'var(--font-mono)', fontSize:7, color:'var(--text-ghost)', textAlign:'center', letterSpacing:'0.06em' }}>{l}</div>
            </div>
          ))}
        </div>
        <div style={{ display:'flex', flexDirection:'column', gap:2 }}>
          {[{l:'H1',s:72,t:'Alta',w:'700'},{l:'H2',s:48,t:'Discover',w:'700'},{l:'BODY',s:18,t:'Crafted with passion',w:'400'}].map(t=>(
            <div key={t.l} style={{ display:'flex', alignItems:'baseline', gap:8 }}>
              <span style={{ fontFamily:'var(--font-mono)', fontSize:7.5, color:'var(--text-ghost)', width:26, flexShrink:0, letterSpacing:'0.1em' }}>{t.l}</span>
              <span style={{ color:'var(--text-secondary)', fontSize: Math.min(t.s*0.17,13), fontWeight:t.w, overflow:'hidden', whiteSpace:'nowrap', textOverflow:'ellipsis', fontFamily:'var(--font-body)' }}>{t.t}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Agents */}
      <SectionHead label="Swarm Agents" sub="4-agent system" />
      <div style={{ padding:'6px 10px 8px', borderBottom:'1px solid var(--border-dim)' }}>
        {AGENT_INFO.map(agent => {
          const isActive = activeAgentId === agent.id
          return (
            <div key={agent.id} style={{ display:'flex', alignItems:'center', gap:8, padding:'5px 8px', marginBottom:2, background:isActive?'rgba(0,212,255,0.04)':'transparent', border:`1px solid ${isActive?'var(--border-active)':'transparent'}`, borderRadius:2, transition:'all 0.2s' }}>
              <div className={isActive ? 'agent-pulse' : ''} style={{ width:6, height:6, borderRadius:'50%', background:agent.color, color:agent.color, flexShrink:0 }} />
              <div style={{ flex:1 }}>
                <div style={{ fontFamily:'var(--font-mono)', fontSize:9, color:isActive?'var(--text-primary)':'var(--text-secondary)', letterSpacing:'0.06em' }}>{agent.id}</div>
                <div style={{ fontFamily:'var(--font-mono)', fontSize:7.5, color:'var(--text-ghost)', letterSpacing:'0.1em' }}>{agent.role}</div>
              </div>
              {isActive && <span style={{ fontFamily:'var(--font-mono)', fontSize:7.5, color:'var(--accent-amber)', letterSpacing:'0.1em', animation:'blink 0.6s step-end infinite' }}>RUN</span>}
            </div>
          )
        })}
      </div>

      {/* Instruction box */}
      <SectionHead label="Instruction" sub="Natural language command" />
      <div style={{ padding:'8px 12px', borderBottom:'1px solid var(--border-dim)' }}>
        <textarea
          value={instruction}
          onChange={e => setInstruction(e.target.value)}
          rows={3}
          className="textarea-field"
          style={{ marginBottom:8, fontFamily:'var(--font-mono)', fontSize:10, lineHeight:1.6 }}
          placeholder="Describe what the swarm should do..."
        />
        <button onClick={handleRunSwarm} disabled={isRunningSwarm} style={{
          width:'100%', padding:'9px 0',
          background: isRunningSwarm ? 'rgba(255,184,0,0.08)' : 'rgba(0,212,255,0.07)',
          border:`1px solid ${isRunningSwarm?'var(--accent-amber)':'var(--accent-cyan-dim)'}`,
          color: isRunningSwarm ? 'var(--accent-amber)' : 'var(--accent-cyan)',
          fontFamily:'var(--font-mono)', fontSize:10, fontWeight:600,
          letterSpacing:'0.2em', textTransform:'uppercase', borderRadius:2,
          cursor: isRunningSwarm?'not-allowed':'pointer', transition:'all 0.15s',
        }}
        className={isRunningSwarm ? 'swarm-glow' : ''}
        onMouseOver={e=>{ if(!isRunningSwarm){ e.currentTarget.style.background='rgba(0,212,255,0.12)'; e.currentTarget.style.borderColor='var(--accent-cyan)' }}}
        onMouseOut={e=>{ if(!isRunningSwarm){ e.currentTarget.style.background='rgba(0,212,255,0.07)'; e.currentTarget.style.borderColor='var(--accent-cyan-dim)' }}}>
          {isRunningSwarm ? '⚡ SWARM RUNNING...' : '▶  LAUNCH SWARM'}
        </button>
      </div>

      {/* Activity Log */}
      <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden', minHeight:0 }}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'8px 14px 6px', borderBottom:'1px solid var(--border-dim)', flexShrink:0 }}>
          <span style={{ fontFamily:'var(--font-mono)', fontSize:9, fontWeight:600, letterSpacing:'0.18em', color:'var(--text-muted)', textTransform:'uppercase' }}>Activity Log</span>
          <button onClick={clearLog} style={{ background:'transparent', border:'none', color:'var(--text-ghost)', fontFamily:'var(--font-mono)', fontSize:8, cursor:'pointer', letterSpacing:'0.1em', padding:'2px 4px' }}
            onMouseOver={e=>e.currentTarget.style.color='var(--text-secondary)'}
            onMouseOut={e=>e.currentTarget.style.color='var(--text-ghost)'}>CLR</button>
        </div>
        <div style={{ flex:1, overflowY:'auto', padding:'6px 12px', display:'flex', flexDirection:'column', gap:1 }}>
          {activityLog.length === 0 ? (
            <div style={{ paddingTop:10, display:'flex', alignItems:'center', gap:4 }}>
              <span style={{ fontFamily:'var(--font-mono)', fontSize:9, color:'var(--text-ghost)' }}>_ AWAITING COMMAND</span>
              <span style={{ fontFamily:'var(--font-mono)', fontSize:9, color:'var(--accent-cyan)', animation:'blink 1s step-end infinite' }}>█</span>
            </div>
          ) : (
            [...activityLog].reverse().map(entry => (
              <div key={entry.id} style={{ fontFamily:'var(--font-mono)', fontSize:9, color: logColor(entry.message), lineHeight:1.5, whiteSpace:'pre-wrap', letterSpacing:'0.02em' }}>
                {entry.message}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
