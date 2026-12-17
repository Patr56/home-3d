import * as T from 'three'

// Local +Z points out from the wall. Each profile is [radius, depth] in metres.
// Sweep two half circles separated by a straight section to form an oval bulkhead.
function casing(straight, profile) {
  const pos=[], index=[], steps=24
  const n=straight ? 2*(steps+1) : 2*steps
  for(const [r,z] of profile){
    for(let i=0;i<n;i++){
      const left=i>steps && straight
      const angle=Math.PI*((left?i-1:i)/steps-.5)
      pos.push(r*Math.cos(angle)+(left?-straight:straight)/2,r*Math.sin(angle),z)
    }
  }
  for(let j=1;j<profile.length;j++){
    const base=(j-1)*n
    for(let i=0;i<n;i++){
      const a=base+i,b=base+(i+1)%n
      index.push(a,b,b+n,a,b+n,a+n)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return geo
}

export function wallLamp(parent,x,y,z,round=false,yaw=round?Math.PI/2:0){
  const mount=new T.Group()
  mount.position.set(x,y,z)
  mount.rotation.y=yaw
  mount.name=round?'Круглый светильник террасы':'Овальный уличный светильник'
  const r=round?.109:.057, straight=round?0:.112
  const face=round?.064:.055
  function piece(name,geometry,color,options={}){
    const obj=new T.Mesh(geometry,new T.MeshStandardMaterial({color,...options}))
    obj.name=name
    mount.add(obj)
    return obj
  }
  const enamel={roughness:.48,metalness:.26}
  piece('Основание',casing(straight,[
    [0,-.055],[r-.012,-.055],[r-.007,-.049],[r-.004,-.026],
    [r,-.022],[r,-.015],[r-.003,-.012],[0,-.012]
  ]),0x383633,enamel)
  piece('Ободок',casing(straight,[
    [r-.004,-.014],[r,-.011],[r,.001],[r-.003,.005],[r-.009,.005],[r-.011,0]
  ]),0x282725,enamel)
  const screw=new T.CylinderGeometry(.0025,.0025,.002,12).rotateX(Math.PI/2)
  for(const side of [-1,1]){
    const bolt=piece('Винт',screw,0x928e86,{metalness:.4})
    bolt.position.set(side*(straight/2+r-.006),0,.005)
  }
  // Internal replaceable lamp, recessed beneath the opal shade.
  const socket=piece('Патрон',new T.CylinderGeometry(.018,.021,.036,16).rotateZ(Math.PI/2),0xd6d0c4)
  socket.position.set(round?-.054:-.061,0,.012)
  const bulb=piece('Лампочка',new T.SphereGeometry(.029,24,16),0xf7f3e7,{emissive:0xffe6bd,emissiveIntensity:0})
  bulb.scale.set(1.48,1,1)
  bulb.position.set(0,0,.015)
  bulb.userData.bulb=true
  const glass=piece('Матовое стекло',casing(straight,[
    [r-.010,-.002],[r-.010,.009],[r-.011,.016],
    [(r-.01)*.92,face*.55],[(r-.01)*.77,face*.78],
    [(r-.01)*.53,face*.92],[(r-.01)*.26,face*.984],[0,face]
  ]),0xe5e6e2,{roughness:.35,transparent:true,opacity:.976,emissive:0xffe5bf,emissiveIntensity:0})
  glass.userData.bulb=true
  const lamp=new T.PointLight(0xffdfb1,round?10:4.7,round?8:7,2)
  lamp.position.set(0,-.035,round?.52:.4)
  lamp.visible=false
  lamp.userData.exterior=true
  mount.add(lamp)
  parent.add(mount)
}
