import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// RAV4 MY22 standard body, metres. Axle offsets and trim estimated from photos.
export const rav4={width:1.855,wheelbase:2.69,height:1.685}
export function details(car,part,paint,trim,silver){
  const black=0x171b21, graphite=0x41494e
  const materials=new Map()
  function mesh(parent,geo,color,name=''){
    if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.43,metalness:.25,side:T.DoubleSide}))
    const obj=new T.Mesh(geo,materials.get(color))
    obj.name=name
    obj.castShadow=obj.receiveShadow=true
    parent.add(obj)
    return obj
  }
  // Coordinates on the nose are lateral distance and height.
  function face(x,color,outline,name){
    const shape=new T.Shape(outline.map(([z,y])=>new T.Vector2(z,y)))
    const geo=new T.ExtrudeGeometry(shape,{depth:.009,bevelEnabled:false})
    return mesh(car,geo.rotateY(-Math.PI/2).translate(x,0,0),color,name)
  }
  function symmetric(x,color,half,name){
    face(x,color,[...half,...half.slice().reverse().map(([z,y])=>[-z,y])],name)
  }
  symmetric(-2.272,graphite,[[.39,.947],[.635,.69],[.555,.542],[.41,.515]],'Решётка')
  symmetric(-2.274,black,[[.38,.925],[.61,.69],[.54,.565],[.4,.539]])
  const cells=[]
  for(let i=0;i<6;i++){
    const y=.58+i*.052
    for(let k=-8;k<=8;k++){
      const z=(k+(i%2)*.5)*.068
      if(Math.abs(z)>.55-Math.abs(y-.675)*.95)continue
      cells.push(new T.RingGeometry(.024,.029,6).scale(1.13,1,1).rotateY(-Math.PI/2).translate(-2.286,y,z))
    }
  }
  mesh(car,mergeGeometries(cells),0x343b40)
  symmetric(-2.266,trim,[[.53,.496],[.71,.343],[.51,.299]])
  symmetric(-2.277,silver,[[.54,.366],[.63,.32],[.49,.288]])
  part(car,0xe5e6e3,-2.291,.557,0,.018,.112,.51,.008).name='Передняя табличка'
  for(const [w,h,y] of [[.095,.064,.865],[.039,.061,.865],[.079,.024,.888]]){
    mesh(car,new T.TorusGeometry(1,.058,6,36).scale(w,h,.072).rotateY(Math.PI/2).translate(-2.294,y,0),silver)
  }
  for(const s of [-1,1]){
    const side=(x,c,list,name)=>face(x,c,list.map(([z,y])=>[s*z,y]),name)
    side(-2.268,black,[[.134,.93],[.74,.995],[.821,.94],[.777,.812],[.48,.81]])
    side(-2.278,0xafc2ce,[[.36,.931],[.762,.976],[.793,.932],[.753,.839],[.52,.836]],'Фара')
    side(-2.284,0xf6faff,[[.423,.915],[.742,.955],[.77,.914],[.732,.928],[.47,.89]])
    side(-2.266,trim,[[.671,.672],[.84,.739],[.797,.462],[.629,.447]])
    part(car,0xe3edee,-2.282,.546,s*.742,.021,.054,.084,.01)
    part(car,paint,-1.795,1.052,s*.54,.87,.037,.089,.018).rotation.y=-s*.18
    part(car,trim,.56,1.535,s*.769,2.77,.052,.059)
    part(car,trim,.6,1.048,s*.836,.87,.032,.075)
    part(car,trim,.164,.738,s*.881,.012,.541,.004,.002)
    part(car,trim,1.053,.807,s*.881,.012,.435,.004,.002)
    part(car,trim,.06,.398,s*.881,1.96,.14,.088,.024)
    part(car,silver,.06,.371,s*.923,1.84,.028,.008,.003)
    part(car,trim,1.86,1.313,s*.783,.456,.51,.058,.035).rotation.z=.46
    part(car,paint,1.957,1.281,s*.818,.138,.55,.036,.015).rotation.z=.46
    part(car,0xa32023,2.246,.94,s*.698,.096,.112,.334).name='Фонарь'
    part(car,0xa32023,1.994,.959,s*.883,.391,.095,.044)
    part(car,0xe3e8ec,2.295,.935,s*.694,.01,.031,.24,.004)
    for(const x of [-1.37,rav4.wheelbase-1.37]){
      // Polygonal fender lips around the circular tyres.
      const well=new T.Shape([[-.411,.32],[-.387,.58],[-.24,.759],[.24,.759],[.387,.58],[.411,.32]].map(([u,v])=>new T.Vector2(x+u,v)))
      mesh(car,new T.ShapeGeometry(well).translate(0,0,s*.899),black)
      const contour=[[.47,.31],[.438,.592],[.268,.8],[-.268,.8],[-.438,.592],[-.47,.31],[-.397,.31],[-.363,.566],[-.221,.732],[.221,.732],[.363,.566],[.397,.31]]
      const shape=new T.Shape(contour.map(([u,v])=>new T.Vector2(u+x,v)))
      mesh(car,new T.ExtrudeGeometry(shape,{depth:.0675,bevelEnabled:false}).translate(0,0,s===1?.86:-.9275),trim,'Расширитель арки')
      for(const [c,r,d] of [[black,.364,.226],[silver,.243,.23],[graphite,.225,.233],[silver,.067,.244]]){
        mesh(car,new T.CylinderGeometry(r,r,d,48).rotateX(Math.PI/2).translate(x,.364,s*.802),c)
      }
      const spokes=[]
      for(let j=0;j<5;j++)for(const a of [-1,1])
        spokes.push(new T.BoxGeometry(.033,.193,.009).rotateZ(a*.21).translate(-a*.043,.139,0).rotateZ(j*Math.PI*.4).translate(x,.364,s*.924))
      mesh(car,mergeGeometries(spokes),silver)
    }
  }
  part(car,paint,1.921,1.569,0,.3,.078,1.606,.038)
  part(car,0xad2225,2.074,1.563,0,.012,.026,.52,.005)
}
