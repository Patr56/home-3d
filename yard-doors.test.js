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

import {Box3,Vector3} from 'three'
import {layoutSpec} from './workshop.js'
for(const [i,layout] of ['4x8-front','4x8-end','3x6-front','3x6-end','4x6-end','4x6-front'].entries()){
  const bath=['garden','original','family','compact','guests','family'][i]
  test('Входы снаружи и внутри · '+layout+' · '+bath,()=>{
    const scene=buildSite(undefined,layout,bath)
    const closed=obstacles(scene)
    setYardDoors(scene,32767)
    const open=obstacles(scene)
    for(const name of ['Теплица 1','Теплица 2','Баня','Мастерская']){
      const unit=scene.getObjectByName(name)
      for(const entry of unit.userData.entries){
        const {id,x,z}=entry
        const point=unit.localToWorld(new Vector3(x,0,z))
        assert.ok(!open(point.x,point.z),name+' · '+id)
        assert.ok(closed(point.x,point.z),name+' · '+id)
        if(id===512||id>1024)continue
        const cross=id===1024||id<128||id===128&&!layoutSpec(layout).along
        const sign=id<128 && x>0?-1:1
        const dx=cross?sign:0,dz=cross?0:sign
        if(id===16||id===64){
          // Approach the partly opened rear door along the narrow fence lane.
          const leaf=unit.children.find(o=>o.userData.yardDoor===id)
          assert.ok(new Box3().setFromObject(leaf,true).min.x>.035)
          const p={x:.4,z:point.z+.82}
          assert.ok(!open(p.x,p.z))
          assert.equal(nearbyDoor(scene,p)?.id,id)
          advance(p,0,-.62,open)
          advance(p,point.x+.48-.4,0,open)
          advance(p,0,-.2,open)
          assert.ok(Math.hypot(p.x-point.x-.48,p.z-point.z)<.001)
          continue
        }
        const p={x:point.x-1.10*dx,z:point.z-1.10*dz}
        assert.equal(nearbyDoor(scene,p)?.id,id)
        advance(p,1.58*dx,1.58*dz,open)
        assert.ok(Math.abs(Math.hypot(p.x-point.x,p.z-point.z)-.48)<.001,name+' · '+id)
      }
    }
  })
}
