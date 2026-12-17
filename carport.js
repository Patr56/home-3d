import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {houseDefaults} from './house.js'

// A visual study. X follows the driveway, Z crosses it towards the ramp.
// Overhang is the horizontal extension beyond the measured rectangle on each side.
export function carport({width,depth,clearance,overhang=0},slope) {
  const root=new T.Group()
  root.name='Навес'
  const a=depth/2,b=width/2
  const postX=a-.32, rows=[-b-.15,b-.25]
  const frame=0x38383c, web=0x514f50, plate=0x605e5c, footing=0x999389
  const {roof,trim}=houseDefaults
  const parts=new Map()
  function bar(color,x,y,z,l,h,w,angle=0) {
    if(!parts.has(color))parts.set(color,[])
    parts.get(color).push(new T.BoxGeometry(l,h,w).rotateX(angle).translate(x,y,z))
  }
  function finish(name) {
    const group=new T.Group()
    group.name=name
    for(const [color,pieces] of parts) {
      const material=new T.MeshStandardMaterial({color,roughness:.65,metalness:color===footing?0:.26})
      const mesh=new T.Mesh(mergeGeometries(pieces),material)
      mesh.castShadow=mesh.receiveShadow=true
      group.add(mesh)
    }
    parts.clear()
    root.add(group)
  }
  const chord=clearance+.19
  const top=z=>chord+.15+slope*(b-Math.abs(z))
  for(const z of rows) {
    bar(frame,0,clearance+.07,z,2*postX+.12,.14,.12)
    for(const x of [-postX,0,postX]) {
      bar(footing,x,.045,z,.25,.09,.25)
      bar(plate,x,.102,z,.21,.024,.21)
      bar(frame,x,(.114+clearance-.02)/2,z,.12,clearance-.134,.12)
      bar(plate,x,clearance-.01,z,.19,.02,.15)
      for(const dx of [-.08,.08])for(const dz of [-.08,.08])
        bar(plate,x+dx,.123,z+dz,.023,.018,.023)
    }
  }
  finish('Стойки и продольные балки')
  // Each pair of posts supports one open gable truss.
  for(const x of [-postX,0,postX]) {
    function beam(c,y1,z1,y2,z2,w,h=w) {
      bar(c,x,(y1+y2)/2,(z1+z2)/2,w,h,Math.hypot(y2-y1,z2-z1),-Math.atan2(y2-y1,z2-z1))
    }
    // The bottom chord reaches the supports just outside the path on the lawn.
    const left=rows[0]-.06,right=b-.04
    bar(frame,x,chord,(left+right)/2,.10,.10,right-left)
    beam(web,chord,0,top(0),0,.064)
    for(const side of [-b+.08,rows[1]]) {
      const s=Math.sign(side)
      beam(frame,top(0),0,top(s*(b-.04)),s*(b-.04),.10,.10)
      for(let i=1;i<=4;i++) {
        const z=side*i/4,prev=side*(i-1)/4
        beam(web,chord,z,top(z),z,.05)
        if(i%2)beam(web,top(prev),prev,chord,z,.055)
        else beam(web,chord,prev,top(z),z,.055)
      }
    }
    finish('Ферма '+(x===0?'средняя':x>0?'у ворот':'со стороны дома'))
  }
  const angle=Math.atan(slope),cos=Math.cos(angle)
  const roofDepth=depth+2*overhang, halfSpan=b+overhang
  for(const s of [-1,1]) {
    for(let i=0;i<6;i++) {
      const z=s*(.10+i*(b-.2)/5)
      bar(web,0,top(z)+.084/cos,z,roofDepth-.08,.068,.058,s*angle)
    }
  }
  finish('Прогоны')
  for(const s of [-1,1]) {
    const z=s*halfSpan/2, y=top(z)+.135/cos
    bar(roof,0,y,z,roofDepth-.04,.034,(halfSpan-.012)/cos,s*angle)
    for(const end of [-1,1])
      bar(trim,end*(roofDepth/2-.012),y-.046,z,.024,.145,(halfSpan-.05)/cos,s*angle)
    bar(trim,0,top(halfSpan)+.096,s*(halfSpan-.021),roofDepth,.14,.042)
    const ribs=Math.ceil(roofDepth/.29)
    for(let i=1;i<ribs;i++)
      bar(0x5d5151,-roofDepth/2+roofDepth*i/ribs,y+.029/cos,z,.024,.028,(halfSpan-.06)/cos,s*angle)
    bar(trim,0,top(.095)+.19/cos,s*.095,roofDepth,.028,.19/cos,s*angle)
  }
  finish('Кровля навеса')
  return root
}
