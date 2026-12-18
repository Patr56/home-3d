import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Box3, Triangle, Vector3} from 'three'
import {sizes, workshop} from './workshop.js'

// Check standing space, not just furniture overlap. Coordinates are in metres
// from the workbench end, mirrored for a veranda on that end.
for(const [size,{room,width,split}] of Object.entries(sizes)){
  for(const side of ['front','end'])test(size+'-'+side,()=>{
    const shop=workshop({pitch:18},size+'-'+side)
    shop.updateMatrixWorld(true)
    const zones=new Map()
    function clear(name,x1,x2,z1,z2){
      if(side==='end')[x1,x2]=[room-x2,room-x1]
      zones.set(name,new Box3(new Vector3(x1,.31,z1),new Vector3(x2,2.25,z2)))
    }
    const mid=width/2
    clear('Проход через открытую дверь',split-1.10,split+1.05,mid-.43,mid+.34)
    clear('Отдельный вход в художественную',split+.21,split+1.07,width-1.10,width+.1)
    clear('Перед раковиной',split+.14,split+.99,.78,1.66)
    if(room===8){
      clear('Перед мольбертом',5.65,6.75,.70,3.15)
      clear('Перед стеллажом',6.84,7.80,.54,1.39)
      clear('Перед диваном',6.25,7.06,1.45,3.00)
      clear('Перед верстаком',1.0,3.46,.877,1.878)
      clear('Со стороны двери',2.63,3.46,1.1,3.86)
      clear('Со стороны досок',.425,1.26,1.1,3.86)
    }else{
      clear('Перед мольбертом',4.70,5.70,.70,width-.85)
    }
    if(side==='end')clear('Вход с торца',0,1.1,width===3?1.09:1.19,width===3?2.72:2.81)
    else clear('Вход с фасада',split/2-.80,split/2+.80,width-.90,width)
    const tri=new Triangle()
    for(const name of ['Оборудование мастерской','Перегородка и проход 90 см','Открытая дверь в разрезе','Пол из досок']){
      shop.getObjectByName(name).traverse(obj=>{
        if(!obj.isMesh)return
        const {index,attributes:{position}}=obj.geometry
        const vertex=i=>index?index.getX(i):i
        for(let i=0;i<(index||position).count;i+=3){
          tri.setFromAttributeAndIndices(position,vertex(i),vertex(i+1),vertex(i+2))
          for(const point of [tri.a,tri.b,tri.c])point.applyMatrix4(obj.matrixWorld)
          for(const [zone,box] of zones)assert(!box.intersectsTriangle(tri),zone+' / '+name)
        }
      })
    }
  })
}

import {parkTable} from './workroom.js'
for(const side of ['front','end'])test('Сборочный стол освобождает вход · '+side,()=>{
  const front=side==='front'
  const shop=workshop({pitch:18},'4x8-'+side)
  const table=shop.getObjectByName('Сборочный стол')
  const bounds=()=>{shop.updateMatrixWorld(true);return new Box3().setFromObject(table,true)}
  const start=bounds()
  parkTable(shop,front,true)
  const moved=bounds()
  assert.ok(front?moved.max.x<1.35 && moved.min.x>.42:moved.min.z>2.825 && moved.max.z<3.90)
  parkTable(shop,front,false)
  assert.ok(bounds().equals(start))
})
