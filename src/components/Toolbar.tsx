'use client'

import { useCanvasStore } from '../realtime/store'
import { exportJSON, exportPNG } from './ExportUtils'
import { useCollabPresence } from './CollabInit'

export default function Toolbar() {
  const { doc, isRunningSwarm } = useCanvasStore()
  const { connectedCount, isConnected } = useCollabPresence()

  return (
    <div style={{
      height: 52, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '0 20px', background: 'var(--bg-panel)',
      borderBottom: '1px solid var(--border-mid)', position: 'relative', flexShrink: 0,
    }}>
      {/* Top accent line */}
      <div style={{ position:'absolute', top:0, left:0, right:0, height:1, background:'linear-gradient(90deg, transparent 0%, var(--accent-cyan-dim) 30%, var(--accent-cyan-dim) 70%, transparent 100%)', opacity:0.6 }} />

      {/* Left — Brand */}
      <div style={{ display:'flex', alignItems:'center', gap:16 }}>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <svg width="20" height="20" viewBox="0 0 24 24">
            <polygon points="12,2 20,7 20,17 12,22 4,17 4,7" fill="none" stroke="var(--accent-cyan)" strokeWidth="1.5"/>
            <polygon points="12,7 16.5,9.5 16.5,14.5 12,17 7.5,14.5 7.5,9.5" fill="var(--accent-cyan)" opacity="0.1"/>
            <circle cx="12" cy="12" r="2.5" fill="var(--accent-cyan)" opacity="0.9"/>
          </svg>
          <span style={{
            fontFamily: 'var(--font-display)', fontSize: 20,
            letterSpacing: '0.14em', color: 'var(--accent-cyan)',
            textShadow: '0 0 14px rgba(0,212,255,0.45)',
          }}>SWARM CANVAS</span>
        </div>

        <div style={{ width:1, height:18, background:'var(--border-bright)' }} />

        <div style={{ display:'flex', gap:12, fontFamily:'var(--font-mono)', fontSize:10, color:'var(--text-muted)', letterSpacing:'0.1em' }}>
          <span>{doc.name.toUpperCase()}</span>
          <span style={{ color:'var(--border-bright)' }}>·</span>
          <span>V{String(doc.version).padStart(4,'0')}</span>
          <span style={{ color:'var(--border-bright)' }}>·</span>
          <span>{doc.frames.length} FRAME{doc.frames.length!==1?'S':''}</span>
          <span style={{ color:'var(--border-bright)' }}>·</span>
          <span>{Object.keys(doc.nodes).length} NODES</span>
        </div>
      </div>

      {/* Right — Controls */}
      <div style={{ display:'flex', alignItems:'center', gap:8 }}>

        {/* Collab indicator */}
        <div style={{
          display:'flex', alignItems:'center', gap:6,
          padding:'4px 10px', borderRadius:2,
          border: `1px solid ${isConnected ? 'rgba(0,212,255,0.2)' : 'var(--border-dim)'}`,
          background: isConnected ? 'rgba(0,212,255,0.04)' : 'transparent',
          fontFamily:'var(--font-mono)', fontSize:9,
          color: isConnected ? 'var(--accent-cyan)' : 'var(--text-ghost)',
          letterSpacing:'0.1em',
        }}>
          <div style={{
            width:5, height:5, borderRadius:'50%',
            background: isConnected ? 'var(--accent-cyan)' : 'var(--text-ghost)',
          }} />
          {connectedCount} TAB{connectedCount !== 1 ? 'S' : ''}
        </div>

        {/* Swarm/LLM status */}
        <div style={{
          display:'flex', alignItems:'center', gap:6,
          padding:'4px 10px', borderRadius:2,
          border:`1px solid ${isRunningSwarm ? 'var(--accent-amber)' : 'var(--accent-green-dim)'}`,
          background: isRunningSwarm ? 'rgba(255,184,0,0.06)' : 'rgba(0,255,136,0.05)',
          fontFamily:'var(--font-mono)', fontSize:9,
          color: isRunningSwarm ? 'var(--accent-amber)' : 'var(--accent-green)',
          letterSpacing:'0.12em',
        }}>
          <div
            className={isRunningSwarm ? 'agent-pulse' : ''}
            style={{
              width:5, height:5, borderRadius:'50%',
              background: isRunningSwarm ? 'var(--accent-amber)' : 'var(--accent-green)',
              color: isRunningSwarm ? 'var(--accent-amber)' : 'var(--accent-green)',
              flexShrink: 0,
            }}
          />
          {isRunningSwarm ? 'SWARM ACTIVE' : 'MOCK_LLM :: ONLINE'}
        </div>

        <div style={{ width:1, height:18, background:'var(--border-bright)' }} />

        <button
          onClick={() => exportPNG(doc)}
          onMouseOver={e => { e.currentTarget.style.borderColor='var(--accent-cyan-dim)'; e.currentTarget.style.color='var(--accent-cyan)' }}
          onMouseOut={e => { e.currentTarget.style.borderColor='var(--border-mid)'; e.currentTarget.style.color='var(--text-secondary)' }}
          style={{ background:'transparent', border:'1px solid var(--border-mid)', color:'var(--text-secondary)', fontFamily:'var(--font-mono)', fontSize:9, letterSpacing:'0.1em', padding:'5px 12px', borderRadius:2, cursor:'pointer', transition:'all 0.15s' }}>
          ↓ PNG
        </button>
        <button
          onClick={() => exportJSON(doc)}
          onMouseOver={e => { e.currentTarget.style.borderColor='var(--accent-cyan-dim)'; e.currentTarget.style.color='var(--accent-cyan)' }}
          onMouseOut={e => { e.currentTarget.style.borderColor='var(--border-mid)'; e.currentTarget.style.color='var(--text-secondary)' }}
          style={{ background:'transparent', border:'1px solid var(--border-mid)', color:'var(--text-secondary)', fontFamily:'var(--font-mono)', fontSize:9, letterSpacing:'0.1em', padding:'5px 12px', borderRadius:2, cursor:'pointer', transition:'all 0.15s' }}>
          ↓ JSON
        </button>
      </div>
    </div>
  )
}
