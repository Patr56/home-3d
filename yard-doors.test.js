import {test} from 'node:test'
import assert from 'node:assert/strict'
import {buildSite} from './site.js'
import {advance,ground,obstacles,starts} from './walk.js'
import {nearbyDoor,setYardDoors} from './yard-doors.js'
import {setParking} from './parking.js'

const site=buildSite()
setParking(site,2)
for(const [name,id,distance,level] of [['shed6',1,2.38,.25],['shed5',2,1.81,.25],['toilet',4,1.87,.137]]){
  test(name+' · закрытая дверь, вход, закрытие изнутри и выход',()=>{
    const [x,z,dx,dz]=starts[name]
    const p={x,z}
    assert.equal(nearbyDoor(site,p).id,id)
    setYardDoors(site,0)
    const closed=obstacles(site)
    assert.ok(!closed(x,z))
    const blocked={x,z}
    advance(blocked,dx*distance,dz*distance,closed)
    assert.ok(Math.hypot(blocked.x-x,blocked.z-z)<distance-.3)
    setYardDoors(site,id)
    const open=obstacles(site)
    advance(p,dx*distance,dz*distance,open)
    assert.ok(Math.abs(Math.hypot(p.x-x,p.z-z)-distance)<.001)
    assert.equal(ground(p.x,p.z,site),level)
    assert.equal(nearbyDoor(site,p).id,id)
    assert.ok(!closed(p.x,p.z))
    advance(p,-dx*distance,-dz*distance,open)
    assert.ok(Math.hypot(p.x-x,p.z-z)<.001)
  })
}
