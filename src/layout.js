/* Foldcue: shared geometry, project schema and measured text layout. */
const PAPER = Object.freeze({a4:{w:297,h:210,label:'A4'},letter:{w:279.4,h:215.9,label:'US Letter'}});
const ROWS = [[5,4,3,2],[6,7,8,1]];
const PALETTE = Object.freeze({
  dusk:{label:'Dusk',bg:'#1c2c29',fg:'#f2efd7',accent:'#f3d474'},
  moss:{label:'Moss',bg:'#d4dcc0',fg:'#1d3328',accent:'#765229'},
  sand:{label:'Sand',bg:'#f2e8d0',fg:'#352e26',accent:'#8a462b'},
  lilac:{label:'Lilac',bg:'#ded8eb',fg:'#2c273b',accent:'#65497c'},
  white:{label:'Paper',bg:'#ffffff',fg:'#282828',accent:'#3d574a'}
});
const ART = ['none','moon','steps','moth','leaf','window','map','star','bird','image'];
const TYPE = {small:2.7,standard:3.1,large:3.6};
const ROLE = i=>i===0?'Front cover':i===7?'Back cover':'Inside page';
const LIMIT = 24000000;
const n = x=>+x.toFixed(4);
const has = (map,k)=>Object.hasOwn(map,k);
const escape = s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
function geometry(key='a4', inset=7){
  const {w,h,label}=PAPER[key]??PAPER.a4, pw=w/4, ph=h/2;
  return {w,h,label,pw,ph,inset,slit:{x1:pw,y:h/2,x2:pw*3},panels:ROWS.flatMap((row,r)=>row.map((page,c)=>({page,x:c*pw,y:r*ph,w:pw,h:ph,turn:r===0?180:0})))};
}
function pageSeed(i){return {title:'',body:'',theme:i===0?'dusk':'white',art:'none',image:'',imageFit:'contain'};}
const SAMPLE = [
  ['Night Walk','A pocket field guide to the neighborhood after dusk.','dusk','moon'],
  ['Start slow','Pick a familiar block. Walk for a minute without headphones. Let your eyes settle before you decide what is worth looking at.','sand','steps'],
  ['Look for wings','Watch an outdoor light from a little distance. A moth will often circle once, then disappear into the dark.','lilac','moth'],
  ['Look down','A familiar leaf changes shape when its shadow gets longer. Sketch its outline without naming the tree.','moss','leaf'],
  ['Notice the lights','Look for reflections on ordinary surfaces: a puddle, a railing, the glass of a bus shelter. Find one color the sky no longer has.','sand','window'],
  ['Draw from memory','Without checking a map, draw the turn you almost missed. Put a star where you heard the most interesting sound.','moss','map'],
  ['Take one thing','Choose one detail to describe to someone tomorrow. Not the whole walk. Just the thing you would have passed in daylight.','lilac','star'],
  ['Home again','A small edition for a slow walk.\n\nNotice something twice.','dusk','bird']
];
function fresh(sample=true){
  return {format:'foldcue',version:1,name:sample?'Night Walk':'Untitled zine',paper:'a4',inset:7,type:'standard',guides:true,pages:Array.from({length:8},(_,i)=>sample?({...pageSeed(i),title:SAMPLE[i][0],body:SAMPLE[i][1],theme:SAMPLE[i][2],art:SAMPLE[i][3]}):pageSeed(i))};
}
function validImage(s){return typeof s==='string' && s.length<=3500000 && /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(s);}
function validate(raw){
  if(!raw || raw.format!=='foldcue' || raw.version!==1 || !Array.isArray(raw.pages) || raw.pages.length!==8) throw Error('Choose a Foldcue version 1 project with eight pages.');
  if(typeof raw.name!=='string'||raw.name.length>64||!has(PAPER,raw.paper)||!has(TYPE,raw.type)||![5,7,9,11].includes(raw.inset)||typeof raw.guides!=='boolean') throw Error('The project settings are not valid.');
  let size=0;
  const pages=raw.pages.map((p,i)=>{
    if(!p||typeof p.title!=='string'||p.title.length>100||typeof p.body!=='string'||p.body.length>1200||!has(PALETTE,p.theme)||!ART.includes(p.art)||!['contain','cover'].includes(p.imageFit)||typeof p.image!=='string'||(p.image!==''&&!validImage(p.image))) throw Error('Page '+(i+1)+' has invalid text, style or artwork.');
    size+=p.image.length;
    return {title:p.title,body:p.body,theme:p.theme,art:p.art,image:p.image,imageFit:p.imageFit};
  });
  if(size>LIMIT) throw Error('This project is too large to open.');
  return {format:'foldcue',version:1,name:raw.name,paper:raw.paper,inset:raw.inset,type:raw.type,guides:raw.guides,pages};
}
const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
const graphemes=s=>segmenter?Array.from(segmenter.segment(s),x=>x.segment):Array.from(s);
function wrap(text,width,measure){
  if(!text.trim())return [];
  const lines=[];
  for(const para of text.trim().split(/\r\n?|\n/)){
    const tokens=para.trim().split(/\s+/u).filter(Boolean);let line='';
    if(!tokens.length){lines.push('');continue;}
    for(const word of tokens){
      if(measure((line?line+' ':'')+word)<=width){line+=(line?' ':'')+word;continue;}
      if(line){lines.push(line);line='';}
      if(measure(word)<=width){line=word;continue;}
      for(const ch of graphemes(word)){ if(line&&measure(line+ch)>width){lines.push(line);line='';}line+=ch; }
    }
    lines.push(line);
  }
  return lines;
}
const FONT_BODY='Arial, Helvetica, sans-serif', FONT_TITLE='Georgia, "Times New Roman", serif';
function planPage(p,i,g,type,measure){
  const inset=g.inset, width=g.pw-inset*2, cover=i===0||i===7;
  const titleSize=cover?8.0:6.3, bSize=TYPE[type];
  const artHeight=p.art==='none'?0:(cover?29:23);
  const titleLines=wrap(p.title,width,x=>measure(x,titleSize,'bold',FONT_TITLE));
  const bodyLines=wrap(p.body,width,x=>measure(x,bSize,'normal',FONT_BODY));
  const top=inset+6;
  const titleBase=top+titleSize, afterTitle=titleLines.length?titleBase+(titleLines.length-1)*titleSize*1.04+3:top;
  const artY=afterTitle+1, bodyY=afterTitle+(artHeight?artHeight+4:1)+bSize;
  const step=bSize*1.33, bottom=g.ph-inset-6;
  const overflow=(titleLines.length && afterTitle>bottom) || (artHeight && artY+artHeight>bottom) || (bodyLines.length && bodyY+(bodyLines.length-1)*step+bSize*.19>bottom) ||
    titleLines.some(x=>measure(x,titleSize,'bold',FONT_TITLE)>width+.01) || bodyLines.some(x=>measure(x,bSize,'normal',FONT_BODY)>width+.01);
  return {inset,width,cover,titleSize,bSize,titleLines,bodyLines,titleBase,artHeight,artY,bodyY,step,bottom,overflow:!!overflow};
}
if(typeof module!=='undefined') module.exports={PAPER,ROWS,PALETTE,ART,TYPE,ROLE,n,escape,geometry,fresh,validate,validImage,wrap,planPage};
