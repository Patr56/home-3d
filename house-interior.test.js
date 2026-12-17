import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Raycaster,Vector3} from 'three'
import {buildHouse,houseDefaults} from './house.js'
import {areas,doorAt,partitions,rooms,showInterior} from './house-interior.js'

const {floor}=houseDefaults

test('Десять помещений по обмерам и непрерывный пол в выступе комнаты № 7',()=>{
  const house=buildHouse()
  showInterior(house,'inside')
  house.updateMatrixWorld(true)
  assert.deepEqual(areas.map(a=>+a.toFixed(2)),[10.99,9.65,9.65,30.45,5.44,12.25,10.44,4.82,5.06,4.37])
  const walls=house.getObjectByName('Стены и перегородки')
  const deck=house.getObjectByName('Пол дома')
  for(const rects of rooms)for(const [a,b,c,d] of rects){
    const origin=new Vector3((a+c)/2,floor+.8,(b+d)/2)
    const ray=new Raycaster(origin,new Vector3(0,-1,0))
    assert(ray.intersectObject(deck).length>0)
    for(const [x,z,r] of [[1,0,c-origin.x],[-1,0,origin.x-a],[0,1,d-origin.z],[0,-1,origin.z-b]]){
      const across=new Raycaster(origin,new Vector3(x,0,z),0,r-.05)
      assert.equal(across.intersectObject(walls).length,0)
    }
  }
})

test('Восемь проёмов в перегородках, входная дверь и свободный выход из коридора',()=>{
  const house=buildHouse()
  const interior=house.getObjectByName('Помещения дома')
  const doors=interior.children.filter(o=>o.userData.openAngle)
  assert.equal(doors.length,9)
  function check(closed){
    showInterior(house,'inside',closed)
    house.updateMatrixWorld(true)
    for(const [axis,a,b,,, ...openings] of partitions)for(const {center,id} of openings){
      const origin=axis==='x'?new Vector3(a-.17,floor+1.35,center):new Vector3(center,floor+1.35,a-.17)
      const normal=axis==='x'?new Vector3(1,0,0):new Vector3(0,0,1)
      const ray=new Raycaster(origin,normal,0,b-a+.34)
      const hits=ray.intersectObject(interior)
      assert.equal(hits.length>0,closed.has(id),'Проём № '+id)
      if(hits.length)assert.equal(doorAt(house,hits[0],false),id)
    }
    const entry=new Raycaster(new Vector3(3.55,floor+.92,houseDefaults.doorZ),new Vector3(1,0,0),0,.87)
    assert.equal(entry.intersectObject(interior).length>0,closed.has(0))
    const hall=new Raycaster(new Vector3(.35,floor+1.2,2),new Vector3(0,0,1),0,3)
    assert.equal(hall.intersectObject(interior).length,0)
  }
  check(new Set())
  check(new Set([0,2,8]))
  check(new Set(doors.map(o=>o.userData.doorId)))
})

test('Переключение разреза возвращает кровлю, перемычки и исходную дверь на террасу',()=>{
  const house=buildHouse()
  const visible=name=>house.getObjectByName(name).visible
  for(const mode of ['plan','inside',null]){
    showInterior(house,mode)
    assert.equal(visible('Кровля и фасады'),!mode)
    assert.equal(visible('Обозначения на плане дома'),mode==='plan')
    assert.equal(visible('Верх стен и перемычки'),mode!=='plan')
    assert.equal(house.getObjectByName('Дверь Д-2').rotation.y,Math.PI/2)
  }
})
