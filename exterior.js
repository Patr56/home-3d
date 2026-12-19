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
 const steel=0x868988,black=0x232225
 if(!tall){
  const y=1.32
  line(0x474445,.047,[0,0,0],[0,1.72,0])
  box(g,steel,0,.115,.39,.51,.19,y)
  box(g,0xb5bab8,0,.22,.38,.49,.032,y)
  box(g,black,.15,.24,.018,.036,.014,y)
  box(g,black,0,.241,.205,.117,.012,y+.066)
  box(g,0x768b96,0,.25,.145,.05,.009,y+.076)
  box(g,0x3582d9,-.06,.25,.02,.013,.01,y+.027)
  for(let i=-1;i<=1;i++)line(black,.019,[i*.058,0,.09],[i*.058,y-.25,.09])
  for(let v=.25;v<y-.25;v+=.4)box(g,steel,0,.075,.19,.021,.106,v)
  finish()
  return
 }
 // The white cabinet sits between the two rails of the neighbouring gate.
 // Estimates from the front and side views, with the ground obscured by snow.
 const h=4.2,y=.97,base=y-.18
 box(g,0x52545a,0,0,.065,h,.065)
 box(g,black,0,0,.07,.025,.07,h)
 line(black,.009,[-.025,y,.041],[-.025,h-.045,.041],[-.042,h,.019],[-.063,h-.055,.01],[-.039,h-.105,.01])
 for(const v of [1.73,2.52,3.32,4.08])box(g,black,0,.009,.071,.016,.088,v)
 const cabinet=new T.Group()
 cabinet.name='Шкаф у калитки соседей'
 g.add(cabinet)
 box(cabinet,0xcacbc8,0,.097,.27,.36,.13,y)
 box(cabinet,0x505054,0,.164,.265,.354,.005,y)
 box(cabinet,0xf2f1e9,0,.175,.269,.359,.018,y)
 box(cabinet,steel,-.088,.187,.016,.02,.009,y)
 for(const v of [base+.04,base+.32])box(cabinet,steel,.134,.164,.009,.035,.015,v)
 // Parallel conduits, pale bands and short loops tucked under the cabinet.
 for(let i=-3;i<=3;i++){
  const u=i*.032
  line(0x292a30,.015,[u*1.19,0,.089],[u,.21,.091],[u,base-.043,.091],[u,base,.108])
  line(steel,.016,[u,base-.028,.098],[u,base,.108])
 }
 for(const v of [.17,.33,.49,.65]){
  box(g,0xdeddd5,0,.109,.225,.012,.008,v)
  for(const s of [-1,1])box(g,0xdeddd5,s*.111,.08,.008,.012,.065,v)
 }
 for(const s of [-1,1]){
  const loop=new T.CatmullRomCurve3([[.08,.78],[.158,.763],[.204,.72],[.193,.66],[.12,.652],[.085,.683]]
   .map(([u,v])=>new T.Vector3(s*u,v,s>0?.094:.067)))
  line(black,.009,...loop.getPoints(20).map(p=>p.toArray()))
 }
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
