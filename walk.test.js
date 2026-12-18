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
  advance(p,-16,0,blocked)
  assert.ok(Math.abs(p.x-(x-16))<.001)
  assert.ok(house.getObjectByName('Кровля и фасады').visible)
  assert.equal(ground(p.x,p.z,site),.5)
  const levels=[19,18.86,18.56,18.26,17.96,17.66].map(x=>ground(x,z,site))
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
