import {mkdir,readFile,writeFile} from 'node:fs/promises';
const get=k=>readFile(new URL(k,import.meta.url),'utf8');
const [html,style,core,app]=await Promise.all(['src/index.html','src/style.css','src/layout.js','src/app.js'].map(get));
const built=html.replace('/*STYLE*/',()=>style).replace('/*CORE*/',()=>core).replace('/*APP*/',()=>app);
await mkdir(new URL('dist/',import.meta.url),{recursive:true});
await writeFile(new URL('dist/Foldcue.html',import.meta.url),built);
