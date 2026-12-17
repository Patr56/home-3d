import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Optional study, in site coordinates.
export function barbecue(){
  const root=new T.Group()
  root.name='Барбекю'
  root.visible=false
  const parts=new Map()
  const iron=0x393638
  function part(c,g,x,y,z){
    if(!parts.has(c))parts.set(c,[])
    parts.get(c).push(g.translate(x,y,z))
  }
  function box(c,x,y,z,w,h,d){
    part(c,new T.BoxGeometry(w,h,d),x,y,z)
  }
  function disk(c,x,y,z,r,h){
    part(c,new T.CylinderGeometry(r,r,h,40),x,y,z)
  }
  function batch(name,x,z,parent=root){
    const group=new T.Group()
    group.name=name
    group.position.set(x,0,z)
    for(const [color,pieces] of parts){
      const mesh=new T.Mesh(mergeGeometries(pieces),new T.MeshStandardMaterial({color,roughness:.72}))
      mesh.castShadow=mesh.receiveShadow=true
      group.add(mesh)
    }
    parts.clear()
    parent.add(group)
    return group
  }
  const padX=11.03
  box(0x817d76,0,.026,0,5.2,.052,7)
  const stone=[0xbab5a8,0xb7b2a7,0xbdb9b0,0xbab6b0]
  for(let i=0;i<10;i++)for(let j=0;j<14;j++)
    box(stone[(i*31+j*17+i*j)%4],(i-4.5)*.52,.057,(j-6.5)*.5,.515,.018,.495)
  const pad=batch('Площадка для готовки',padX,24.95)
  // Freestanding charcoal grill with metal shelves, grate and ash pan.
  for(const s of [-1,1]){
    box(iron,s*.23,.87,0,.028,.206,.92)
    box(iron,0,.87,s*.45,.45,.206,.032)
    box(0x777470,0,.922,s*.595,.46,.033,.26)
    for(const k of [-1,1])box(iron,s*.193,.43,k*.398,.042,.73,.042)
  }
  box(iron,0,.245,0,.42,.039,.84)
  box(iron,0,.775,0,.47,.029,.92)
  box(0x514b49,0,.852,0,.426,.11,.844)
  for(let i=0;i<15;i++)box(0xb7b2ab,0,.978,(i-7)*.057,.469,.015,.013)
  batch('Мангал',0,-.70,pad)
  // Clay body with a removable cap and dark forged rings.
  disk(iron,0,.119,0,.278,.11)
  const profile=[[.19,.17],[.24,.21],[.302,.35],[.318,.54],[.292,.73],[.22,.866],[.175,.89],[.17,.944]]
  part(0xd19a6c,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),48),0,0,0)
  for(const [r,y] of [[.25,.236],[.32,.53],[.273,.784],[.181,.932]])disk(iron,0,y,0,r,.032)
  part(0xe4b687,new T.CylinderGeometry(.085,.182,.123,40),0,1.003,0)
  disk(iron,0,1.09,0,.048,.075)
  box(iron,.29,.37,0,.058,.17,.15)
  batch('Тандыр',0,1,pad)
  return root
}
