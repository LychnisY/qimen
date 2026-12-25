const fs=require('fs')
const read=f=>fs.readFileSync(f,'utf8')
const code=require('esbuild').buildSync({entryPoints:['app.js'],write:false,platform:'browser',bundle:true,minify:true}).outputFiles[0].text
const licenses='tmap-citycoordinate 1.0.1 © wentao (MIT, same terms as below)\n'+['lunar-javascript','3meta'].map(n=>n+'\n'+read('node_modules/'+n+'/LICENSE')).join('\n')
fs.writeFileSync('index.html',read('template.html').replace('/*css*/',()=>read('style.css')).replace('/*js*/',()=>'/*\n'+licenses+'*/\n'+code.replace(/<\/script/gi,'<\\/script')))
