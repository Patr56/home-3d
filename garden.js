import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {flagstones,run} from './flagstone.js'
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
  const workshop=[],grill=[],bath=[]
  const fork=[Math.max(19.55,(wood+art)/2),Math.min(24.5,step-2.15)]
  run(workshop,[[19.52,s.houseZ+6+s.apron+.32],[19.35,20.2],[19.51,21.98],fork])
  for(const u of [wood,art]){
    const end=step-.32
    run(workshop,[fork,[fork[0]+(u-fork[0])*.76,fork[1]+(end-fork[1])*.42],[u,end]],undefined,true)
  }
  run(grill,[[12.43,s.houseZ+7+s.apron+.32],[12.32,20.23],[12.43,21.13]])
  run(bath,[[east+.23,stair+.5],[survey.width-s.bath.streetGap-5-.27,stair+.5]])
  group('К мастерской').add(flagstones(workshop,311))
  group('К барбекю').add(flagstones(grill,472))
  group('К бане').add(flagstones(bath,617))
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
