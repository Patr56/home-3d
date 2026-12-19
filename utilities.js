import * as T from 'three'

// Visible parts only. No assumptions about buried pipe routes or tank size.
export function buildHatch({diameter, name, septic}) {
  const group=new T.Group()
  group.name=name
  const r=diameter/2
  const dark=septic?0x194930:0x434942
  const lid=septic?0x418044:0x666d66
  function part(geometry,color,y) {
    const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.82}))
    mesh.position.y=y
    mesh.castShadow=mesh.receiveShadow=true
    group.add(mesh)
    return mesh
  }
  function disk(radius,bottom,h,color){
    part(new T.CylinderGeometry(radius,radius,h,64),color,bottom+h/2)
  }
  const top=septic?.175:.105
  disk(r,0,top-.038,septic?dark:0xb6b3a5)
  disk(r*(septic?1:.82),top-.038,.02,dark)
  disk(r*(septic?.965:.77),top-.018,.018,lid)
  for(const k of (septic?[.88,.8]:[.7,.58,.46,.34])){
    const ring=part(new T.TorusGeometry(k*r,.006,8,64),dark,top+.001)
    ring.rotation.x=Math.PI/2
  }
  for(const sign of [-1,1]){
    const handle=part(new T.BoxGeometry(.115,.015,.025),dark,top+.009)
    handle.position.z=sign*r*(septic?.59:.2)
  }
  return group
}

// Visible yard fittings only. The lid is an estimate, not a buried tank model.
export function irrigation({tap,lid}){
  const root=new T.Group()
  root.name='Полив и кессон'
  const cover=new T.Group()
  cover.name='Крышка кессона'
  const r=lid.diameter/2
  function revolve(name,color,profile){
    const geometry=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),64)
    const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.65}))
    mesh.name=name
    mesh.castShadow=mesh.receiveShadow=true
    cover.add(mesh)
  }
  revolve('Горловина кессона',0x717470,[
    [r-.03,0],[r-.03,.09],[r-.03,.095],[r-.055,.095],[r-.055,.09],[r-.055,0]
  ])
  // The skirt laps the neck by 4 cm, with clearance inside the cap.
  revolve('Колпак кессона',0x42494b,[
    [r,.055],[r,.105],[r-.004,.115],[r-.014,.12],[r-.025,.12],[0,.12],
    [0,.10],[r-.025,.10],[r-.016,.10],[r-.016,.09],[r-.016,.055],[r,.055]
  ])
  cover.position.set(lid.x,0,lid.z)
  const pipe=new T.Group()
  pipe.name='Кран полива'
  pipe.position.set(tap.x,0,tap.z)
  const barrels=new T.Group()
  barrels.name='Бочки у крана'
  barrels.visible=false // The base export includes the proposed workshop.
  root.add(cover,pipe,barrels)
  const materials=new Map()
  function cylinder(g,color,r,length,x,y,z,axis='y'){
    if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.59,metalness:.18}))
    const part=new T.Mesh(new T.CylinderGeometry(r,r,length,32),materials.get(color))
    if(axis==='x')part.rotation.z=Math.PI/2
    if(axis==='z')part.rotation.x=Math.PI/2
    part.position.set(x,y,z)
    part.castShadow=part.receiveShadow=true
    g.add(part)
  }
  const h=tap.height,body=0x8c917b,brass=0x977448
  cylinder(pipe,body,.018,h,0,h/2,0)
  cylinder(pipe,body,.017,.19,-.095,h,0,'x')
  cylinder(pipe,body,.023,.042,0,h-.006,0)
  cylinder(pipe,brass,.021,.063,-.192,h,0,'x')
  cylinder(pipe,brass,.014,.052,-.212,h-.026,0)
  cylinder(pipe,0x444442,.015,.013,-.212,h-.052,0)
  cylinder(pipe,brass,.009,.025,-.18,h+.025,0)
  cylinder(pipe,0x444442,.008,.072,-.18,h+.04,0,'z')
  for(const [x,z,rust] of [[18.42,26.72],[18.36,27.50],[17.45,27.44],[17.45,26.72,true]]){
    const c=rust?0x9b6239:0x96a6a7,edge=rust?0x663d29:0x718189
    cylinder(barrels,c,.292,.82,x,.41,z)
    for(const level of [.018,.275,.55,.813])
      cylinder(barrels,edge,.299,.019,x,level,z)
    cylinder(barrels,0x465152,.279,.006,x,.823,z)
  }
  return root
}

export function verandaOverlap(studio,{along,room,width,porch},lid){
  if(!along)return false
  const dx=Math.max(0,studio.position.x-room-lid.x,lid.x-studio.position.x)
  const dz=Math.max(0,studio.position.z-width-porch-lid.z,lid.z-studio.position.z+width)
  return Math.hypot(dx,dz)<lid.diameter/2
}
