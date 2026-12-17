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
