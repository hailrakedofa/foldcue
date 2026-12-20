'use strict';
const $=id=>document.getElementById(id);
const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
const measure=(s,mm,weight,family)=>{ctx.font=weight+' '+(mm*4)+'px '+family;return ctx.measureText(s).width/4;};
let project=fresh(), index=0, view='sheet', proof=false, dirty=false, confirmRun=null, imageReq=0, openReq=0;
const artLabel={none:'None',moon:'Moon & hills',steps:'Pavement',moth:'Moth',leaf:'Leaf',window:'Window',map:'Map',star:'Night sky',bird:'Bird',image:'Your image'};
const foldSteps=[
  ['Crease the halves','Fold short edges together, then long edges together. Open the sheet flat between folds.',
   '<rect x="17" y="5" width="66" height="40" rx="2"/><path d="M50 5v40M17 25h66" stroke-dasharray="3 3"/>'],
  ['Make eight panels','Fold both short edges to the middle crease. Unfold. You should see four columns and two rows.',
   '<rect x="17" y="5" width="66" height="40" rx="2"/><path d="M33.5 5v40M50 5v40M66.5 5v40M17 25h66" stroke-dasharray="3 3"/>'],
  ['Cut the middle slit','Fold short edges together again. Starting at the folded edge, cut along the center crease to the next cross crease. Unfold.',
   '<rect x="17" y="5" width="66" height="40" rx="2"/><path d="M33.5 5v40M50 5v40M66.5 5v40M17 25h66" stroke-dasharray="3 3"/><path d="M33.5 25h33" stroke="#a34735" stroke-width="3"/>'],
  ['Open the diamond','Fold long edges together, print side out. Push the two ends toward each other so the slit opens.',
   '<path d="M10 25h24l16-15 16 15h24M34 25l16 15 16-15M18 20l6 5-6 5m64-10-6 5 6 5"/><path d="M50 10v30" stroke-dasharray="3 3"/>'],
  ['Wrap the cover','Collapse the diamond to a cross, then wrap the pages around it so page 1 is the front and page 8 the back.',
   '<path d="M34 5h29l5 5v35H34zM63 5v35H34m34 5h-5M41 14h14m-14 5h10m-10 13h13"/><path d="M30 43V9h4" stroke-dasharray="2 2"/>']
];
$('steps').innerHTML=foldSteps.map(([title,body,art],i)=>'<li><svg aria-hidden="true" viewBox="0 0 100 50" fill="none" stroke="#43614d" stroke-width="1.4" stroke-linejoin="round">'+art+'</svg><strong><small>0'+(i+1)+'</small> '+title+'</strong>'+body+'</li>').join('');
Object.entries(PALETTE).forEach(([v,x])=>$('theme').add(new Option(x.label,v)));
ART.forEach(v=>$('art').add(new Option(artLabel[v],v)));
const imageURLs=new Map();
function screenImage(data){
  if(!imageURLs.has(data)){
    const split=data.indexOf(','), encoded=data.slice(split+1);
    const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
    imageURLs.set(data,URL.createObjectURL(new Blob([bytes],{type:data.slice(5,data.indexOf(';'))})));
  }
  return imageURLs.get(data);
}
function cleanText(s){return escape(s.toWellFormed().replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/g,'\uFFFD'));}
function artMarkup(p,x,y,w,h,t){
  if(p.art==='none'||!h)return '';
  if(p.art==='image')return p.image?'<image href="'+(/^(screen|read)-/.test(t)?screenImage(p.image):p.image)+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" preserveAspectRatio="xMidYMid '+(p.imageFit==='cover'?'slice':'meet')+'" clip-path="url(#art-'+t+')" /><defs><clipPath id="art-'+t+'"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"/></clipPath></defs>':'';
  const design={
    moon:'<circle cx="58" cy="15" r="10"/><path d="M3 40 Q19 17 36 34T68 26Q83 17 97 39M2 45Q23 32 45 43T98 35M8 36L25 20l11 14M35 10h.5M81 8h.5M89 17h.5M22 11h.5"/>',
    steps:'<path d="M4 44h92M15 36h70M25 28h50M35 20h30M43 12h14M50 8L7 45m43-37 43 37M50 8 34 45m16-37 16 37"/><circle cx="50" cy="6" r="2"/>',
    moth:'<path d="M49 27C37 4 13 3 11 13c-1 7 9 21 24 19-11 4-6 14 1 10 7-4 10-10 13-15Zm2 0C63 4 87 3 89 13c1 7-9 21-24 19 11 4 6 14-1 10-7-4-10-10-13-15Zm-1-5v17m0-17c-2-5-5-8-8-10m8 10c2-5 5-8 8-10M28 19l15 7m29-7-15 7"/>',
    leaf:'<path d="M26 44C40 30 48 28 73 8c-4 32-16 42-36 26-12-13 3-21 36-26M38 34l7-18m2 12 12 1m-3-9 2-9m-1 10 11-1"/>',
    window:'<path d="M32 4h36v39H32zM50 4v39M32 22h36M24 43h52M36 18l8-9M54 37l9-10M13 40h5m63 0h6"/>',
    map:'<path d="m19 10 20-5 22 10 20-7v32l-20 7-22-10-20 5zM39 5v32M61 15v32"/><path d="M25 27c17-8 22 12 33 4l14-11" stroke-dasharray="2 2"/><circle cx="72" cy="20" r="4"/>',
    star:'<path d="M50 5v36M32 23h36M38 11l24 24m0-24-24 24M16 15v10m-5-5h10m64 9v12m-6-6h12M76 7h.5M25 36h.5m66-20h.5"/>',
    bird:'<path d="M18 31q14-21 30-5 11-12 25-10-5 13-20 17l12 8-15-2-15 4 10-8Q29 34 18 31Zm55-15 9 3-12 3M52 30h.5"/><path d="M6 43h26m42 0h20"/>'
  };
  const accent=PALETTE[p.theme].accent, k=Math.min(w/100,h/50);
  return '<g transform="translate('+n(x+(w-100*k)/2)+' '+n(y+(h-50*k)/2)+') scale('+n(k)+')" fill="none" stroke="'+accent+'" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+design[p.art]+'</g>';
}
function labelLines(lines,x,y,step,size,family,weight,fill){
  return lines.map((s,i)=>'<text x="'+n(x)+'" y="'+n(y+i*step)+'" fill="'+fill+'" font-size="'+size+'" font-family="'+escape(family)+'" font-weight="'+weight+'" xml:space="preserve">'+cleanText(s)+'</text>').join('');
}
function pageMarkup(p,i,g,plan,key,showProof=false){
  const {inset,width,titleSize,bSize,titleLines,bodyLines,titleBase,artHeight,artY,bodyY,step}=plan;
  const paint=PALETTE[p.theme], cw=g.pw,ch=g.ph;
  const number=String(i+1).padStart(2,'0');
  if(showProof)return '<rect width="'+cw+'" height="'+ch+'" fill="'+paint.bg+'"/><text x="'+cw/2+'" y="'+(ch*.47)+'" text-anchor="middle" fill="'+paint.fg+'" font-size="22" font-family="Georgia, serif">'+number+'</text><path d="M'+(cw/2-6)+' '+(ch*.57)+'l6 -6 6 6m-6-6v13" fill="none" stroke="'+paint.fg+'" stroke-width="1"/><text x="'+cw/2+'" y="'+(ch*.77)+'" text-anchor="middle" font-size="3.3" font-family="Arial" fill="'+paint.fg+'">'+ROLE(i).toUpperCase()+'</text>';
  const clip=key+'-'+number;
  const activeArt=p.art==='image'&&!p.image?{...p,art:'none'}:p;
  const topRule='<path d="M'+inset+' '+n(inset+4)+'H'+n(cw-inset)+'" stroke="'+paint.accent+'" stroke-width=".32"/>';
  return '<rect width="'+cw+'" height="'+ch+'" fill="'+paint.bg+'"/>'+topRule+
  labelLines([i===0?'FRONT COVER':i===7?'BACK COVER':'PAGE / '+number],inset,inset+2.5,0,2.05,FONT_BODY,'bold',paint.fg)+
  '<defs><clipPath id="text-'+clip+'"><rect x="'+inset+'" y="'+n(inset+5.6)+'" width="'+n(width)+'" height="'+n(ch-inset-5.6-(inset+5))+'"/></clipPath></defs>'+
  '<g clip-path="url(#text-'+clip+')">'+labelLines(titleLines,inset,titleBase,titleSize*1.04,titleSize,FONT_TITLE,'bold',paint.fg)+
  artMarkup(activeArt,inset,artY,width,artHeight,clip)+labelLines(bodyLines,inset,bodyY,step,bSize,FONT_BODY,'normal',paint.fg)+'</g>'+
  '<path d="M'+inset+' '+n(ch-inset-4.5)+'H'+n(cw-inset)+'" stroke="'+paint.accent+'" stroke-width=".32"/>'+
  labelLines([number+' / 08'],inset,ch-inset-1,0,1.9,FONT_BODY,'bold',paint.fg);
}
function svgStart(w,h,title,phys=false){
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'"'+(phys?' width="'+w+'mm" height="'+h+'mm"':'')+' role="img"><title>'+cleanText(title)+'</title>';
}
function sheetSVG(project,g,plans,mode){
  const isProof=mode==='proof', isScreen=mode==='screen'||isProof, w=g.w,h=g.h,s=g.slit;
  let out=svgStart(w,h,project.name+' — '+(isProof?'fold proof':'print sheet'),!isScreen);
  const grid=[1,2,3].map(i=>'M'+n(g.pw*i)+' 0V'+h).join(' ')+' M0 '+s.y+'H'+n(s.x1)+' M'+n(s.x2)+' '+s.y+'H'+w;
  for(const {page,x,y,w:pw,h:ph,turn} of g.panels){
    const pos='translate('+n(x)+' '+n(y)+')'+(turn?' rotate(180 '+n(pw/2)+' '+n(ph/2)+')':'');
    out+='<g data-paper-page="'+page+'" data-turn="'+turn+'" transform="'+pos+'">'+pageMarkup(project.pages[page-1],page-1,g,plans[page-1],mode,isProof)+'</g>';
    if(isScreen&&!isProof&&page===index+1)out+='<rect x="'+n(x+.6)+'" y="'+n(y+.6)+'" width="'+n(pw-1.2)+'" height="'+n(ph-1.2)+'" rx=".5" fill="none" stroke="#111e15" stroke-width="1.35"/><rect x="'+n(x+.6)+'" y="'+n(y+.6)+'" width="'+n(pw-1.2)+'" height="'+n(ph-1.2)+'" rx=".5" fill="none" stroke="#dcefa7" stroke-width=".64"/>';
  }
  if(project.guides||isProof){
    out+='<g fill="none" pointer-events="none"><path data-fold-lines="true" d="'+grid+'" stroke="#faf9ef" stroke-width=".78" stroke-dasharray="2.1 1.7"/><path d="'+grid+'" stroke="#354336" stroke-width=".26" stroke-dasharray="2.1 1.7"/><path d="M'+n(s.x1)+' '+s.y+'H'+n(s.x2)+'" stroke="#fffaf0" stroke-width="1.26"/><path data-cut="true" d="M'+n(s.x1)+' '+s.y+'H'+n(s.x2)+'" stroke="#a33222" stroke-width="'+(isProof?'1.06':'.54')+'"/><path d="M'+n(s.x1)+' '+(s.y-1.5)+'v3m'+n(s.x2-s.x1)+' -3v3" stroke="#a33222" stroke-width=".56"/></g>';
  }
  return out+'</svg>';
}
function getPlans(g){
  return project.pages.map((p,i)=>planPage(p.art==='image'&&!p.image?{...p,art:'none'}:p,i,g,project.type,measure));
}
function render(sync=false,printing=false){
  const visibleImages=new Set(project.pages.map(p=>p.image));
  for(const [data,url] of imageURLs)if(!visibleImages.has(data)){URL.revokeObjectURL(url);imageURLs.delete(data);}
  const p=project.pages[index], g=geometry(project.paper,project.inset), plans=getPlans(g);
  const overflow=plans.flatMap((x,i)=>x.overflow?[i+1]:[]);
  if(sync){
    $('name').value=project.name;
    ['title','body','theme','art'].forEach(k=>$(k).value=p[k]);
    $('image-fit').value=p.imageFit;
    ['paper','inset','type'].forEach(k=>$(k).value=project[k]);
    $('guides').checked=project.guides;
  }
  $('image-controls').hidden=p.art!=='image';
  const showingView=view==='read', showingProof=proof&&!showingView;
  $('page-label').textContent='Page '+String(index+1).padStart(2,'0')+' / '+ROLE(index);
  $('earlier').disabled=index===0;$('later').disabled=index===7;
  $('prev').disabled=index===0;$('next').disabled=index===7;
  $('sheet-mode').setAttribute('aria-pressed',String(!showingView));
  $('read-mode').setAttribute('aria-pressed',String(showingView));
  $('reader-controls').hidden=!showingView;
  $('reading-page').textContent=(index+1)+' / 8';
  $('proof').textContent=showingProof?'Return to artwork':'Show fold proof';
  $('preview').classList.toggle('read',showingView);
  $('preview').innerHTML=showingView?svgStart(g.pw,g.ph,'Page '+(index+1)+': '+p.title)+pageMarkup(p,index,g,plans[index],'read')+'</svg>':sheetSVG(project,g,plans,showingProof?'proof':'screen');
  if(showingProof)$('paper-caption').textContent='5 4 3 2 rotated · 6 7 8 1 upright · red line = cut';
  else if(showingView)$('paper-caption').textContent='Reading order · '+ROLE(index);
  else $('paper-caption').textContent=g.label+' · '+g.w+' × '+g.h+' mm · each page '+n(g.pw)+' × '+n(g.ph)+' mm';
  const fit=$('fit');fit.classList.toggle('bad',plans[index].overflow);
  fit.textContent=plans[index].overflow?'Content is outside the safe area. Shorten text, reduce type size or remove art.':p.art==='image'&&!p.image?'Choose a local image, or select different artwork.':'Fits inside the '+g.inset+' mm safe area.';
  const missing=project.pages.flatMap((p,i)=>p.art==='image'&&!p.image?[i+1]:[]);
  const block=overflow.length>0||missing.length>0;
  $('warning').hidden=!block;
  $('warning').textContent=[overflow.length?'Overflow on page'+(overflow.length>1?'s ':' ')+overflow.join(', ')+'. Fix before exporting.':'',missing.length?'Image missing on page'+(missing.length>1?'s ':' ')+missing.join(', ')+'. Choose art or switch to None.':''].filter(Boolean).join(' ');
  $('print').disabled=$('svg').disabled=block;
  if(printing)$('print-sheet').innerHTML=block?'<p style="margin:12mm">Foldcue: fix the flagged pages before printing.</p>':sheetSVG(project,g,plans,'print');
  // Floor by 0.01 mm only in the print box to prevent a stray blank overflow page.
  $('paper-css').textContent='@page{size:'+g.w+'mm '+g.h+'mm;margin:0}@media print{#print-sheet{width:'+g.w+'mm;height:'+n(g.h-.01)+'mm}#print-sheet svg{width:'+g.w+'mm;height:'+g.h+'mm}}';
  [...$('pages').children].forEach((el,i)=>{el.setAttribute('aria-current',String(i===index));el.style.setProperty('--mark',PALETTE[project.pages[i].theme].accent);el.setAttribute('aria-label','Page '+(i+1)+', '+ROLE(i)+(project.pages[i].title?': '+project.pages[i].title:'')+(overflow.includes(i+1)?', content overflows':''));});
}
const status=(text='',error=false)=>{const el=$('notice');el.textContent=text;el.hidden=!text;el.classList.toggle('error',error);};
function install(next){project=next;index=0;view='sheet';proof=false;dirty=false;imageReq++;openReq++;render(true);}
function replace(fn,title){
  if(!dirty){fn();return;}
  confirmRun=fn;$('confirm-title').textContent=title;$('confirm').returnValue='cancel';$('confirm').showModal();
}
$('confirm').querySelector('form').addEventListener('submit',e=>{
  e.preventDefault();const fn=confirmRun;confirmRun=null;$('confirm').close();
  if(e.submitter?.value==='replace')fn?.();
});
$('confirm').addEventListener('cancel',()=>{confirmRun=null;});
for(let i=0;i<8;i++){const b=document.createElement('button');b.type='button';b.textContent=i+1;b.addEventListener('click',()=>{index=i;render(true);});$('pages').append(b);}
$('new').onclick=()=>replace(()=>{install(fresh(false));status('New blank zine. Edit your pages, then save the project to keep it.');},'Start a blank zine?');
$('demo').onclick=()=>replace(()=>{install(fresh());status('Night Walk demo is ready.');},'Restore the demo?');
$('earlier').onclick=()=>swap(-1);$('later').onclick=()=>swap(1);
function swap(d){
  const j=index+d;if(j<0||j>=8)return;
  [project.pages[j],project.pages[index]]=[project.pages[index],project.pages[j]];
  index=j;dirty=true;status('Page content moved to page '+(j+1)+'.');render(true);
  const anchor=$(d<0?'earlier':'later');if(anchor.disabled)$('pages').children[index].focus();
}
$('prev').onclick=()=>{if(index>0){index--;render(true);if(index===0)$('next').focus();}};
$('next').onclick=()=>{if(index<7){index++;render(true);if(index===7)$('prev').focus();}};
$('read-mode').onclick=()=>{view='read';proof=false;render();};
$('sheet-mode').onclick=()=>{view='sheet';proof=false;render();};
$('proof').onclick=()=>{proof=view==='read'?true:!proof;view='sheet';render();};
$('preview').addEventListener('click',e=>{const panel=e.target.closest('[data-paper-page]');if(panel){index=Number(panel.dataset.paperPage)-1;render(true);}});
$('name').addEventListener('input',e=>{project.name=e.target.value;dirty=true;render();});
for(const k of ['title','body','theme','art'])$(k).addEventListener(k==='title'||k==='body'?'input':'change',e=>{project.pages[index][k]=e.target.value;dirty=true;render();});
$('image-fit').addEventListener('change',e=>{project.pages[index].imageFit=e.target.value;dirty=true;render();});
for(const k of ['paper','inset','type','guides'])$(k).addEventListener('change',e=>{
  project[k]=k==='inset'?+e.target.value:k==='guides'?e.target.checked:e.target.value;dirty=true;render();
});
function safeName(name){return name.normalize('NFKD').replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,64).toLowerCase()||'foldcue-zine';}
function download(name,content,mime){
  const url=URL.createObjectURL(new Blob([content],{type:mime})),a=document.createElement('a');
  a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
$('save').onclick=()=>{download(safeName(project.name)+'.foldcue',JSON.stringify(project,null,2),'application/json');dirty=false;status('Project download started. Open the .foldcue file here to keep editing.');};
$('svg').onclick=()=>{if($('svg').disabled)return;const g=geometry(project.paper,project.inset);download(safeName(project.name)+'.svg',sheetSVG(project,g,getPlans(g),'export'),'image/svg+xml');status('Single-sheet SVG download started.');};
$('print').onclick=()=>{if(!$('print').disabled)window.print();};
addEventListener('beforeprint',()=>render(false,true));
addEventListener('afterprint',()=>{$('print-sheet').textContent='';});
$('open').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;const req=++openReq;
  try{
    if(file.size>LIMIT+30000)throw Error('This project exceeds the 24 MB artwork limit.');
    const imported=validate(JSON.parse(await file.text()));
    for(const p of imported.pages){if(p.image){const im=new Image();im.src=p.image;await im.decode();if(!im.naturalWidth||im.naturalWidth>2000||im.naturalHeight>2000)throw Error('A project image is outside the supported size.');}}
    if(req!==openReq)return;
    replace(()=>{install(imported);status('Opened '+(project.name||'untitled zine')+'.');},'Open a different project?');
  }catch(err){if(req===openReq)status('Project not opened. '+(err instanceof SyntaxError?'This is not a readable Foldcue project.':(err.message||'Check the file and try again.')),true);}
};
$('image').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;const target=project.pages[index],req=++imageReq;
  let bitmap;
  try{
    if(file.size>12*1024*1024 || !['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('Use PNG, JPEG or WebP no larger than 12 MiB.');
    const sig=new Uint8Array(await file.slice(0,12).arrayBuffer());
    const string=(start,end)=>String.fromCharCode(...sig.slice(start,end));
    if(!((file.type==='image/png'&&sig[0]===137&&string(1,4)==='PNG')||(file.type==='image/jpeg'&&sig[0]===255&&sig[1]===216)||(file.type==='image/webp'&&string(0,4)==='RIFF'&&string(8,12)==='WEBP')))throw Error('The file does not match its advertised format.');
    bitmap=await createImageBitmap(file);
    if(bitmap.width*bitmap.height>50000000)throw Error('Resize the image to under 50 megapixels first.');
    const imageCanvas=document.createElement('canvas'), scale=Math.min(1,1400/Math.max(bitmap.width,bitmap.height));
    imageCanvas.width=Math.max(1,Math.round(bitmap.width*scale));imageCanvas.height=Math.max(1,Math.round(bitmap.height*scale));
    imageCanvas.getContext('2d').drawImage(bitmap,0,0,imageCanvas.width,imageCanvas.height);
    const data=imageCanvas.toDataURL('image/webp',.9);
    if(!validImage(data))throw Error('The image could not be encoded for the project.');
    if(req!==imageReq||!project.pages.includes(target)||target.art!=='image')return;
    target.image=data;dirty=true;render();status('Image added to page '+(project.pages.indexOf(target)+1)+'.');
  }catch(err){if(req===imageReq)status('Image not added. '+(err.message||'Check the file and try again.'),true);}
  finally{bitmap?.close();}
};
addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
render(true);
