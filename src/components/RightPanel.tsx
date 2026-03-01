'use client'

import { useCanvasStore } from '../realtime/store'
import type { SceneNode } from '../model/types'

function PropRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:3, marginBottom:10 }}>
      <label style={{ fontFamily:'var(--font-mono)', fontSize:8, letterSpacing:'0.16em', textTransform:'uppercase', color:'var(--text-ghost)' }}>{label}</label>
      {children}
    </div>
  )
}

function NumInput({ value, onChange, label }: { value: number; onChange: (v: number) => void; label?: string }) {
  return (
    <div style={{ display:'flex', gap:1, alignItems:'center' }}>
      {label && <span style={{ fontFamily:'var(--font-mono)', fontSize:8, color:'var(--text-ghost)', width:10, flexShrink:0 }}>{label}</span>}
      <input type="number" value={Math.round(value)}
        onChange={e => onChange(Number(e.target.value))}
        className="input-field"
        style={{ textAlign:'center' }}
      />
    </div>
  )
}

function ColorInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div style={{ display:'flex', gap:6, alignItems:'center' }}>
      <input type="color" value={value || '#000000'} onChange={e => onChange(e.target.value)}
        style={{ width:28, height:24, border:'1px solid var(--border-mid)', background:'none', borderRadius:2, cursor:'pointer', padding:2 }} />
      <input type="text" value={value || ''} onChange={e => onChange(e.target.value)}
        className="input-field" style={{ flex:1, fontFamily:'var(--font-mono)', fontSize:10 }} />
    </div>
  )
}

function SectionHead({ label }: { label: string }) {
  return (
    <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:8, marginTop:4 }}>
      <div style={{ height:1, flex:1, background:'var(--border-dim)' }} />
      <span style={{ fontFamily:'var(--font-mono)', fontSize:8, letterSpacing:'0.18em', textTransform:'uppercase', color:'var(--text-ghost)' }}>{label}</span>
      <div style={{ height:1, flex:1, background:'var(--border-dim)' }} />
    </div>
  )
}

export default function RightPanel() {
  const { doc, selectedNodeId, updateNodeFromEditor } = useCanvasStore()
  const node = selectedNodeId ? doc.nodes[selectedNodeId] : null

  if (!node) {
    return (
      <div style={{ height:'100%', background:'var(--bg-panel)', borderLeft:'1px solid var(--border-mid)', display:'flex', flexDirection:'column' }}>
        <div style={{ padding:'10px 16px 8px', borderBottom:'1px solid var(--border-dim)' }}>
          <div style={{ fontFamily:'var(--font-mono)', fontSize:9, fontWeight:600, letterSpacing:'0.2em', color:'var(--text-muted)', textTransform:'uppercase' }}>Properties</div>
        </div>
        <div style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:12, padding:24 }}>
          {/* Schematic empty state */}
          <svg width="48" height="48" viewBox="0 0 48 48" style={{ opacity:0.15 }}>
            <rect x="8" y="8" width="32" height="32" fill="none" stroke="var(--accent-cyan)" strokeWidth="1" strokeDasharray="4 2"/>
            <line x1="8" y1="8" x2="4" y2="4" stroke="var(--accent-cyan)" strokeWidth="1"/>
            <line x1="40" y1="8" x2="44" y2="4" stroke="var(--accent-cyan)" strokeWidth="1"/>
            <line x1="8" y1="40" x2="4" y2="44" stroke="var(--accent-cyan)" strokeWidth="1"/>
            <line x1="40" y1="40" x2="44" y2="44" stroke="var(--accent-cyan)" strokeWidth="1"/>
            <circle cx="24" cy="24" r="4" fill="none" stroke="var(--accent-cyan)" strokeWidth="1"/>
          </svg>
          <div style={{ fontFamily:'var(--font-mono)', fontSize:9, color:'var(--text-ghost)', textAlign:'center', letterSpacing:'0.1em', lineHeight:1.8 }}>
            SELECT A NODE<br/>TO INSPECT
          </div>
        </div>
      </div>
    )
  }

  const update = (changes: Partial<SceneNode>) => updateNodeFromEditor(node.id, changes)
  const updateStyle = (changes: Record<string, unknown>) => update({ style: { ...node.style, ...changes } } as Partial<SceneNode>)

  const typeColor: Record<string, string> = {
    Frame: 'var(--accent-cyan)', Text: 'var(--agent-type)',
    Rect: 'var(--accent-green)', Image: 'var(--agent-cd)', Group: 'var(--text-secondary)'
  }

  return (
    <div style={{ height:'100%', background:'var(--bg-panel)', borderLeft:'1px solid var(--border-mid)', display:'flex', flexDirection:'column', overflow:'hidden' }}>
      {/* Node header */}
      <div style={{ padding:'10px 14px', borderBottom:'1px solid var(--border-mid)', flexShrink:0 }}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:4 }}>
          <span style={{ fontFamily:'var(--font-mono)', fontSize:10, color:'var(--text-primary)', fontWeight:500 }}>{node.name}</span>
          <span style={{ fontFamily:'var(--font-mono)', fontSize:8, padding:'2px 6px', border:'1px solid', borderColor: typeColor[node.type] || 'var(--border-mid)', color: typeColor[node.type] || 'var(--text-muted)', borderRadius:2, letterSpacing:'0.1em' }}>{node.type.toUpperCase()}</span>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:6 }}>
          <span style={{ fontFamily:'var(--font-mono)', fontSize:8, color:'var(--text-ghost)', letterSpacing:'0.08em' }}>{node.id.slice(0,8)}...</span>
          {node.locked && <span style={{ fontFamily:'var(--font-mono)', fontSize:8, color:'var(--accent-red)', letterSpacing:'0.1em' }}>🔒 LOCKED</span>}
        </div>
      </div>

      {/* Properties scroll area */}
      <div style={{ flex:1, overflowY:'auto', padding:'12px 14px' }}>
        <SectionHead label="Transform" />

        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:4, marginBottom:10 }}>
          <NumInput label="X" value={node.x} onChange={v=>update({x:v})} />
          <NumInput label="Y" value={node.y} onChange={v=>update({y:v})} />
          <NumInput label="W" value={node.width} onChange={v=>update({width:v})} />
          <NumInput label="H" value={node.height} onChange={v=>update({height:v})} />
        </div>

        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:4, marginBottom:10 }}>
          <PropRow label="Rotation">
            <input type="number" value={Math.round(node.rotation)} onChange={e=>update({rotation:Number(e.target.value)})} className="input-field" />
          </PropRow>
          <PropRow label="Opacity">
            <input type="number" value={node.opacity} step={0.05} min={0} max={1} onChange={e=>update({opacity:Number(e.target.value)})} className="input-field" />
          </PropRow>
        </div>

        {node.type === 'Text' && <>
          <SectionHead label="Typography" />
          <PropRow label="Content">
            <textarea value={node.text||''} onChange={e=>update({text:e.target.value})} rows={3} className="textarea-field" />
          </PropRow>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:4, marginBottom:4 }}>
            <PropRow label="Size">
              <input type="number" value={node.style.fontSize||16} onChange={e=>updateStyle({fontSize:Number(e.target.value)})} className="input-field" />
            </PropRow>
            <PropRow label="Weight">
              <select value={node.style.fontWeight||'400'} onChange={e=>updateStyle({fontWeight:e.target.value})} className="input-field" style={{cursor:'pointer'}}>
                <option value="300">Light 300</option>
                <option value="400">Regular 400</option>
                <option value="500">Medium 500</option>
                <option value="600">Semi 600</option>
                <option value="700">Bold 700</option>
                <option value="800">Black 800</option>
              </select>
            </PropRow>
          </div>
          <PropRow label="Family">
            <input type="text" value={node.style.fontFamily||'Inter'} onChange={e=>updateStyle({fontFamily:e.target.value})} className="input-field" />
          </PropRow>
          <PropRow label="Align">
            <div style={{ display:'flex', gap:3 }}>
              {(['left','center','right'] as const).map(a => (
                <button key={a} onClick={()=>updateStyle({textAlign:a})} style={{ flex:1, padding:'5px 0', background:node.style.textAlign===a?'rgba(0,212,255,0.12)':'transparent', border:`1px solid ${node.style.textAlign===a?'var(--accent-cyan-dim)':'var(--border-dim)'}`, color:node.style.textAlign===a?'var(--accent-cyan)':'var(--text-ghost)', fontFamily:'var(--font-mono)', fontSize:8, borderRadius:2, cursor:'pointer', letterSpacing:'0.06em' }}>{a.toUpperCase()}</button>
              ))}
            </div>
          </PropRow>
          <PropRow label="Color">
            <ColorInput value={node.style.color||'#ffffff'} onChange={v=>updateStyle({color:v})} />
          </PropRow>
        </>}

        {(node.type==='Rect'||node.type==='Frame') && <>
          <SectionHead label="Appearance" />
          <PropRow label="Fill">
            <ColorInput value={node.style.fill||'#000000'} onChange={v=>updateStyle({fill:v})} />
          </PropRow>
          <PropRow label="Stroke">
            <ColorInput value={node.style.stroke||'transparent'} onChange={v=>updateStyle({stroke:v})} />
          </PropRow>
        </>}

        <SectionHead label="Layer" />
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:4 }}>
          <PropRow label="Z-Index">
            <input type="number" value={node.zIndex} onChange={e=>update({zIndex:Number(e.target.value)})} className="input-field" />
          </PropRow>
          <PropRow label="Visible">
            <select value={node.visible?'yes':'no'} onChange={e=>update({visible:e.target.value==='yes'})} className="input-field" style={{cursor:'pointer'}}>
              <option value="yes">Visible</option>
              <option value="no">Hidden</option>
            </select>
          </PropRow>
        </div>

        <div style={{ display:'flex', alignItems:'center', gap:8, marginTop:4, padding:'8px', background:node.locked?'rgba(255,51,85,0.06)':'transparent', border:`1px solid ${node.locked?'var(--accent-red)':'var(--border-dim)'}`, borderRadius:2, cursor:'pointer', transition:'all 0.15s' }}
          onClick={()=>update({locked:!node.locked})}>
          <span style={{ fontSize:12 }}>{node.locked?'🔒':'🔓'}</span>
          <span style={{ fontFamily:'var(--font-mono)', fontSize:9, color:node.locked?'var(--accent-red)':'var(--text-muted)', letterSpacing:'0.1em' }}>{node.locked?'LOCKED — AGENTS BLOCKED':'UNLOCKED'}</span>
        </div>
      </div>
    </div>
  )
}
