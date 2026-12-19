import {hinge,threshold} from './yard-doors.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Домик Лайт 3 м. Local X follows the ridge. Dimensions include the timber base.
export function greenhouse({width,length,height,wall,beds,setback},index=0) {
  const g=new T.Group()
  const a=length/2,b=width/2,t=.025
  const frames=[],sheets=[],base=[]
  function bar(x,y,z,l,h,w,set=frames,angle=0){
    set.push(new T.BoxGeometry(l,h,w).rotateX(angle).translate(x,y,z))
  }
  function finish(parts,color,opts={},parent=g){
    const material=new T.MeshStandardMaterial({color,...opts})
    const mesh=new T.Mesh(mergeGeometries(parts),material)
    mesh.castShadow=!material.transparent
    mesh.receiveShadow=true
    parent.add(mesh)
  }
  const slope=Math.atan2(height-wall,b)
  const span=Math.hypot(height-wall,b)
  const stations=[-a+t/2,-1.30,-.65,0,.65,1.30,a-t/2]
  for(const s of [-1,1]){
    const z=s*(b-t/2)
    bar(0,.075,s*(b-.05),length,.15,.10,base)
    bar(0,(wall+.15)/2,s*(b+.004),length-.008,wall-.158,.004,sheets)
    bar(0,(height+wall)/2,s*b/2,length-.008,.004,span-.004,sheets,s*slope)
    for(const y of [.165,.96,wall-.018])bar(0,y,z,length,t,t)
    for(const x of stations){
      bar(x,(wall+.15)/2,z,t,wall-.15,t)
      bar(x,(height+wall)/2-.015,s*(b-.0125)/2,t,t,span-.0145,frames,s*slope)
    }
    bar(0,(height+wall)/2-.032,s*b/2,length,t,t,frames,s*slope)
    // Door, opening sash, latch and gable at each end.
    const x=s*(a-t/2)
    bar(s*(a-.05),.075,0,.10,.15,width-.2,base)
    const id=8<<(index*2+(s<0?1:0))
    threshold(g,id,s*a,0,'Теплица '+(index+1))
    const leaf=hinge(g,id,s*(a+.012),s*.44,-1)
    // Keep the rear leaf clear of the fence, including its frame.
    if(s<0)leaf.userData.swing=-Math.asin(Math.min(1,(setback-.06)/.88))
    const rails=[],hardware=[]
    bar(x,.17,0,t,t,width)
    for(const side of [-1,1]){
      const post=height-.465*Math.tan(slope)
      bar(x,(post+.15)/2,side*.465,t,post-.15,t)
      bar(0,1.11,side*.425-s*.44,t,1.86,t,rails)
      bar(x,.93,side*(b+.47)/2,t,t,b-.47)
    }
    bar(x,2.08,0,t,t,.92)
    for(const y of [.19,.76,1.44,2.035])bar(0,y,-.44*s,t,t,.875,rails)
    bar(s*.02,1.12,-.77*s,.045,.03,.17,hardware)
    for(const y of [.42,1.29,1.84])bar(0,y,0,.026,.067,.042,hardware)
    finish(rails,0x7e8e91,{},leaf)
    finish(hardware,0x344343,{},leaf)
    finish([new T.BoxGeometry(.005,1.86,.86).translate(0,1.11,-.44*s)],0xc2dcdc,{transparent:true,opacity:.46,depthWrite:false},leaf)
    const shape=new T.Shape()
    shape.moveTo(-b,.15);shape.lineTo(-.45,.15);shape.lineTo(-.45,2.06)
    shape.lineTo(.45,2.06);shape.lineTo(.45,.15);shape.lineTo(b,.15);shape.lineTo(b,wall)
    shape.lineTo(0,height);shape.lineTo(-b,wall);shape.closePath()
    const end=new T.ShapeGeometry(shape).rotateY(Math.PI/2).translate(s*(a+.005),0,0)
    const panel=new T.Mesh(end,new T.MeshStandardMaterial({color:0xc2dcdc,transparent:true,opacity:.46,side:T.DoubleSide,depthWrite:false}))
    g.add(panel)
  }
  bar(0,height-.014,0,length,.032,.052)
  // Two full-length beds and an island accessible from both doors.
  const lining=[], earth=[], path=[]
  const innerLength=length-.20, innerWidth=width-.20
  bar(0,.01,0,innerLength,.02,innerWidth,path)
  function bed(z,len,w){
    const h=beds.height, thickness=.016
    bar(0,h/2,z,len-2*thickness,h-.04,w-2*thickness,earth)
    for(const dir of [-1,1]){
      bar(0,h/2,z+dir*(w-thickness)/2,len,h,thickness,lining)
      bar(dir*(len-thickness)/2,h/2,z,thickness,h,w-2*thickness,lining)
      for(const x of [-len/2+.03,0,len/2-.03])
        bar(x,h/2,z+dir*(w-.01)/2,.035,h,.023,lining)
    }
  }
  for(const sign of [-1,1])bed(sign*(innerWidth-beds.side)/2,innerLength,beds.side)
  bed(0,innerLength-2*beds.endGap,beds.middle)
  finish(lining,0xa0aaa4,{metalness:.18})
  finish(earth,0x513627)
  finish(path,0x947959)
  finish(base,0x929594,{roughness:.98,metalness:0})
  finish(frames,0x7e8e91,{metalness:.25,roughness:.5})
  finish(sheets,0xc3dede,{opacity:.36,transparent:true,depthWrite:false,roughness:.42})
  return g
}
