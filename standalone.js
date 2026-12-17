import {build} from 'vite'
import {readFileSync,writeFileSync} from 'node:fs'
const result = await build({build:{write:false,modulePreload:false,cssCodeSplit:false,chunkSizeWarningLimit:850,rolldownOptions:{output:{codeSplitting:false}}}})
const files=(result[0]??result).output
const js=files.find(f=>f.type==='chunk').code
const css=files.find(f=>f.fileName.endsWith('.css')).source
const license=readFileSync('node_modules/three/LICENSE','utf8')
const html=readFileSync('index.html','utf8')
 .replace('</head>',()=>'<meta name="robots" content="noindex, nofollow">\n<!--\n'+license+'\n-->\n</head>')
 .replace('<link rel="stylesheet" href="./style.css">',()=>'<style>'+css+'</style>')
 .replace('<script type="module" src="./main.js"></script>',()=>'<script type="module">'+js.replaceAll('</script','<\\/script')+'</script>')
writeFileSync('docs/index.html',html)
