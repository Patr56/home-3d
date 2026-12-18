import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export function plunge(west){
  const root=new T.Group()
  root.name='Купель'
  root.position.set(west-1.42,0,3.55)
  const batches=new Map()
  function part(c,geo){
    if(!batches.has(c))batches.set(c,[])
    batches.get(c).push(geo)
  }
  function box(c,x,y,z,w,h,d){
    part(c,new T.BoxGeometry(w,h,d).translate(x,y,z))
  }
  const cedar=0xb07950, oak=0x875338, iron=0x495052
  for(let i=0;i<24;i++)box(i%3?cedar:0xb9845c,0,.082,-1.34+i*.135,2.84,.12,.128)
  for(const z of [-1.25,.04,1.3])box(iron,0,.013,z,2.74,.026,.13)
  for(let i=0;i<48;i++){
    const a=2*Math.PI*i/48
    part(i%3?cedar:oak,new T.BoxGeometry(.111,1,.072).translate(0,.64,.87).rotateY(a))
    part(0xd0a173,new T.BoxGeometry(.115,.058,.124).translate(0,1.167,.85).rotateY(a))
  }
  for(const y of [.34,.95])part(iron,new T.CylinderGeometry(.912,.912,.056,64,1,true).translate(0,y,0))
  part(0x418c94,new T.CylinderGeometry(.833,.833,.029,64).translate(0,1.035,0))
  for(let i=0;i<4;i++){
    const z=1.675-i*.219,h=.202*(i+1)
    box(oak,0,.14+h/2,z,.79,h,.218)
    box(0xd3a06b,0,.151+h,z,.84,.026,.215)
  }
  for(const z of [-1.31,.10,1.75])box(iron,-1.36,1,z,.082,2,.082)
  for(let i=0;i<15;i++)box(i%2?oak:cedar,-1.32,.27+i*.119,.22,.047,.085,3.12)
  for(const [color,pieces] of batches){
    const material=new T.MeshStandardMaterial({color,roughness:color===0x418c94?.16:.74})
    const mesh=new T.Mesh(mergeGeometries(pieces),material)
    mesh.castShadow=mesh.receiveShadow=true
    root.add(mesh)
  }
  return root
}
