import {copyFile,mkdir,readFile,writeFile} from 'node:fs/promises'
import {compile} from './build.js'

const dir='npm-release',name='dsh-little-world'
const manifest=JSON.parse(await readFile('bundle/package.json','utf8'))
const patch=await readFile('bundle/cordis.patch.yml','utf8')
if(!patch.includes(manifest.name)) throw Error('Bundle name mismatch')
const publicPatch=patch.replace(manifest.name,name)
delete manifest.private
Object.assign(manifest,{
  name,description:'鲸屿 · A live 3D studio, session island and file constellation for DeepSeek Harness.',
  keywords:['dsh','dsh-plugin','deepseek-harness','threejs','visualization'],
  engines:{dsh:'^0.4.0-rc.2'},publishConfig:{access:'public',registry:'https://registry.npmjs.org/'},
  license:'UNLICENSED',icon:'icon.svg'
})
await mkdir(`${dir}/locale`,{recursive:true})
for(const file of ['index.js','icon.svg','locale/en.json','locale/zh.json','whale.glb','MODEL-CREDITS.md'])await copyFile(`bundle/${file}`,`${dir}/${file}`)
await copyFile('npm-README.md',`${dir}/README.md`)
await writeFile(`${dir}/package.json`,JSON.stringify(manifest,null,2)+'\n')
await writeFile(`${dir}/cordis.patch.yml`,publicPatch)
await compile(dir,name)
