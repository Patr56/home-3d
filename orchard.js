import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {plantParts} from './planting.js'

// Approximate stem positions from winter footage. Heights include summer crowns.
const septicTree=[28,5,1.93]
export const trees=[
  [2.7,16.65,1.96],[2.55,13.3,1.74],[2.65,10.05,1.95],[2.6,6.7,1.89],[2.55,2.65,1.7],
  [18.75,.85,1.62],[20.9,.78,1.8],[19.25,3.8,1.75],[19.3,7.25,1.83],
  septicTree,[27.2,10.85,1.8]
]
const bushes=[
  [.64,4.1],[.65,5.25],[.64,6.35],[3,.65],[3.85,.65],[5.1,.64],[6.3,.65],
  [11.1,19.78],[12.25,19.77],[12.96,19.79],[14.38,21.12],[14.54,22.72],[29.5,.51]
]
export const beds=[8.45,12.15].flatMap(x=>
  Array.from({length:6},(_,i)=>({x,z:21.3+i*1.35,length:2.8,width:.85,frame:x===8.45&&i>=4})))

export function orchard(){
  const root=new T.Group()
  root.name='Существующие посадки'
  const {part,branch,foliage,sets,rand,leaves}=plantParts()
  function board(color,x,y,z,w,h,d){
    part(color,new T.BoxGeometry(w,h,d).toNonIndexed(),x,y,z)
  }
  // Keep the affected sapling separate so it can be hidden inside the planned bath.
  for(const treeData of [septicTree,...trees.filter(t=>t!==septicTree)]){
    const [x,z,h]=treeData
    part(0x806344,new T.CylinderGeometry(.38,.39,.026,24).toNonIndexed(),x,.013,z)
    branch(x,0,z,x,h*.91,z,.035)
    for(const sign of [-1,1]){
      board(0x74604b,x+sign*.17,.6,z,.033,1.2,.033)
      board(0x515745,x+sign*.085,.87,z,.17,.029,.018)
    }
    const angle=rand()*6.28
    for(let i=0;i<6;i++){
      const a=angle+i*2.4,r=.29+rand()*.12,u=x+r*Math.cos(a),v=z+r*Math.sin(a)
      const y=h*(.62+i*.048)
      branch(x,y-.49,z,u,y,v,.017)
      foliage(u,y-.13,v,.32,leaves,13,1.48)
    }
    foliage(x,h-.41,z,.38,leaves,17,1.5)
    if(treeData===septicTree){
      const tree=new T.Group()
      tree.name='Саженец у септика'
      flush(tree)
      root.add(tree)
    }
  }
  for(const [x,z] of bushes){
    for(let i=0;i<5;i++){
      const u=x+.19*Math.cos(i*2.4),v=z+.19*Math.sin(i*2.4)
      branch(x,0,z,u,.45,v,.014)
      foliage(u,.18+rand()*.18,v,.31,leaves,10,1.42)
    }
  }
  for(const {x,z,length:l,width:w,frame} of beds){
    board(0x634737,x,.09,z,l-.066,.18,w-.066)
    for(const sign of [-1,1]){
      board(0x544943,x,.115,z+sign*(w-.032)/2,l,.23,.032)
      board(0x63544a,x+sign*(l-.032)/2,.115,z,.032,.23,w-.064)
      for(const side of [-1,1])
        board(0x81796a,x+side*(l/2-.06),.122,z+sign*w/2,.055,.244,.042)
      if(frame)for(const side of [-1,1])
        boardLeg(x+sign*1.05,z,side)
    }
    if(frame)board(0x806043,x,1.59,z,l,.065,.065)
  }
  function boardLeg(x,z,sign){
    const leg=new T.BoxGeometry(.06,1.53,.06).toNonIndexed().rotateX(-sign*.24)
    part(0x8c694d,leg,x,.92,z+sign*.155)
  }
  function flush(group){
    for(const [color,pieces] of sets){
      const mesh=new T.Mesh(mergeGeometries(pieces),new T.MeshStandardMaterial({color,roughness:.92}))
      mesh.castShadow=mesh.receiveShadow=true
      mesh.userData.foliage=leaves.includes(color)
      group.add(mesh)
    }
    sets.clear()
  }
  flush(root)
  return root
}

// Compare trunks, not the estimated foliage, with the walls and veranda decks.
export function treeConflicts(bath,spec,studio,shop){
  const messages=[]
  for(const [x,z] of trees){
    if(bath.visible){
      const u=z-bath.position.z,v=bath.position.x-x
      if(u>=0&&u<=spec.length&&v>=0&&v<=5)
        messages.push('баня')
      else if(u>=-2.2&&u<=spec.entry+.74&&v>=(u<0?2.55:5.04)&&v<=5.88)
        messages.push('веранда бани')
    }
    if(studio.visible){
      const u=studio.position.x-x,v=studio.position.z-z
      if(u>=0&&u<=shop.room+(shop.along?0:shop.porch)&&v>=0&&v<=shop.width+(shop.along?shop.porch:0))
        messages.push('мастерская')
    }
  }
  return messages
}
