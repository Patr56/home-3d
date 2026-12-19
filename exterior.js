import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Batch round stock by finish within the local frame of each assembly.
function pipes(parent){
 const parts=new Map()
 function line(color,r,...points){
  if(!parts.has(color))parts.set(color,[])
  for(let i=1;i<points.length;i++){
   const a=new T.Vector3(...points[i-1]),b=new T.Vector3(...points[i])
   const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize())
   parts.get(color).push(new T.CylinderGeometry(r,r,a.distanceTo(b)+.003,12).applyQuaternion(q).translate(...a.lerp(b,.5)))
  }
 }
 function finish(){
  for(const [color,pieces] of parts){
   const mesh=new T.Mesh(mergeGeometries(pieces),new T.MeshStandardMaterial({color}))
   mesh.castShadow=mesh.receiveShadow=true
   parent.add(mesh)
  }
 }
 return {line,finish}
}

export function meter(parent,box,x,z,tall){
 const g=new T.Group()
 g.name=tall?'Трубостойка у калитки соседей':'Трубостойка у хозблока'
 g.position.set(x,0,z)
 if(!tall)g.rotation.y=Math.PI
 parent.add(g)
 const {line,finish}=pipes(g)
 const h=tall?4.8:1.72,y=tall?1.88:1.32,steel=0x868988,black=0x232225
 line(tall?steel:0x474445,.047,[0,0,0],[0,h,0])
 box(g,steel,0,.115,.39,.51,.19,y)
 box(g,tall?0xf1efe4:0xb5bab8,0,.22,.38,.49,.032,y)
 box(g,black,.15,.24,.018,.036,.014,y)
 if(!tall){
  box(g,black,0,.241,.205,.117,.012,y+.066)
  box(g,0x768b96,0,.25,.145,.05,.009,y+.076)
  box(g,0x3582d9,-.06,.25,.02,.013,.01,y+.027)
 }else{
  line(black,.015,[.05,y,0],[.05,h,0],[-.04,h+.04,0],[-.07,h-.12,0])
  const loop=Array.from({length:25},(_,i)=>[.24+.143*Math.cos(i*Math.PI/12),y-.39+.205*Math.sin(i*Math.PI/12),.09])
  line(black,.014,[.13,y,.1],...loop,[.1,y-.29,.1])
 }
 for(let i=-1;i<=1;i++)line(black,tall?.031:.019,[i*.058,0,.09],[i*.058,y-.25,.09])
 for(let v=.25;v<y-.25;v+=.4)box(g,steel,0,.075,.19,.021,.106,v)
 finish()
}

export function drainage(shell,eave,wings){
 const g=new T.Group()
 g.name='Водостоки и продухи'
 shell.add(g)
 const {line,finish}=pipes(g)
 const dark=0x332c2c,y=eave-.106
 for(const [x,a,b] of [[-4.18,-7.12,7.12],[4.18,-7.12,-6.39],[4.18,-3.19,.9],[4.18,6.1,7.12]])
  line(dark,.064,[x,y,a],[x,y,b])
 for(const {center,half,end} of wings)for(const sign of [-1,1]){
  const z=center+sign*(half+.1)
  line(dark,.064,[4.18,y,z],[end+.1,y,z])
 }
 function drop(x,z,dx,dz){
  const at=(h,r=0)=>[x+r*dx,h,z+r*dz]
  line(dark,.05,at(y),at(y,.08),at(y-.14,.08),at(y-.25),at(.26),at(.12,.19))
  for(const h of [.46,1.66,2.95]){
   line(0x584e4c,.057,at(h),at(h+.04))
   line(dark,.016,at(h+.02),at(h+.02,-.105))
  }
  line(dark,.064,at(.134,.171),at(.11,.205))
 }
 for(const z of [-6.82,6.82])drop(-4.1,z,-1,0)
 drop(5.45,-3.19,0,1)
 drop(4.29,.9,0,-1)
 for(const [x,z,dx,dz] of [[6.97,5.24,1,0],[3.97,-1.1,1,0],[2.5,6.97,0,1],[-2.5,6.97,0,1]]){
  line(0x695b50,.064,[x,.25,z],[x+.02*dx,.25,z+.02*dz])
  line(0x262423,.051,[x+.02*dx,.25,z+.02*dz],[x+.024*dx,.25,z+.024*dz])
 }
 finish()
}
