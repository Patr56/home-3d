import {houseDefaults} from './house.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {buildSite} from './site.js'
import {showInterior} from './house-interior.js'
import {advance,ground,obstacles,starts} from './walk.js'
import {setParking} from './parking.js'
const site=buildSite()
const house=site.getObjectByName('Жилой дом')
showInterior(house,'walk')
const blocked=obstacles(site)
test('Стартовые точки прогулки свободны',()=>{
  for(const [id,[x,z]] of Object.entries(starts))assert.ok(!blocked(x,z),id)
})
test('От калитки до прихожей можно пройти через открытую дверь',()=>{
  const [x,z]=starts.gate
  const p={x,z}
  const stairZ=starts.steps[1]
  advance(p,-10,0,blocked)
  advance(p,0,stairZ-z,blocked)
  advance(p,-2.8,0,blocked)
  advance(p,0,z-stairZ,blocked)
  advance(p,-3.2,0,blocked)
  assert.ok(Math.abs(p.x-(x-16))<.001)
  assert.ok(house.getObjectByName('Кровля и фасады').visible)
  assert.equal(ground(p.x,p.z,site),houseDefaults.floor)
  const levels=[18.90,18.68,18.48,18.28,18.08,17.88].map(x=>ground(x,stairZ,site))
  for(let i=1;i<levels.length;i++)assert.ok(levels[i]>levels[i-1])
})
test('Перила, стены, машины и закрытая дверь останавливают движение',()=>{
  const p={x:19.2,z:14.5}
  advance(p,-3,0,blocked)
  assert.ok(p.x>17.78 && p.x<18.1)
  assert.ok(blocked(6.78,10))
  assert.ok(blocked(0,20))
  showInterior(house,'walk',new Set([0]))
  setParking(site,2)
  const withCars=obstacles(site)
  assert.ok(withCars(14.9,12.85))
  assert.ok(withCars(23.74,14.25))
})

test('Компостер стоит южнее туалета, стенки останавливают пешехода',()=>{
  const bin=site.getObjectByName('Компостер')
  const wc=site.getObjectByName('Уличный туалет')
  assert.ok(bin.position.z-wc.position.z>1.1)
  assert.ok(Math.abs(bin.position.x-wc.position.x)<.1)
  const p={x:bin.position.x+1.5,z:bin.position.z}
  advance(p,-2,0,blocked)
  assert.ok(p.x>bin.position.x+.5 && p.x<bin.position.x+.8)
})
