import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export function planting(){
  const root=new T.Group()
  root.name='Озеленение и подсветка'
  const {part,branch,foliage,sets,rand,leaves}=plantParts()
  for(const [x,z,r] of [[2.3,3.8,1.42],[3.25,9.25,1.61],[2.25,15.6,1.39],[16.65,1.55,1.08],[7.3,1.64,1.03]]){
    const h=r*1.35
    branch(x,0,z,x+.06,h+.45,z,.115)
    for(let i=0;i<6;i++){
      const a=2.4*i,u=x+Math.sin(a)*r*.58,v=z+Math.cos(a)*r*.58
      branch(x,h*.64,z,u,h+.19,v,.052)
      foliage(u,h+.11,v,r*.56,leaves,16,1.19)
    }
    foliage(x,h+.41,z,r*.83,leaves,27,1.18)
    part(0x776747,new T.CylinderGeometry(.57,.60,.024,24).toNonIndexed(),x,.012,z)
  }
  const shrubs=[0x46654a,0x607e4c,0x84934a,0x779050]
  for(const [x,z,n,dx,dz] of [[.85,5,11,0,1.19],[8.65,1.27,7,1.03,0],[18.2,19.37,5,0,.98],[20.7,14.2,4,0,1.05],[17.95,3.8,4,0,1.11],[4.58,4.7,5,0,1.22]]){
    for(let i=0;i<n;i++){
      const u=x+i*dx,v=z+i*dz,r=.3+rand()*.17
      foliage(u,.15,v,r,shrubs,18,1.13)
      for(let j=0;j<7;j++){
        const a=j*2.4
        part(i%2?0xd4c4e0:0xf3e3b9,new T.IcosahedronGeometry(.049+rand()*.042,0),u+.27*Math.cos(a),r+.07+rand()*.11,v+.27*Math.sin(a))
      }
    }
  }
  for(const [x,z] of [[18.8,18.75],[20.25,21.32],[18.75,22.94],[22.04,7.3],[22.04,1.26],[16.33,18.45]]){
    part(0x373f3d,new T.CylinderGeometry(.055,.078,.51,12).toNonIndexed(),x,.255,z)
    part(0xffedbe,new T.CylinderGeometry(.056,.056,.104,12).toNonIndexed(),x,.55,z)
    part(0x373f3d,new T.CylinderGeometry(.075,.075,.04,12).toNonIndexed(),x,.62,z)
    const rings=new T.RingGeometry(.065,1.24,32,12).rotateX(-Math.PI/2)
    const pos=rings.attributes.position,colors=[]
    for(let i=0;i<pos.count;i++){
      const f=.37*Math.pow(Math.max(0,1-Math.hypot(pos.getX(i),pos.getZ(i))/1.24),2)
      colors.push(f,.68*f,.28*f)
    }
    rings.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    const pool=new T.Mesh(rings,new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.46}))
    pool.position.set(x,.05,z)
    pool.userData.exterior=true
    pool.visible=false
    root.add(pool)
  }
  for(const [color,pieces] of sets){
    const obj=new T.Mesh(mergeGeometries(pieces),new T.MeshStandardMaterial({color,roughness:.89}))
    if(color===0xffedbe){
      obj.material.emissive.setHex(0xffc270)
      obj.material.emissiveIntensity=0
      obj.userData.bulb=true
    }
    obj.castShadow=obj.receiveShadow=true
    root.add(obj)
  }
  return root
}

export function plantParts(){
  let seed=3187
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const sets=new Map()
  function part(c,g,x,y,z){
    if(!sets.has(c))sets.set(c,[])
    sets.get(c).push(g.translate(x,y,z))
  }
  function branch(x,y,z,X,Y,Z,r){
    const v=new T.Vector3(X-x,Y-y,Z-z)
    const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize())
    part(0x75503b,new T.CylinderGeometry(r*.56,r,v.length(),7).toNonIndexed().applyQuaternion(rotation),(x+X)/2,(y+Y)/2,(z+Z)/2)
  }
  function foliage(x,y,z,r,palette,count,stretch){
    for(let i=0;i<count;i++){
      const a=i*2.39996, h=rand()*.95,t=r*Math.sqrt(1-h*h)*(.36+.51*rand())
      const radius=r*(.28+rand()*.25)
      const g=new T.IcosahedronGeometry(radius,0).rotateX(rand()).rotateY(a).scale(1,stretch,1)
      part(palette[Math.floor(rand()*palette.length)],g,x+t*Math.sin(a),y+h*r*stretch,z+t*Math.cos(a))
    }
  }
  const leaves=[0x658442,0x809844,0x5d793c,0x93a854,0x739547]
  return {part,branch,foliage,sets,rand,leaves}
}
