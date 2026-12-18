import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Triangle,Vector3} from 'three'
import {buildSite} from './site.js'
import {settings} from './settings.js'
import {bath} from './bath.js'
import {bathLayouts} from './bath-layouts.js'

// Axis-aligned standing areas in the open cutaway, in local metres.
const routes={
  garden:[
    ['Поперёк предбанника',1.50,3.72,3.56,4.26],
    ['Парная из душевой',1.45,3.48,1.84,2.56],['Душевая',2.80,3.50,1.52,3.65],
    ['Туалет',.38,1.65,3.69,4.37],['Гостиная',3.14,4.54,3.34,4.09]
  ],
  original:[
    ['Поперёк предбанника',1.50,3.88,3.43,4.14],
    ['Парная',1.48,2.19,1.42,3.55],['Душевая',2.90,3.61,1.52,3.55],
    ['Туалет',.38,1.65,3.48,4.20],['Гостиная',3.55,4.79,3.22,3.98]
  ],
  family:[
    ['Поперёк предбанника',1.50,4.12,3.56,4.26],
    ['Парная из душевой',1.45,3.48,1.84,2.56],['Душевая',2.80,3.50,1.52,3.65],
    ['Туалет',.38,1.65,3.69,4.37],['Гостиная',3.55,4.94,3.34,4.09]
  ],
  guests:[
    ['Парная из душевой',1.43,2.13,1.36,3.46],['Душевая',.71,3.30,2.71,3.44],
    ['Туалет',2.88,3.60,.98,3.55],['Гостиная',3.12,4.79,3.30,4.04]
  ],
  compact:[
    ['Поперёк предбанника',1.40,3.37,3.42,4.15],
    ['Парная из душевой',1.17,2.97,1.67,2.37],['Душевая',2.38,3.08,1.52,3.65],
    ['Туалет',.38,1.65,3.48,4.20],['Гостиная',3.12,4.25,3.25,3.95]
  ]
}

for(const [id,{length,rooms,entry}] of Object.entries(bathLayouts)){
  test(id+' · навес, дорожки и доступ к Евролосу',()=>{
    const site=buildSite(undefined,undefined,id)
    site.updateMatrixWorld(true)
    const bounds=name=>new Box3().setFromObject(site.getObjectByName(name),true)
    const unit=bounds('Баня'), lid=bounds('Евролос'), roof=bounds('Навес')
    const [x,w]=settings.neighbour, [z,d]=settings.pedestrian
    assert(unit.min.x>x+(w+settings.pathWidth)/2)
    assert(unit.max.z<z+(d-settings.pathWidth)/2)
    assert(unit.max.x<30.5 && unit.min.z>0)
    // The veranda sits beside the hatch, the main roof beyond it.
    assert(bounds('Кровля бани').min.z-lid.max.z>1.04)
    assert(lid.min.x-bounds('Крытая веранда').max.x>1.15)
    assert(lid.min.x-bounds('Дровник').max.x>1.35)
    const shift=(7-length)/2
    assert(roof.min.z-unit.max.z>.64+shift)
    assert(Math.abs(bounds('Баня в разрезе').min.z-lid.max.z-1.35-shift)<.002)
  })

  test(id+' · мебель и проходы',()=>{
    const unit=bath(id)
    unit.updateMatrixWorld(true)
    const kitchen=rooms[4][1]
    const clearances=[
      ...routes[id],
      ['Вход',entry-.39,entry+.39,3.42,5.05],
      ['Перед холодильником',kitchen+.05,kitchen+.67,.88,1.71],
      ['Перед кухней',kitchen+.69,length-.20,.84,1.61],
      ['От ступеней к веранде',-.69,entry+1.40,5.08,5.78],
      ['К дровнику',-.78,-.07,3.2,5.76],
      ['Перед дровником',-1.57,-.15,3.20,3.95]
    ].map(([label,x1,x2,z1,z2])=>[label,new Box3(new Vector3(x1,.34,z1),new Vector3(x2,2.30,z2))])
    unit.getObjectByName('Верх бани').visible=false
    const tri=new Triangle()
    unit.traverseVisible(obj=>{
      if(!obj.isMesh)return
      const {position}=obj.geometry.attributes
      for(let i=0;i<position.count;i+=3){
        tri.setFromAttributeAndIndices(position,i,i+1,i+2)
        for(const p of [tri.a,tri.b,tri.c])p.applyMatrix4(obj.matrixWorld)
        for(const [label,box] of clearances)assert(!box.intersectsTriangle(tri),label+' / '+obj.parent.name)
      }
    })
    for(const [name,l,t,r,b] of rooms){
      const group=unit.getObjectByName(name==='Туалет'?'Туалет бани':name)
      const {min,max}=new Box3().setFromObject(group,true)
      assert(min.x>=l && max.x<=r && min.z>=t && max.z<=b,name)
    }
  })
}

test('Настил купели находится со стороны сада и вне дорожки к соседям',()=>{
  const site=buildSite()
  site.updateMatrixWorld()
  const tub=new Box3().setFromObject(site.getObjectByName('Купель'),true)
  const [offset,width]=settings.neighbour
  assert.ok(Math.abs(tub.max.x-(offset+(width-settings.pathWidth)/2))<.001)
  assert.ok(tub.min.x>settings.houseX+5.7+settings.apron)
})
