'use client'

import dynamic from 'next/dynamic'
import Toolbar from '@/src/components/Toolbar'
import LeftPanel from '@/src/components/LeftPanel'
import RightPanel from '@/src/components/RightPanel'

const Canvas = dynamic(() => import('@/src/components/Canvas'), {
  ssr: false,
  loading: () => (
    <div style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', background:'var(--bg-void)' }}>
      <div style={{ fontFamily:'var(--font-mono)', fontSize:9, color:'var(--text-muted)', letterSpacing:'0.2em' }}>LOADING CANVAS...</div>
    </div>
  )
})

export default function Home() {
  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100vh', overflow:'hidden', background:'var(--bg-void)' }}>
      <Toolbar />
      <div style={{ display:'flex', flex:1, overflow:'hidden', minHeight:0 }}>
        <div style={{ width:260, flexShrink:0, overflow:'hidden' }}>
          <LeftPanel />
        </div>
        <div style={{ flex:1, overflow:'hidden', minWidth:0 }}>
          <Canvas />
        </div>
        <div style={{ width:242, flexShrink:0, overflow:'hidden' }}>
          <RightPanel />
        </div>
      </div>
    </div>
  )
}
