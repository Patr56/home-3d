import {buildSite} from './site.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {writeFileSync} from 'node:fs'
globalThis.FileReader=class {
 async readAsArrayBuffer(blob){
  this.result=await blob.arrayBuffer()
  this.onloadend()
 }
}
import {setParking} from './parking.js'
const site=buildSite()
site.getObjectByName('Саженец у септика').visible=false
setParking(site,2)
site.getObjectByName('dimensions').removeFromParent()
const glb=await new GLTFExporter().parseAsync(site,{binary:true})
writeFileSync('models/home-3d.glb',Buffer.from(glb))
