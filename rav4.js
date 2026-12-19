import * as T from 'three'
import {gunzipSync} from 'three/addons/libs/fflate.module.js'
import geometry from './models/rav4/geometry.json' with {type:'json'}
import {glazingMaterial} from './glass.js'

export const rav4={width:1.855,wheelbase:2.69,height:1.685}
const colours=[0x23252a,0xd71622,0xae101a,0x911123,0xe68827,0x227ab6,0xd5d9de,
  0xbfc4c6,0x9ca1a7,0x3e454d,0x151619,0x97acb5,0xe8e8e4,0xf6f7f8,0x202126,0x2d3034]
const cache=new Map()

// Shared, local geometry for the offline viewer, tests and GLB export.
// Packed by models/rav4/prepare.py from the supplied CC BY 4.0 asset.
function unpack(id,count,data,pivot){
  if(cache.has(id))return cache.get(id)
  const bytes=gunzipSync(Uint8Array.from(atob(data),c=>c.charCodeAt(0)))
  const values=new Int16Array(bytes.buffer,bytes.byteOffset,count*6)
  const geo=new T.BufferGeometry()
  const positions=new Float32Array(count*3),normals=new Float32Array(count*3)
  for(let i=0;i<count;i++)for(let j=0;j<3;j++){
    positions[3*i+j]=values[6*i+j]/10000
    normals[3*i+j]=values[6*i+3+j]/32767
  }
  geo.setAttribute('position',new T.BufferAttribute(positions,3))
  geo.setAttribute('normal',new T.BufferAttribute(normals,3))
  geo.setIndex(new T.BufferAttribute(new Uint32Array(bytes.buffer,bytes.byteOffset+count*12,(bytes.length-count*12)/4),1))
  geo.translate(-pivot.x,-pivot.y,-pivot.z)
  cache.set(id,geo)
  return geo
}

export function importedCar(car,hinge){
  car.userData.credit='2021 Toyota RAV4 Hybrid by tonielpro520, CC BY 4.0, https://sketchfab.com/models/de74fe4e98004c92b1103947597d1b53 — adapted paint, scale, glazing and hinges'
  const groups={0:car,2:hinge('Багажник',1.64,1.535,0)}
  for(const s of [-1,1])groups[s]=hinge('Дверь '+s,-.89,0,s*.866)
  const materials=colours.map((color,i)=>new T.MeshStandardMaterial({
    color,side:T.DoubleSide,roughness:i===14?.87:.42,metalness:[6,7,8].includes(i)?.32:.08,
    transparent:i===11,opacity:i===11?.44:1,depthWrite:i!==11
  }))
  materials[16]=glazingMaterial(.43)
  materials[16].color.setHex(0x46647a)
  geometry.forEach(([group,mat,count,data],id)=>{
    const parent=groups[group]||car
    const mesh=new T.Mesh(unpack(id,count,data,parent.position),materials[mat])
    mesh.name=mat===14?'Шина':mat===13?'Кузов':mat===12?'Номер':mat===16?'Стекло':'RAV4 • '+id
    mesh.castShadow=mesh.receiveShadow=!materials[mat].transparent
    parent.add(mesh)
  })
}
