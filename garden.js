import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {settings as s} from './settings.js'
import {layoutSpec} from './workshop.js'
import {bathLayouts} from './bath-layouts.js'
import survey from './survey.json' with {type:'json'}

export function garden(layout,choice){
  const root=new T.Group()
  root.name='Проект двора'
  const {room,width,split,along}=layoutSpec(layout)
  const {entry,length}=bathLayouts[choice]
  const x=survey.width-s.cabins[0].setback-s.cabins[0].width-s.workshop.gap
  const z=survey.depth-s.workshop.setback
  const art=x-(along?split+.64:room-split-.64)
  const wood=x-(along?split/2:room+1)
  const step=z-width-(along?1.5:0)-.355
  const north=s.bath.northGap+(7-length)/2
  const stair=north+entry+.74+.72
  const [offset,w]=s.neighbour, east=offset+(w+s.pathWidth)/2
  function group(name){
    const g=new T.Group()
    g.name=name
    root.add(g)
    return g
  }
  const pieces=new Map()
  function part(c,geo){
    if(!pieces.has(c))pieces.set(c,[])
    pieces.get(c).push(geo)
  }
  function box(c,x,y,z,w,h,d){
    part(c,new T.BoxGeometry(w,h,d).translate(x,y,z))
  }
  function finish(g){
    for(const [color,geos] of pieces){
      const mesh=new T.Mesh(mergeGeometries(geos),new T.MeshStandardMaterial({color,roughness:.89}))
      mesh.castShadow=mesh.receiveShadow=true
      g.add(mesh)
    }
    pieces.clear()
  }
  function path(l,t,r,b){
    if(r<=l||b<=t)return
    box(0x918876,(l+r)/2,.016,(t+b)/2,r-l,.032,b-t)
    const m=Math.ceil((r-l)/.52),n=Math.ceil((b-t)/.52)
    const dx=(r-l)/m,dz=(b-t)/n
    for(let i=0;i<m;i++)for(let j=0;j<n;j++)
      box([0xc3b9a2,0xcec3ab,0xcac0af][(i+j*i+2*j)%3],l+(i+.5)*dx,.037,t+(j+.5)*dz,dx-.008,.012,dz-.008)
  }
  const lane=19.52, cross=24.32
  path(lane-.5,s.houseZ+6+s.apron,lane+.5,cross)
  path(Math.min(wood,art,lane)-.58,cross,Math.max(wood,art,lane)+.58,cross+1)
  for(const u of [wood,art])path(u-.54,cross+1,u+.54,step)
  finish(group('К мастерской'))
  path(11.9,s.houseZ+7+s.apron,12.95,21.45)
  finish(group('К барбекю'))
  path(east,stair,survey.width-s.bath.streetGap-5,stair+1)
  finish(group('К бане'))
  const routes=group('Схема сетей')
  routes.visible=false
  const branch=along?x-split-.57:x-room+split+.57
  const wet=north+(bathLayouts[choice].rooms[1][1]+bathLayouts[choice].rooms[1][3])/2
  function line(color,points){
    const material=new T.MeshBasicMaterial({color,depthTest:false,depthWrite:false})
    const parts=[]
    points.forEach(([u,v],i)=>{
      parts.push(new T.CylinderGeometry(.082,.082,.03,12).translate(u,.1,v))
      if(!i)return
      const [a,b]=points[i-1]
      parts.push(new T.BoxGeometry(Math.abs(u-a)||.067,.02,Math.abs(v-b)||.067).translate((u+a)/2,.1,(v+b)/2))
    })
    const obj=new T.Mesh(mergeGeometries(parts),material)
    obj.renderOrder=12
    routes.add(obj)
  }
  // Schematic centre lines only. No surveyed trench positions or elevations.
  for(const [color,d] of [[0x1684d1,0],[0xd47d10,.21],[0x9b467e,.42]]){
    const trunk=21.14+d
    const houseZ=14.1+d
    if(d!==.42)line(color,[[14.78,houseZ],[trunk,houseZ]])
    line(color,[[branch+d,z-.43],[branch+d,23.1+d],[trunk,23.1+d],[trunk,wet+d],[28.93,wet+d]])
    if(d===.42)line(color,[[28.93,wet+d],[28.93,1.9],[28.6,1.9]])
    if(d===.21)line(color,[[trunk,11.21],[23.82,11.21],[23.82,11.725]])
  }
  return root
}
