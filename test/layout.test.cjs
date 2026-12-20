const test=require('node:test'), a=require('node:assert/strict');
const {geometry,PAPER,ROWS,TYPE,fresh,validate,validImage,wrap,planPage,escape}=require('../src/layout.js');
const measure=(s,z)=>Array.from(s).length*z*.51;
test('One-sheet imposition uses audited order, exact rotations and joins',()=>{
 for (const k of Object.keys(PAPER)){
  const g=geometry(k), p=g.panels;
  a.deepEqual(p.map(x=>[x.page,x.turn]),[[5,180],[4,180],[3,180],[2,180],[6,0],[7,0],[8,0],[1,0]]);
  for(const [row,cols] of ROWS.entries())for(const [col,num] of cols.entries()){
   const x=p.find(o=>o.page===num);a.equal(x.x,col*g.pw);a.equal(x.y,row*g.ph);a.equal(x.w,g.pw);a.equal(x.h,g.ph);
  }
  a.equal(g.slit.x1,g.w*.25);a.equal(g.slit.x2,g.w*.75);a.equal(g.slit.y,g.h*.5);
  a.ok(Math.abs(p.reduce((s,x)=>s+x.w*x.h,0)-g.w*g.h)<1e-8);
 }
});
test('Numeric geometry fits all supported safe insets',()=>{
 for(const paper of Object.keys(PAPER))for(const inset of [5,7,9,11])for(const type of Object.keys(TYPE)){
  const g=geometry(paper,inset);
  for(const [i,p] of fresh(false).pages.entries()){
   const plan=planPage(p,i,g,type,measure);
   a.ok(plan.width>0);a.ok(plan.bottom>plan.titleBase);a.equal(plan.overflow,false);
  }
 }
});
test('Booklet fallback deliberately yields blank printable pages',()=>{const p=fresh(false);a.equal(p.pages.length,8);a.ok(p.pages.every(x=>!x.title&&!x.body&&x.art==='none'));a.deepEqual(validate(p),p);});
test('All demo pages have distinct art and eight authored text fields',()=>{const p=fresh();a.equal(new Set(p.pages.map(p=>p.art)).size,8);a.ok(p.pages.every(x=>x.title&&x.body));a.deepEqual(validate(p),p);});
test('Wrap preserves paragraph separators and splits unspaced tokens',()=>{a.deepEqual(wrap(' a b  c\nd\r\n\r\ne ',3,s=>s.length),['a b','c','d','','e']);a.deepEqual(wrap('abcdefghij',3,s=>s.length),['abc','def','ghi','j']);a.deepEqual(wrap(' \n ',3,s=>s.length),[]);});
test('Long grapheme sequences stay intact',()=>{ const chars='🇬🇧👩🏽‍🔬é'; a.deepEqual(wrap(chars,1,s=>[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(s)].length),['🇬🇧','👩🏽‍🔬','é']);});
test('Measured layouts block word-width, title, art and body overflow',()=>{
 const g=geometry('letter',11),base=fresh().pages[0];
 a.ok(planPage({...base,title:'N'.repeat(100)},0,g,'large',measure).overflow);
 a.ok(planPage({...base,body:'Line\n'.repeat(180)},0,g,'large',measure).overflow);
 a.ok(planPage({...base,title:'Z'},0,g,'small',s=>s==='Z'?200:1).overflow);
 a.ok(planPage(base,0,{...g,ph:50},'large',measure).overflow);
});
test('Escaping never inserts angle brackets or quote delimiters',()=>{a.equal(escape('"<&>\''),'&quot;&lt;&amp;&gt;&apos;');});
test('Version and finite settings are enforced; no foreign schema fields round trip',()=>{
 const clean=fresh();for(const extra of [{version:2},{name:'a'.repeat(65)},{paper:'constructor'},{paper:'b2'},{guides:1},{type:'toString'},{inset:7.4},{pages:[]}]){
  a.throws(()=>validate({...clean,...extra}));}
 const p=validate({...clean,junk:42,pages:clean.pages.map(x=>({...x,hello:'world'}))});a.deepEqual(p,clean);
});
test('Project rejects invalid image types and per-page values without losing valid blanks',()=>{
 for(const object of [{theme:'__proto__'},{art:'remote'},{imageFit:'weird'},{title:'X'.repeat(101)},{body:'Y'.repeat(1201)},{image:'https://example.invalid/p.png'},{image:'data:image/svg+xml;base64,AAAA'},{image:'data:image/png;base64,!AAA'}]){
  const clean=fresh();Object.assign(clean.pages[0],object);a.throws(()=>validate(clean));
 }
 const clean=fresh();clean.pages[0].art='image';a.deepEqual(validate(clean),clean);
 a.equal(validImage('data:image/webp;base64,V0VCUA=='),true);
 a.equal(validImage('data:image/png;base64,'+'A'.repeat(3500001)),false);
});
test('Property checks: 2,400 deterministic field wraps use every source letter exactly once',()=>{
 let seed=7654832;
 const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
 for(let i=0;i<2400;i++){
  const text=Array.from({length:1+(rng()*25|0)},()=>Array.from({length:1+(rng()*20|0)},()=>String.fromCharCode(97+(rng()*26|0))).join('')).join(' ');
  const width=2+(rng()*70|0), lines=wrap(text,width,x=>x.length);
  a.ok(lines.every(s=>s.length<=width));a.equal(lines.join('').replace(/ /g,''),text.replace(/ /g,''));
 }
});
