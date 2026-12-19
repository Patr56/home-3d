import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Box3, Raycaster, Vector3} from 'three'
import {buildHouse,houseDefaults} from './house.js'

const {floor,doorZ,stepWidth,stepZ}=houseDefaults
const bounds=object=>new Box3().setFromObject(object,true)

test('Открытая дверь Д-2 и проход между створкой и столом',()=>{
  const house=buildHouse()
  house.updateMatrixWorld(true)
  const door=house.getObjectByName('Дверь Д-2')
  const table=bounds(house.getObjectByName('Стол на террасе'))
  const sofa=house.getObjectByName('Угловой диван')
  const seat=bounds(sofa)
  assert(seat.min.x>4.15 && seat.max.x<6.85 && seat.max.z<5.85)
  assert(Math.min(seat.min.z,table.min.z)>doorZ+stepWidth/2)
  assert(table.min.x-bounds(door).max.x>=.80)
  // Sample the L-shaped route from inside the room to the stair landing.
  function clear(x,z,dx,dz,length){
    for(const y of [.07,.28,.42,.74,1,1.85]){
      const ray=new Raycaster(new Vector3(x,floor+y,z),new Vector3(dx,0,dz),0,length)
      assert.equal(ray.intersectObject(house,true).length,0,`Препятствие у (${x},${z}) на высоте ${y}`)
    }
  }
  for(let i=0;i<=16;i++){
    clear(3.55,4.16+i*.043,1,0,2.2)
    clear(4.965+i*.049,4.85,0,-1,3.04)
    clear(4.3,stepZ-stepWidth/2+.01+i*.83/16,1,0,2.7)
  }
  for(let deg=0;deg<=90;deg+=2){
    door.rotation.y=deg*Math.PI/180
    door.updateMatrixWorld(true)
    const leaf=bounds(door)
    assert(leaf.max.x<table.min.x && leaf.max.z<5)
    assert(leaf.max.x<6.1 && leaf.min.z>doorZ+stepWidth/2)
  }
})

test('У закрытой двери середина проёма перекрыта только створкой',()=>{
  const house=buildHouse()
  const door=house.getObjectByName('Дверь Д-2')
  door.rotation.y=0
  house.updateMatrixWorld(true)
  const ray=new Raycaster(new Vector3(3.6,floor+1,4.45),new Vector3(1,0,0),0,1.5)
  const hits=ray.intersectObject(house,true)
  assert(hits.length>0 && hits.every(hit=>hit.object.parent===door))
})

test('Пять планок перил совпадают с боковым экраном, лестница свободна',()=>{
  const house=buildHouse()
  house.updateMatrixWorld(true)
  const rails=house.getObjectByName('Перила террасы')
  function hit(x,y,z,dx,dz){
    return new Raycaster(new Vector3(x,floor+y,z),new Vector3(dx,0,dz),0,.3)
      .intersectObject(house,true)[0]?.object
  }
  for(let i=0;i<5;i++){
    const y=.125+i*.19
    const front=hit(7.14,y,3.55,-1,0)
    assert.equal(front.parent,rails)
    assert(front.material.color.equals(hit(5.1,y,.8,0,1).material.color))
    if(i<4)assert(!hit(7.14,y+.095,3.55,-1,0))
    for(const z of [stepZ-.49,stepZ,stepZ+.34])assert(!hit(7.14,y,z,-1,0))
  }
})

test('Между центральными стойками под коньком нет перекладины',()=>{
  const house=buildHouse()
  house.updateMatrixWorld(true)
  const top=floor+houseDefaults.eaveHeight+2.5*Math.tan(houseDefaults.pitch*Math.PI/180)
  function hit(z){
    const ray=new Raycaster(new Vector3(7.25,top-.59,z),new Vector3(-1,0,0),0,.55)
    return ray.intersectObject(house,true).length>0
  }
  assert.ok(hit(2.875) && hit(4.125))
  for(const z of [3.05,3.5,3.95])assert.ok(!hit(z))
})

test('Два продольных бруса идут от центральных стоек до фасада',()=>{
  const house=buildHouse()
  house.updateMatrixWorld(true)
  const slope=Math.tan(houseDefaults.pitch*Math.PI/180)
  const y=floor+houseDefaults.eaveHeight+slope*1.8-.053-.075
  for(const x of [4.08,5.5,6.83]){
    const ray=new Raycaster(new Vector3(x,y,2.5),new Vector3(0,0,1),0,2)
    const hits=ray.intersectObject(house,true).filter(h=>h.point.z>2.7 && h.point.z<4.3)
    assert.equal(hits.length,4)
    for(const [i,z] of [2.8,2.95,4.05,4.20].entries()){
      assert.ok(Math.abs(hits[i].point.z-z)<.001)
      assert.equal(hits[i].object.material.color.getHex(),houseDefaults.trim)
    }
  }
})

test('Пять досок 100 × 20 × 5 см от края террасы на двух косоурах',()=>{
  const house=buildHouse()
  house.updateMatrixWorld(true)
  const stairs=house.getObjectByName('Лестница террасы')
  const boards=stairs.children.find(o=>o.name.startsWith('Доски'))
  const supports=stairs.children.find(o=>o.name.startsWith('Боковые'))
  assert.equal(boards.geometry.attributes.position.count,5*36)
  const b=bounds(boards)
  assert.ok(Math.abs(b.min.x-7)<.002 && Math.abs(b.max.x-8)<.002)
  assert.ok(Math.abs(b.max.z-b.min.z-1)<.001)
  for(let i=0;i<5;i++){
    const x=7.1+i*.2
    const down=new Raycaster(new Vector3(x,2,stepZ+.01),new Vector3(0,-1,0))
    const [top,bottom]=down.intersectObject(boards).map(h=>h.point.y)
    assert.ok(Math.abs(top-floor+.14*i)<.001 && Math.abs(top-bottom-.05)<.001)
    assert.equal(down.intersectObject(supports).length,0)
    for(const s of [-1,1]){
      down.ray.origin.z=stepZ+s*.47
      assert.ok(down.intersectObject(supports).length)
    }
  }
})
