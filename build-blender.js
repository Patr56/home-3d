// Blender embeds the local home directory in its default file browser settings.
// Use an isolated workspace so published scenes don't carry the author's paths.
import {execFileSync} from 'node:child_process'
import {copyFileSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'

const dir=mkdtempSync(join(tmpdir(),'home-3d-'))
try{
  mkdirSync(join(dir,'models'))
  for(const name of ['models/home-3d.glb','make_blend.py'])copyFileSync(name,join(dir,name))
  execFileSync('blender',['-b','--factory-startup','--python-exit-code','1','--python','make_blend.py'],{
    cwd:dir,env:{...process.env,HOME:dir,USERPROFILE:dir,PWD:dir},stdio:'inherit'
  })
  copyFileSync(join(dir,'models/home-3d.blend'),'models/home-3d.blend')
}finally{
  rmSync(dir,{recursive:true,force:true})
}
