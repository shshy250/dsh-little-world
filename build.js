import { build } from 'esbuild'
import { copyFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
export async function compile(dir,name){
  await build({entryPoints:['ui.jsx'],loader:{'.css':'text'},bundle:true,minify:true,format:'cjs',target:'chrome114',outfile:`${dir}/client.js`,external:['react'],banner:{js:`window.__ModuleLoader__.load({id:'${name}',factory(require){const module={exports:{}};`},footer:{js:`return module.exports.default;}});`}})
  await copyFile('node_modules/three/LICENSE',`${dir}/NOTICE.txt`)
}
if(import.meta.url===pathToFileURL(process.argv[1]).href) await compile('bundle','@local/little-world')
