'use strict';
const $=id=>document.getElementById(id),canvas=$('scene'),g=canvas.getContext('2d',{alpha:false}),film=$('film'),hint=$('hint'),back=$('back'),pi=Math.PI,W=941,H=1672;
let live=false,I={},phase='title',paused=false,ready=false,t=0,failTime=0,real=0,prev=0,mode='pick',age=0,selected=-1,wanted=2,lastWanted=-1,errors=0,view=0,facing=0,moveT=0,fromView=0,swipe=0,drag=null,reveal=0,blink=0;
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x)),ease=x=>1-(1-clamp(x))**3,mix=(x,y,z)=>x+(y-x)*z
const keys=[
[254,348,-.44,'M130 138L137 112Q142 95 166 111L176 130Q172 147 185 156L192 181L205 186L225 226Q223 241 244 251Q302 259 304 326Q296 383 240 386C180 391 151 317 188 276L176 235L180 225L167 214L139 153L134 152Z M235 348a19 19 0 1 0 38 0a19 19 0 1 0 -38 0Z'],
[354,311,-.16,'M295 58L306 42L315 45L321 63L333 77L328 94L330 104L341 114L343 129L338 139L345 151L349 182L353 167L358 168L366 203Q392 204 394 224L407 300Q407 321 388 326L322 340Q297 343 294 317L284 243Q281 222 303 213L303 191L312 189Z M321 310Q320 303 327 302L374 293Q381 292 382 301L384 312Q384 318 377 319L329 328Q324 329 322 323Z'],
[471,275,-.035,'M443 34L459 12L464 13L482 36L482 45L472 65L487 84L488 96L476 113L492 133L492 147L481 162L482 171L534 263Q548 299 510 301L431 305Q393 304 407 264L449 174Z M453 275a18 18 0 1 0 36 0a18 18 0 1 0 -36 0Z'],
[586,295,.112,'M582 188L593 72L610 54L620 66L616 80L627 90L627 99L616 109L624 129L617 145L614 164L608 182Q630 185 625 206L654 265Q657 271 648 280L616 320Q608 332 556 320L527 247L562 204L574 199L575 168L581 168Z M569 295a17 17 0 1 0 34 0a17 17 0 1 0 -34 0Z'],
[699,347,.38,'M704 248L728 187L738 186L755 150L760 129L764 117L790 104L797 109L805 136L790 152L790 164L771 200L774 221L780 224L765 267Q789 281 783 301L754 379Q746 399 727 391L652 361Q631 353 640 330L668 260Q675 238 704 248Z M665 346L673 326Q676 319 686 324L726 341Q733 343 730 352L725 368Q723 374 716 371L671 353Z']
].map(([x,y,a,path])=>({x,y,a,path:new Path2D(path),lift:0}));
const route=[null,
 {name:'団地裏口',seconds:12,film:'rain11',entry:'hall',skip:-1.25,base:-1.25,travel:4.6,tip:'紙の形と、鍵の穴を見比べろ'},
 {name:'非常階段',seconds:10,film:'stairs10',entry:'lobby',skip:.75,base:.75,travel:5.84,tip:'上から順に、二つの鍵を開けろ'},
 {name:'エレベーター前',seconds:9,film:'sprint18',entry:'walkway',skip:1.75,base:2.75,travel:5.17,tip:'紙が飛ぶまで３秒。上下の鍵を覚えろ'},
 {name:'803号室',seconds:7.5,film:'sprint18',entry:'entry',skip:3.25,base:2.75,travel:8.53,tip:'紙が飛ぶまで２秒。上下の鍵を覚えろ'}
]
const intro=2.02,runKey='kagi803-run-4n-v1'
const night=n=>'第'+'〇一二三四'[n]+'夜'
let paperAt=Infinity
let stage=1,lockIndex=0,order=[],total=0,misses=0,best=0
let wind=false,paper
const original=keys.slice(),doubleLock=()=>stage>1,upper=()=>doubleLock()&&!lockIndex
const sceneTime=()=>t+route[stage].skip,filmBase=()=>route[stage].base
const limit=()=>route[stage].seconds+intro
const titleLabel=()=>$('day').textContent='八階　／　803号室'
try{best=Number(localStorage.getItem(runKey))||0}catch{}
function remember(){
 if(!best||total<best){best=total;try{localStorage.setItem(runKey,String(best))}catch{}}
}
const shuffle=a=>{
 const b=a.slice()
 for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}
 return b
}
function setupKeys(){
 paperAt=[0,Infinity,Infinity,3,2][stage]
 const pool=Array.from({length:4+stage},(_,i)=>i)
 const eight=[[116,375,-.31],[217,329,-.24],[318,293,-.153],[419,275,-.052],[522,275,.052],[623,293,.153],[724,329,.24],[825,375,.31]]
 const source=shuffle(pool)
 const six=[[171,361,-.422],[288,309,-.262],[410,279,-.089],[531,279,.089],[653,309,.262],[770,361,.422]]
 const seven=[[142,370,-.324],[250,324,-.239],[360,288,-.126],[470,273,0],[581,288,.126],[691,324,.239],[799,370,.324]]
 keys.length=0
 source.forEach((id,i)=>{
  const pos=stage===4?eight[i]:stage===3?seven[i]:stage===2?six[i]:[original[i].x,original[i].y,original[i].a]
  keys.push({x:pos[0],y:pos[1],a:pos[2],lift:0,id,...patterns[id]})
 })
 const picks=shuffle(source.map((_,i)=>i))
 // On later nights the right key always has a near twin, but the two locks
 // use different silhouettes. Paper and ring use the exact same alpha masks.
 const family=[0,1,2,3,4,0,2,3]
 const twin=i=>stage===1||[0,2,3].slice(0,stage-1).includes(family[source[i]])
 const first=picks.find(i=>i!==lastWanted&&twin(i))
 order=[first];lastWanted=first
 if(doubleLock())order.push(picks.find(i=>family[source[i]]!==family[source[first]]&&(stage===2||twin(i))))
 resetTurn();lockIndex=0;wanted=first
 wind=false
 prepareLock()
}
function extraPattern(k){
 const img=layer(372,370),a=img.getContext('2d')
 a.drawImage(k.img,0,0)
 a.beginPath();a.roundRect(149,k===original[3]?282:287,74,42,12)
 a.strokeStyle='#302f29';a.lineWidth=8;a.stroke()
 a.strokeStyle='#b7b7a2';a.lineWidth=3;a.stroke()
 a.globalCompositeOperation='destination-out';a.fill()
 const mask=layer(372,370),m=mask.getContext('2d')
 m.drawImage(img,0,0);m.globalCompositeOperation='source-in';m.fillStyle='#0a110e';m.fillRect(0,0,372,370)
 return {img,mask}
}
let patterns=[]
function doublePanel(c){
 // Copy only the lock from the original steel door. Clear the old plate and reattach it left of the upper cylinder.
 // Move the number plate to the left and feather the surrounding metal.
 for(let i=0;i<9;i++){
  const d=34-i*4
  c.globalAlpha=.09+.89*(i/8)**3
  c.drawImage(I.door,37-d,90-d,201+2*d,130+2*d,292-d,89-d,352+2*d,129+2*d)
 }
 c.globalAlpha=1
 c.save()
 c.shadowColor='#050807';c.shadowBlur=9;c.shadowOffsetY=8
 c.drawImage(I.door,296,91,298,116,104,103,298,116)
 c.restore()
 c.save()
 c.beginPath();c.ellipse(630,191,103,110,0,0,pi*2);c.clip()
 c.drawImage(I.door,0,-218,W,H);c.restore()
 c.save();c.translate(245,548);c.rotate(-.022)
 c.strokeStyle='#5148388c';c.lineWidth=2;c.beginPath();c.moveTo(0,-167);c.lineTo(0,167);c.stroke()
 for(let i=0;i<2;i++){
  c.save();c.translate(i?86:-86,0)
  c.fillStyle='#191b17';c.textAlign='center';c.font='bold 45px "Noto Serif CJK JP",serif'
  c.fillText(i?'下':'上',0,-116)
  c.save();c.translate(0,121);c.scale(.765,.765)
  c.drawImage(keys[order[i]].mask,-186,-309);c.restore()
  if(i===lockIndex){
   c.strokeStyle='#8b2717';c.lineWidth=6;c.beginPath();c.ellipse(0,-132,39,34,-.2,0,pi*2);c.stroke()
  }else if(i<lockIndex){
   c.strokeStyle='#852b1f';c.lineWidth=10;c.lineCap='round';c.beginPath();c.moveTo(-52,-29);c.lineTo(-9,29);c.lineTo(58,-72);c.stroke()
  }
  c.restore()
 }
 c.restore()
 for(let i=0;i<2;i++){
  const y=211+i*218
  c.save();c.translate(477,y)
  c.fillStyle=i===lockIndex?'#d6ceac':'#999d89'
  c.textAlign='center';c.font='bold 42px "Noto Serif CJK JP",serif';c.shadowColor='#000';c.shadowBlur=6;c.fillText(i?'下':'上',0,13)
  if(i===lockIndex){c.fillStyle='#d87d53';c.beginPath();c.arc(39,0,7,0,pi*2);c.fill()}
  c.restore()
 }
}
const left=new Path2D('M-10 670L-10 639L0 630Q13 607 36 577L56 493Q69 432 214 392L284 371L362 373Q402 335 441 338Q475 339 490 376Q497 410 473 440Q573 472 493 531L464 537Q519 582 457 617L420 617Q462 662 402 693L337 718L351 721L305 721L305 850L-12 850Z');
const rim=new Path2D('M372 378C344 270 497 206 546 301C576 360 539 422 476 432');
function resolution(width){
 canvas.width=width;canvas.height=Math.round(width*H/W);g.setTransform(width/W,0,0,canvas.height/H,0,0)
}
resolution(Math.min(900,Math.max(720,Math.round(canvas.clientWidth*(devicePixelRatio||1)))))
function layer(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
function bake(){
 for(const k of keys){
  let c=k.img=layer(372,370),ctx=c.getContext('2d');ctx.save();ctx.translate(186,309);ctx.rotate(-k.a);ctx.translate(-k.x,-k.y);ctx.clip(k.path,'evenodd');ctx.drawImage(I.keys,0,-832);if(k===keys[4]){ctx.globalCompositeOperation='destination-out';ctx.fill(new Path2D('M660 345Q666 326 680 327L727 343Q736 346 731 361L722 375Q720 378 707 373L661 356Z'))}ctx.restore();
  let s=k.mask=layer(372,370),m=s.getContext('2d');m.drawImage(c,0,0);m.globalCompositeOperation='source-in';m.fillStyle='#0b100f';m.fillRect(0,0,372,370)
 }
 patterns=keys.map(k=>({img:k.img,mask:k.mask}))
 patterns.push(extraPattern(keys[0]),extraPattern(keys[2]),extraPattern(keys[3]))
 I.glove=layer(630,840);let h=I.glove.getContext('2d');h.clip(left);h.drawImage(I.keys,0,-832);h.fillStyle='#0b1118';h.beginPath();h.moveTo(294,692);h.quadraticCurveTo(358,733,382,850);h.lineTo(290,850);h.fill()
}
function handKey(n,x,y,r,scale=1,squash=1,mask=false){
 g.save();g.translate(x,y);g.rotate(r);g.scale(scale,scale*squash);let k=keys[n];
 if(!mask){
  g.globalAlpha*=.5;g.drawImage(k.mask,-184,-304);g.globalAlpha*=2
  // Shadow inside the bow keeps the loop behind it from obscuring the clue.
  g.fillStyle='#070e11c4';g.beginPath()
  if(k.id>=5)g.roundRect(-37,k.id===7?-27:-22,74,43,12)
  else if(k.id===1||k.id===4)g.roundRect(-30,-15,60,30,6)
  else g.arc(0,0,18,0,pi*2)
  g.fill()
 }
 g.drawImage(mask?k.mask:k.img,-186,-309);g.restore()
}
const span=(a,b,x)=>smooth((x-a)/(b-a))
const pulse=(x,r)=>Math.exp(-((x/r)**2))
const thumbPath=new Path2D('M186 143Q212 136 240 174Q280 219 308 250L357 288L373 345L292 390L246 296L215 245Q181 213 169 188Q158 157 186 143Z')
function prepareLock(){
 const plate=I.panel||(I.panel=layer(W,H)),c=plate.getContext('2d')
 c.drawImage(I.door,0,0,W,H)
 if(doubleLock())doublePanel(c)
 else{c.save();c.translate(245,665);c.scale(1.04,1.04);c.drawImage(keys[wanted].mask,-186,-309);c.restore()}
 if(stage<4){
  const x=stage===1?440:248,y=stage===1?147:160
  c.save()
  c.translate(x,y)
  for(let j=-48;j<48;j++){
   c.drawImage(I.door,348,147+j,14,1,-91,j,184,1)
  }
  c.fillStyle='#171817';c.font='bold 56px "Noto Serif CJK JP",serif';c.textAlign='center'
  c.fillText(stage===1?'裏 口':stage===2?'階 段':'8 F',0,18)
  c.restore()
  c.save();c.globalCompositeOperation='overlay'
  c.fillStyle=stage===1?'#35799b85':stage===2?'#e78639a3':'#45896a75'
  c.fillRect(0,0,W,H);c.restore()
 }
 if(stage>=3){
  paper=paper||layer(380,445)
  paper.getContext('2d').drawImage(plate,54,321,380,445,0,0,380,445)
  // Reconstruct the steel behind the removable clue from the same door.
  for(let i=0;i<14;i++){
   c.globalAlpha=(i+1)/14
   c.drawImage(I.door,29+i,830+i,428-i*2,522-i*2,29+i,294+i,428-i*2,522-i*2)
  }
  c.globalAlpha=1
 }
 if(I.fingersLit)return
 const thumb=I.thumb=layer(560,560),tc=thumb.getContext('2d')
 tc.clip(thumbPath);tc.drawImage(I.pinch,0,0,560,560)
 const hand=I.fingers=layer(560,560),hc=hand.getContext('2d')
 hc.drawImage(I.pinch,0,0,560,560);
 for(const name of ['handle','fingers','thumb']){
  const img=I[name],c=layer(img.width,img.height),ctx=c.getContext('2d')
  ctx.drawImage(img,0,0);ctx.globalCompositeOperation='source-atop';ctx.fillStyle='rgba(5,18,21,.2)';ctx.fillRect(0,0,c.width,c.height)
  I[name+'Lit']=c
  delete I[name]
 }
}
function sleeve(name,size,offset,skew){
 const img=I[name],n=img.width
 // Continue the textile in the direction of the forearm. All four corners are tangent at the cuff.
 g.save();g.translate(0,size-1)
 g.transform(1,0,skew,1,0,0)
 g.drawImage(img,0,n-2,n,2,0,0,size,offset)
 g.restore()
 g.save();g.translate(size-1,0)
 g.transform(1,.75,0,1,0,0)
 g.drawImage(img,n-2,0,2,n,0,0,offset,size)
 g.restore()
 g.save();g.translate(size-1,size-1)
 g.transform(1,.75,skew,1,0,0)
 g.drawImage(img,n-3,n-3,3,3,0,0,offset,offset)
 g.restore()
 // Ridges and folds follow the diagonal of the extended sleeve rather than the picture edges.
 g.save()
 const knob=name==='handleLit'
 g.translate(size*.82,size*.84)
 g.rotate(-.627)
 const w=size*(knob?.569:.398)
 const h=size*1.35
 g.beginPath();g.moveTo(-w*.42,0);g.lineTo(w*.425,0)
 g.lineTo(w*.59,h);g.lineTo(-w*.59,h);g.closePath();g.clip()
 const cloth=g.createLinearGradient(0,0,0,h)
 cloth.addColorStop(0,'rgba(10,15,27,0)');cloth.addColorStop(.1,'rgba(8,15,26,.18)')
 cloth.addColorStop(.15,'rgba(6,12,23,.87)');cloth.addColorStop(.206,'rgba(17,27,44,.79)')
 cloth.addColorStop(.282,'#070e19');cloth.addColorStop(.41,'#101927');cloth.addColorStop(.58,'#070b14');cloth.addColorStop(1,'#080d17')
 g.fillStyle=cloth;g.fillRect(-w,0,w*2,h)
 const rib=g.createLinearGradient(-w*.56,0,w*.56,0)
 rib.addColorStop(0,'rgba(0,1,5,.44)');rib.addColorStop(.6,'rgba(2,5,9,0)');rib.addColorStop(1,'rgba(2,4,10,.73)')
 g.fillStyle=rib;g.fillRect(-w,h*.11,w*2,h)
 g.restore()
}
function soft(x,y,rx,ry,a){
 g.save();g.translate(x,y);g.scale(rx,ry)
 const d=g.createRadialGradient(0,0,0,0,0,1)
 d.addColorStop(0,'rgba(1,6,7,'+a+')');d.addColorStop(.54,'rgba(1,6,7,'+a*.58+')');d.addColorStop(1,'rgba(1,6,7,0)')
 g.fillStyle=d;g.fillRect(-1,-1,2,2);g.restore()
}
const ringScale=()=>stage===4 ? .757 : stage===3 ? .835 : stage===2 ? .918 : 1
const drawOrder=[null,[0,4,1,3,2],[0,5,1,4,2,3],[0,6,1,5,2,4,3],[0,7,1,6,2,5,3,4]]
function looseKeys(raise,drop,shake){
 g.save()
 g.translate(-145*raise+swipe+shake*Math.sin(real*29),832+5*Math.sin(real*2.8)+190*raise+drop*694+shake*Math.sin(real*37)+reveal*900)
 g.translate(420,410);g.rotate(.01*Math.sin(real*2)+swipe*.0009+.113*raise-.08*drop);g.translate(-420,-410)
 for(const [stroke,w] of [['#14191a',14],['#818983',9],['#d6dcd8',2]]){
  g.strokeStyle=stroke;g.lineWidth=w;g.stroke(rim)
  const a=keys[0],b=keys[keys.length-1]
  g.beginPath();g.moveTo(a.x,a.y);g.bezierCurveTo(a.x+64,441,b.x-64,441,b.x,b.y)
  g.bezierCurveTo(b.x,303,624,265,470,270);g.bezierCurveTo(316,265,a.x,303,a.x,a.y);g.stroke()
 }
 markWrist(260,547)
 g.drawImage(I.glove,0,0)
 for(const i of drawOrder[stage].filter(n=>n!==selected).concat(selected<0?[]:[selected])){
  if(i===selected&&mode!=='pick')continue
  const k=keys[i],lift=k.lift
  const wobble=(mode==='insert'?.087*Math.sin(16*age-i*.31)*span(.12,.3,age)*span(.71,.4,age):0)
  const angle=k.a+Math.sin(real*3.2+i)*.007+swipe*.00075+wobble
  const y=k.y-lift*73
  if(mode==='pick'&&phase==='play'&&view<.02){
   k.hit=onScreen(k.x,y)
   k.tip=onScreen(k.x+Math.sin(angle)*235,y-Math.cos(angle)*235)
  }
  handKey(i,k.x,y,angle,ringScale()*(1+lift*.08))
 }
 g.restore()
}
function heldKey(k,reach,raise,aim,depth,rotation,miss,drop,grip){
 // Stage the bow, the thumb and the far end of the blade separately.
 const arc=Math.sin(pi*raise),align=span(.58,1,raise)
 const height=832+k.y-73*k.lift+reveal*900
 const beforeX=mix(k.x,642,raise)+arc*(k.x>500?54:18)
 const beforeY=mix(height,624,raise)-41*arc
 const x=mix(beforeX,641,align)-60*Math.sin(1.38*rotation)+miss*7+drop*546
 const y=-(upper()?218:0)*raise+mix(beforeY,432+192*(1-depth)+66*depth,align)-60*(1-Math.cos(1.38*rotation))+miss*3+drop*788
 const r=k.a*(1-raise)+.14*arc+.024*miss-.31*drop
 const handSize=1.68+.15*arc-.13*depth+.15*drop
 const handAngle=.012*depth*Math.sin(real*5)+.18*(1-reach)-.12*aim+.79*rotation+.079*miss+.084*arc-.19*drop
 const bowSpin=r+1.38*rotation+miss*.092
 const bowScale=mix(ringScale()*(1+.08*k.lift),1,raise)+.09*arc-.04*depth
 const foreshorten=1-.195*aim-.109*depth
 const bladeScale=mix(1,(192*(1-depth)+66*depth+4)/243,aim)
 const offsetX=470*(1-reach)+19+2*rotation-6*depth
 const offsetY=590*(1-reach)-4+16*depth+7*rotation
 const hx=x+offsetX,hy=y+offsetY
 soft(hx+114,hy+153,301,285,.21+.34*aim)
 soft(x+12,y+21,91,93,.45*depth)
 const drawHand=thumb=>{
  if(reach<.002)return
  g.save();g.translate(hx,hy);g.rotate(handAngle)
  g.transform(handSize*(1-.112*aim),0,-.113*handSize*rotation,handSize,0,0)
  g.translate(-195,-172)
  if(thumb){
   g.translate(325,301);g.rotate((1-grip)*-.059+.023*rotation-.012*depth);g.translate(-325,-301)
   g.drawImage(I.thumbLit,0,0)
  }else{
   if(reach>.38)markWrist(258,318)
   g.drawImage(I.fingersLit,0,0)
   sleeve('fingersLit',560,1250,.59)
  }
  g.restore()
 }
 drawHand(false)
 // The shaft slides through a fixed slot, leaving the bow outside the cylinder.
 const shaft=192*(1-depth)+66*depth
 g.save();g.translate(x,y);g.rotate(bowSpin)
 if(align>.001){
  g.beginPath();g.rect(-235,-shaft-330*(1-align),470,560);g.clip()
 }
 const width=bowScale*(1-.62*aim)
 g.transform(width,0,.045*arc,bladeScale,0,0)
 g.drawImage(k.mask,0,0,372,248,-182,-307,372,248)
 g.drawImage(k.img,0,0,372,248,-186,-309,372,248)
 g.restore()
 g.save();g.translate(x,y);g.rotate(bowSpin)
 g.scale(bowScale*(1-.217*aim+.12*rotation),bowScale*foreshorten)
 for(let i=5;i>=1;i-=2)g.drawImage(k.mask,0,215,372,155,-186+i,-94+i,372,155)
 g.drawImage(k.img,0,215,372,155,-186,-94,372,155)
 g.restore()
 if(aim>.01){
  g.save();g.globalAlpha=aim*.75
  g.translate(x,y);g.rotate(bowSpin)
  g.strokeStyle='#c1cfc2';g.lineWidth=2.2
  g.beginPath();g.moveTo(-14,-48);g.lineTo(-14,-36);g.stroke();g.restore()
 }
 drawHand(true)
}
function cylinder(angle){
 g.save();g.translate(640,upper()?208:426);g.rotate(angle)
 g.beginPath();g.arc(0,0,36,0,pi*2);g.clip()
 g.drawImage(I.door,-640,-426,W,H);g.restore()
}
// Project the steel panel about a hinge beyond the left edge of the view.
function note(g){
 const u=clamp((t-intro-paperAt)/.47)
 if(u>=1)return
 const flap=span(paperAt-.36,paperAt,t-intro)
 g.save()
 g.translate(244+u*u*1050,543+340*u-225*Math.sin(pi*u))
 g.rotate(.029*flap*Math.sin(real*23)+1.56*u)
 g.shadowColor='#000b';g.shadowBlur=9+22*u;g.shadowOffsetY=14+20*u
 g.beginPath();g.moveTo(-174,-206);g.lineTo(-56,-202);g.lineTo(-54,-217);g.lineTo(66,-215);g.lineTo(66,-202);g.lineTo(178,-197);g.lineTo(168,209);g.lineTo(-158,210);g.closePath()
 g.fillStyle='#716f63';g.fill();g.clip();g.shadowColor='transparent'
 if(!flap&&!u)g.drawImage(paper,-190,-222)
 else for(let i=0;i<20;i++){
  const k=i/19,x=(6*flap+41*u)*k*k*Math.sin(real*21-3*k)
  g.drawImage(paper,0,i*22,380,23,-190+x,i*22-222,380,23)
 }
 g.restore()
}
function doorway(pull,step){
 const theta=pull*1.37,cs=Math.cos(theta),sn=Math.sin(theta)
 const projection=u=>{
  const s=1/(1-.30*sn*u)
  const right=849-1060*(1-cs)-219*sn-150*step
  return [right+(u-1)*854*cs*s,402+(1-s)*176,s]
 }
 const [edge,top,z]=projection(1)
 if(pull<=0){g.drawImage(I.panel,0,0);if(stage>=3&&phase!=='win')note(g);return {x:678,y:718,s:1}}
 // The interior drifts more slowly than the near jamb as the player steps in.
 const size=1.03+.197*step,shift=81*(1-pull)-59*step
 g.drawImage(I[route[stage].entry],shift-(size-1)*362,-(size-1)*782+18*Math.sin(step*pi*2),W*size,H*size)
 g.fillStyle='rgba(1,6,6,'+(.5*(1-pull)+.07)+')';g.fillRect(-100,-100,W+200,H+200)
 const jamb=849+230*step
 g.drawImage(I.door,858,0,83,H,jamb,0,116,H)
 g.fillStyle='#0b1111';g.fillRect(jamb-11,0,16,H)
 g.fillStyle='#77796a';g.fillRect(jamb-10,0,2,H)
 g.fillStyle='#272e2a';g.fillRect(jamb-11,632,16,99)
 const shade=g.createLinearGradient(edge,0,edge+300,0)
 shade.addColorStop(0,'rgba(0,3,3,.93)');shade.addColorStop(1,'rgba(0,3,3,0)')
 g.fillStyle=shade;g.fillRect(edge-2,0,302,H)
 // Strips meet at projected boundaries, with a subpixel overlap to avoid seams.
 for(let i=0;i<32;i++){
  const u=i/32,[x,y,s]=projection(u),[nx]=projection((i+1)/32)
  if(nx<0)continue
  const sy=(y-402*s)
  g.drawImage(I.panel,854*u,0,854/32+1,H,x,sy,nx-x+1.1,H*s)
 }
 g.fillStyle='rgba(5,12,13,'+(.51*pull)+')';g.fillRect(-100,-100,edge+100,H+200)
 const w=1+67*sn,metal=g.createLinearGradient(edge,0,edge+w,0)
 metal.addColorStop(0,'#4c5350');metal.addColorStop(.06,'#17201d');metal.addColorStop(.64,'#303934');metal.addColorStop(1,'#0b100e')
 g.fillStyle=metal;g.fillRect(edge-1,-100,w,H+200)
 for(const py of doubleLock()?[209,427,681]:[427,681]){
  const y=top+(py-402)*z
  g.fillStyle='#5a5d51';g.fillRect(edge+w*.22,y-53*z,w*.55,106*z)
  g.fillStyle='#141815';g.fillRect(edge+w*.25,y-24*z,w*.49,48*z)
  g.fillStyle='#999889';g.fillRect(edge+w*.27,y-21*z,w*.28,42*z)
 }
 const [x,y,s]=projection(678/854)
 return {x:x-26*sn,y:y+(718-402)*s,s}
}
function handleHand(at,clock,pull){
 const take=span(.328,.529,clock),grip=span(.474,.607,clock)
 if(take<=0||pull>.965)return
 const rot=.565*span(.56,.75,clock)-.091*span(.748,.851,clock)-.247*span(.981,1.21,clock)
 const x=at.x+(1-take)*557,y=at.y+(1-take)*392
 const scale=at.s*(.606+.038*(1-grip))
 soft(x+35,y+114,246*at.s,284*at.s,.54)
 g.save();g.translate(x,y)
 g.rotate(rot-.208*(1-take)+.115*pull)
 g.scale(scale,scale)
 g.translate(-433,-445)
 // Close the fingers over the rim while the forearm follows the moving latch.
 const img=I.handleLit
 g.save()
 if(grip<1){
  g.beginPath();g.rect(-500,-500,2600,2700)
  const opening=1-span(.55,1,grip)
  g.moveTo(425+opening*147,401)
  g.ellipse(425,401,opening*147,opening*163,0,0,pi*2)
  g.clip('evenodd')
 }
 g.drawImage(img,0,0,1254,1254);g.restore()
 sleeve('handleLit',1254,2900,.49)
 g.restore()
}
function lockScene(){
 const won=phase==='win',swapping=mode==='between',clock=won?failTime:swapping?age:0,wrong=mode==='wrong'
 const active=mode!=='pick',go=mode==='insert',s=go?age:active?.67:0
 const backOut=wrong?span(.37,.897,age):0
 const reach=span(0,.171,s)*(wrong?span(1,.798,age):1)
 const grip=span(.082,.187,s)*(wrong?span(.897,.802,age):1)
 const raise=span(.131,.492,s)*(1-backOut)
 const aim=span(.272,.485,s)*(wrong?span(.756,.421,age):1)*span(.316,.179,clock)
 const push=span(.491,.652,s)*span(.255,.132,clock)*(wrong?.52*span(.477,.312,age):go&&selected!==wanted?.52:1)
 const turn=(won||swapping)?span(.156,.031,clock):mode==='turning'?1+.036*pulse(age-.055,.033):mode==='turn'?twist:0
 const j=wrong?Math.sin(43*age)*span(.436,0,age):0
 const pull=span(.83,1.554,clock),step=span(1.248,1.979,clock),drop=span(.192,.358,clock)
 const close=span(.153,.58,s)*(1-backOut)*span(swapping?.421:.578,.19,clock)
 const zoom=1+.187*close+(won?.078*span(.27,.54,clock):0)-.048*pull+.035*step
 const kick=pulse(s-.647,.017)*(go?1:0)+pulse(clock-.741,.035)+pulse(clock-.88,.04)
 g.save()
 g.translate(470-79*close-(won?37*span(.28,.52,clock):0)+45*pull+kick*2,836+(upper()?143:104)*close+13*clock-17*step+4*kick+14*j)
 g.rotate(.014*close-.022*turn+.024*pull-.032*step)
 g.scale(zoom,zoom);g.translate(-470,-836)
 if(stage===4&&!won){
  const trembling=2.9+6.3*span(2,7.8,t-intro)
  g.translate(trembling*(Math.sin(real*32)+.55*Math.sin(real*21)),trembling*.67*Math.sin(real*47))
 }
 const knob=doorway(pull,step)
 if(pull<=0)cylinder(1.38*turn+ .058*j)
 if(clock<.65)looseKeys(raise*(swapping?span(.41,.16,clock):1),won?span(.015,.459,clock):0,Math.max(0,sceneTime()-9)*.9)
 if(active&&selected>=0&&clock<.358)heldKey(keys[selected],reach,raise,aim,push,turn,j,drop,grip)
 if(won)handleHand(knob,clock,pull)
 if(phase==='play'&&mode==='turn')showTurn()
 g.restore()
 g.restore()
}
let resultText='',resultId=0
function showResult(success){
 // The upper deadbolt counts the moment it reaches its stop, including the switch animation.
 const changing=upper()&&(mode==='between'||mode==='turning')
 const count=success?7:[0,0,1,3,5][stage]+lockIndex+Number(changing)
 const mistakes=success?misses:misses+errors
 const place=route[stage].name
 const headline=success?'無事に帰宅した。':place+'で捕まった。'
 const detail=success?'解錠タイム '+total.toFixed(2)+'秒':count===6?'あと1本で帰れたのに。':''
 resultText=['『玄関の鍵が開かない』',headline,detail,'解錠 '+count+'/7　ミス '+mistakes+'回','#玄関の鍵が開かない'].filter(Boolean).join('\n')
 resultId++
 $('solved').textContent='解錠 '+count+' / 7'
 $('marks').innerHTML=Array.from({length:7},(_,i)=>'<i class="'+(i<count?'ok':i===count?'next':'')+'"></i>').join('')
 // Only result text is shared. Never include the private page address or its parameters.
 $('shareX').href='https://twitter.com/intent/tweet?text='+encodeURIComponent(resultText)
 $('notice').textContent='ゲームのURLは含まれません'
 $('manual').hidden=true;$('manual').value=resultText
 $('end').classList.toggle('manual',false)
 $('end').scrollTop=0
 return changing
}
$('copyResult').onclick=async()=>{
 if(!done||!resultText)return
 const id=resultId
 let copied=false
 try{
  await navigator.clipboard.writeText(resultText)
  copied=true
 }catch{}
 if(id!==resultId||!done)return
 const manual=$('manual')
 if(!copied){
  manual.hidden=false
  $('end').classList.toggle('manual',true)
  manual.focus();manual.select()
  manual.setSelectionRange(0,manual.value.length)
  try{copied=!!document.execCommand('copy')}catch{}
 }
 manual.hidden=copied
 $('end').classList.toggle('manual',!copied)
 $('notice').textContent=copied?'結果をコピーしました':'下の文を長押ししてコピーしてください'
}
function outcome(success){
 const changing=showResult(success)
 $('label').textContent=success?'八階　／　803号室':night(stage)+'　'+route[stage].name
 $('retry').disabled=false
 $('retry').textContent=success?'もう一度帰る':'裏口からやり直す'
 $('result').textContent=success?'帰宅した。':'間に合わなかった'
 if(success){
  remember()
  $('desc').innerHTML='解錠 '+total.toFixed(2)+' 秒　／　間違い '+misses+' 回<br>最短記録　'+best.toFixed(2)+' 秒'
 }else{
  const key=doubleLock()?(upper()&&!changing?'上':'下')+'の鍵':'正解'
  $('desc').innerHTML=route[stage].name+'で捕まった。<br>'+key+'は左から '+((changing?order[1]:wanted)+1)+' 本目。'
 }
}
function switchLock(){
 resetTurn()
 lockIndex=1;wanted=order[1];selected=-1;age=0;mode='pick'
 for(const k of keys)k.lift=0
 prepareLock();message()
}
// Keep the current corridor and the complete grab available even when mobile video stalls.
function loadImage(name){
 return new Promise((resolve,reject)=>{
  const img=new Image()
  if(name==='storm11')img.fetchPriority='high'
  img.onload=()=>resolve(img)
  img.onerror=reject
  img.src=name+'.webp'
 })
}
// The short clip starts immediately. The full movie is buffered while playing.
const entryFilm=$('entryFilm')
let entrance=null,entering=false
function prepareEntrance(){
 if(entrance&&!entryFilm.error)return entrance
 const url='rain-first.mp4'
 const attach=src=>{
  entryFilm.muted=true;entryFilm.playsInline=true
  entryFilm.onerror=src===url?null:()=>attach(url)
  entryFilm.src=src;entryFilm.load()
 }
 if(!window.URL?.createObjectURL){attach(url);return}
 const request=new AbortController()
 const timeout=setTimeout(()=>request.abort(),9000)
 entrance=fetch(url,{signal:request.signal}).then(r=>{
  if(!r.ok)throw Error('entry')
  return r.blob()
 }).then(data=>{
  if(!data.size||data.type.startsWith('text/'))throw Error('entry type')
  attach(URL.createObjectURL(data.slice(0,data.size,'video/mp4')))
 }).catch(()=>attach(url)).finally(()=>clearTimeout(timeout))
 return entrance
}
const chase={el:film,atlas:'rain11',cols:16,fps:15}
let clip=chase,front=false,done=false,lastSeek=-1
let sheetReady=false,loadId=0
let reel=null
// A local MP4 lets a turn or grab seek immediately, even without HTTP range support.
// Retain one movie, including on retry. Allow direct playback if a blob cannot be used.
function prepareMovie(n){
 const name=route[n].film
 if(reel?.name===name&&!film.error)return reel.ready
 const old=reel, url=name+'.mp4?v=15'
 const job=reel={name,url}
 film.pause()
 film.onerror=null;film.onloadedmetadata=null
 old?.abort?.abort()
 if(old&&film.removeAttribute){
  // A slow download must never replay the previous corridor on the next stage.
  film.removeAttribute('src');film.load()
 }
 if(old?.blob)URL.revokeObjectURL(old.blob)
 const initial=0
 function attach(src){
  if(reel!==job)return
  film.onerror=src===url?null:()=>attach(url)
  film.onloadedmetadata=()=>{
   if(reel!==job)return
   if(!done&&!paused&&stage===n&&(phase==='play'||phase==='lose')){
    if(parked){try{film.currentTime=grabOffset-filmBase()}catch{}}
    else if(!entering)playClip(chase,playbackTime())
   }else try{film.currentTime=initial}catch{}
  }
  film.muted=true;film.playsInline=true
  film.src=src;film.load()
 }
 if(!window.URL?.createObjectURL){attach(url);return}
 job.abort=new AbortController()
 job.ready=new Promise(resolve=>{
  let finished=false
  function complete(){
   if(finished)return
   finished=true;clearTimeout(timer);resolve()
  }
  const timer=setTimeout(()=>{if(reel===job&&!job.blob){job.abort.abort();attach(url)}complete()},9000)
  fetch(url,{signal:job.abort.signal}).then(async response=>{
   if(!response.ok)throw Error('movie fetch')
   const data=await response.blob()
   if(!data.size||data.type.startsWith('text/'))throw Error('movie type')
   if(reel!==job||finished)return
   job.blob=URL.createObjectURL(data.type==='video/mp4'?data:data.slice(0,data.size,'video/mp4'))
   attach(job.blob)
  }).catch(()=>{if(!finished&&reel===job)attach(url)}).finally(complete)
 })
 return job.ready
}
function setFootage(n){
 const file=route[n].film
 if(ready)fx.preload(n)
 const id=++loadId
 if(file!==chase.atlas){
  delete I[chase.atlas];delete I[chase.atlas+'-end']
  chase.atlas=file;chase.cols=n>=3?14:16
 }
 const hd=n===1?prepareEntrance():prepareMovie(n)
 const room=route[n].entry
 const roomImage=I[room]||loadImage(room)
 const controls=[$('start'),$('retry')],labels=['帰宅する',done?(phase==='win'?'もう一度帰る':'裏口からやり直す'):'もう一度遊ぶ']
 const enable=ok=>{
  if(n===1)controls.forEach((b,i)=>{b.disabled=!ok;b.textContent=ok?labels[i]:'読み込み中'})
 }
 if(I[file]&&I[file+'-end']&&I[room]&&!hd){sheetReady=true;enable(true);if(n===1)prepareMovie(1);return}
 sheetReady=false;enable(false)
 Promise.all([I[file]||loadImage(file),I[file+'-end']||loadImage(file+'-end'),hd,roomImage]).then(([img,tail,,inside])=>{
  if(id!==loadId)return
  I[room]=inside;I[file]=img;I[file+'-end']=tail;sheetReady=true;enable(true)
  if(n===1)prepareMovie(1)
 }).catch(()=>{
  if(id!==loadId)return
  if(n!==1){fx.stop();phase='title';stage=1;titleLabel();done=false;screen();paint()}
  controls.forEach(b=>{b.disabled=false;b.textContent='再読み込み'})
 })
}
const contact=12.77
const lossStart=()=>(front?contact:grabOffset)-filmBase()
// A gentler approach fills the extra second at the lift. Both chases
// reach the same full-speed capture frames without a freeze or a cut.
const approachingLift=()=>stage===3&&phase==='play'&&t<4
const playbackTime=()=>phase==='lose'?lossStart()+failTime:approachingLift()?t*.75:sceneTime()-filmBase()
let useFrames=false,parked=false
// Door-side audio begins 79 frames before the face fills the screen.
const grabOffset=692/60
const grabLength=77/30
let recoverAt=0
function advanceLoss(dt){
 // Match the audio clock even when mobile video cannot deliver 30 fps.
 // A failed seek falls back to the matching grab frame, never a shorter clip.
 const v=clip.el,duration=grabLength-(front?contact-grabOffset:0)
 failTime=Math.min(duration,failTime+dt)
 const delta=v.currentTime-lossStart()-failTime
 const flowing=!v.error&&!v.seeking&&!v.paused&&v.readyState>=2
 useFrames=!flowing||Math.abs(delta)>.105
 if(useFrames&&!v.error&&!v.seeking&&v.readyState>=1&&failTime>=recoverAt&&duration-failTime>.08){
  recoverAt=failTime+.24
  playClip(clip,lossStart()+failTime)
 }
 return failTime>=duration
}
function playClip(next,at){
 clip=next;parked=false;lastSeek=at-.5
 entering=stage===1&&phase==='play'&&at<2
 clip.el=entering?entryFilm:film
 entryFilm.classList.toggle('current',entering)
 film.classList.toggle('current',!entering)
 const video=clip.el
 at=Math.max(0,at)
 video.muted=true
 try{if(video.readyState<1||Math.abs(video.currentTime-at)>.015)video.currentTime=at}catch{}
 video.playbackRate=approachingLift() ? .75 : 1
 try{const p=video.play();if(p)p.catch(()=>{})}catch{}
}
function stopClips(){film.pause();entryFilm.pause()}
function syncClip(){
 // Keep the game clock and footsteps running while the corridor is offscreen.
 if(!facing&&view<.5){
  if(!parked){
   stopClips();parked=true;entering=false;clip.el=film
   // Prime the exact frame needed if the player is grabbed at the door.
   try{if(film.readyState>=1)film.currentTime=grabOffset-filmBase()}catch{}
  }
  return
 }
 if(parked||(entering&&playbackTime()>=2)){playClip(clip,playbackTime());return}
 const el=clip.el,at=playbackTime()
 const rate=approachingLift() ? .75 : 1
 if(el.playbackRate!==rate)el.playbackRate=rate
 if(el.readyState<1||el.seeking||at-lastSeek<.48||el.ended)return
 if(el.paused||Math.abs(el.currentTime-at)>.105){
  lastSeek=at
  try{el.currentTime=Math.max(0,at);if(el.paused)el.play()?.catch(()=>{})}catch{}
 }
}
function synced(){
 if(phase==='lose'&&useFrames)return false
 const v=clip.el
 return v.readyState>=2&&!v.paused&&!v.seeking&&Math.abs(v.currentTime-playbackTime())<.145
}
// The same light and vanishing point as the first chase.
const rainField=(()=>{
 let seed=119
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 return Array.from({length:1140},()=>{
  const d=1.73+rand()**1.26*12
  return [rand()*W,rand(),1.68*666/d,rand()*3+7.1]
 })
})()
function rainyEntrance(){
 g.drawImage(I.storm11,0,0,W,H)
 g.save()
 g.fillStyle='#0114102e';g.fillRect(0,0,W,H)
 g.globalCompositeOperation='lighter'
 const windSlope=.047+.014*Math.sin(real*1.7)
 for(let b=0;b<3;b++){
  g.beginPath()
  for(let i=b*380;i<b*380+380;i++){
   const [u,r,f,v]=rainField[i],bottom=744+1.47*f
   const y=168+((r+real*f*v/(bottom-168))%1)*(bottom-168)
   const x=u+windSlope*(y-355)
   if((x<420&&y>259+x*.71&&f<254)||(x>662&&f<226)||(y>745&&Math.abs(x-492)>32+.76*(y-740)))continue
   if(b===2&&((x-520)**2+(y-454)**2*.46>173**2))continue
   const h=Math.min(74,f*v*.014)
   g.moveTo(x,y);g.lineTo(x-.047*h,Math.max(163,y-h))
  }
  g.lineWidth=[1.27,1.83,1.56][b]
  g.strokeStyle=['#accdd120','#c6d5de18','#d4f5f984'][b]
  g.stroke()
 }
 for(let j=0;j<96;j++){
  const [u,r,f,v]=rainField[j],a=(r+real*(.61+v*.093))%1
  const y=760+f*1.64,x=500+(u/W-.5)*(y-741)*1.31
  const radius=(y-737)*.084*a+.71
  g.beginPath();g.ellipse(x,y,radius,radius*(y-740)/1200,0,.1,Math.PI*1.87)
  g.globalAlpha=(1-a)*.41;g.strokeStyle='#b7dcdc';g.lineWidth=1.4;g.stroke()
  if(a<.18)g.fillRect(x,y-a*51,2,3)
 }
 g.restore()
}
// Look past the lift into the lit passage. Use the moving chase footage
// throughout, including when the player turns back during the last second.
const atLift=()=>stage===3&&phase==='play'&&t<9.6
function corridor(){
 if(!atLift()){filmFrame();return}
 if(!I.landing){
  const layerImage=I.landing=layer(W,H),c=layerImage.getContext('2d')
  c.drawImage(I.lobby,0,0,W,H)
  // Between the post boxes and the lift jamb. Feather the floor reflection.
  const opening=c.getImageData(304,540,222,515)
  for(let y=0;y<515;y++){
   const alpha=255*(1-span(0,32,y)*span(514,346,y))
   for(let i=0;i<222;i++)opening.data[4*(y*222+i)+3]=alpha
  }
  c.putImageData(opening,304,540)
  for(const x of [304,526]){
   const d=x===304?1:-1,shade=c.createLinearGradient(x,0,x+18*d,0)
   shade.addColorStop(0,'#030706a0');shade.addColorStop(1,'transparent')
   c.fillStyle=shade;c.fillRect(x,540,18*d,452)
  }
 }
 const pan=span(0,1.53,t)
 const push=span(1.4,9.6,t),rush=span(7.35,9.6,t)
 const z=1.38+.72*push+2.29*rush
 const x=mix(470+(415-595)*z,470,pan)
 const y=mix(760,836,push)
 const scale=mix(.47,1,(z-1.38)/3.01)
 g.save();g.translate(x,y);g.scale(scale,scale)
 g.translate(-W/2,-H/2)
 filmFrame()
 g.restore()
 g.save();g.globalAlpha*=1-span(9.26,9.6,t)
 g.drawImage(I.landing,x-415*z,y-766*z,W*z,H*z);g.restore()
}
function filmFrame(){
 if(phase==='title'){rainyEntrance();return}
 if(synced()){g.drawImage(clip.el,0,0,W,H);return}
 const at=playbackTime()
 const end=at>=grabOffset-filmBase()-1e-6
 const sheet=I[clip.atlas+(end?'-end':'')],cols=end?11:clip.cols
 const sw=sheet.width/cols,sh=sw*16/9
 const seconds=end?at+filmBase()-grabOffset:at
 const f=Math.min(Math.round(sheet.height/sh)*cols-1,Math.max(0,Math.floor(seconds*(end?30:clip.fps))))
 g.drawImage(sheet,f%cols*sw,Math.floor(f/cols)*sh,sw,sh,0,0,W,H)
}
// Keep the actual final door frame, including the order, grip and rotation of its keys.
let lastDoor=null,gripX=270,gripY=1380
function captureDoor(){
 lastDoor=layer(canvas.width,canvas.height)
 lastDoor.getContext('2d').drawImage(canvas,0,0)
}
// Track contact in the same canvas transform that drew the visible hand.
function markWrist(x,y){
 const m=g.getTransform()
 const px=(m.a*x+m.c*y+m.e)*W/canvas.width,py=(m.b*x+m.d*y+m.f)*H/canvas.height
 if(px>5&&px<W+64&&py>0&&py<H+30){
  gripX=Math.min(W-85,Math.max(233,px))
  gripY=Math.min(H-102,py)
 }
}
function grabbed(){
 const a=failTime,land=span(.081,.373,a),pull=span(.403,.69,a),spin=span(.544,.82,a)
 const recoil=Math.sin((a-.373)*62)*Math.exp(-14*Math.max(0,a-.373))*span(.362,.39,a)
 const v=1+.123*land+.218*pull
 g.save()
 g.translate(W/2-976*spin-33*recoil,H/2+38*recoil-104*pull)
 g.rotate(-.043*land+.072*recoil+.282*spin)
 g.scale(v,v)
 g.translate(-W/2-(gripX-W/2)*.17*pull,-H/2-(gripY-H/2)*.23*pull)
 g.drawImage(lastDoor,0,0,W,H)
 if(a>.076){
  const x=gripX+1090*(1-land)+43*pull+8*recoil
  const y=gripY+215*(1-land)-76*Math.sin(pi*land)+78*pull
  soft(x+91,y+45,530,271,.65*land)
  g.translate(x,y)
  g.rotate(-.28*(1-land)+.076*pull+.046*recoil+.049*Math.sin(a*18))
  // Flex at the knuckles as the wrist pulls. Keep the forearm continuous to screen right.
  const fold=span(.331,.47,a),sx=1.21+.12*pull
  g.scale(sx,1.02+.09*pull)
  for(let i=0;i<456;i+=8){
   const u=1-i/456,curve=u*u*fold
   g.drawImage(I.claw,i,1180,8,492,i-286,-268+43*curve,8.6,492-105*curve)
  }
  g.drawImage(I.claw,456,1180,485,492,170,-268,485,492)
 }
 g.restore()
 g.fillStyle='rgba(1,3,4,'+Math.max(.34*pulse(a-.382,.028),span(.554,.724,a))+')'
 g.fillRect(0,0,W,H)
}
// Track the head through the last half-second of the turn. A captured
// player is already within arm's reach, so keep the running legs out of view.
const catchFocus=[null,
 [[384,681],[433,649],[492,665],[538,700],[560,727],[525,707],[433,665],[333,703],[287,773],[297,814],[385,788],[479,758],[483,719]],
 [[249,754],[359,613],[449,599],[500,633],[509,649],[442,571],[325,477],[217,528],[186,631],[237,702],[377,697],[488,699],[495,711]],
 [[499,731],[527,660],[565,639],[613,706],[635,770],[613,722],[599,656],[606,716],[602,782],[551,710],[473,701],[442,707],[497,604]]
]
catchFocus[4]=catchFocus[3]
const catching=()=>!front&&failTime<79/60
function turningBack(){
 if(failTime<.723){grabbed();return}
 g.save()
 const turn=span(.723,.936,failTime)
 const u=Math.min(12,(failTime*60-42)/3),lo=Math.floor(u)
 const focus=catchFocus[stage]
 const coord=k=>mix(focus[lo][k],focus[Math.min(12,lo+1)][k],u-lo)
 const zoom=1+1.67*(1-span(.96,1.31,failTime))
 const cx=mix(W/2,coord(0),.82),cy=mix(H/2,coord(1),.70)
 g.translate(W/2+486*(1-turn),H/2)
 g.rotate(-.152*(1-turn))
 g.scale(zoom,zoom)
 g.translate(-W/2-(cx-W/2)*(1-1/zoom),-H/2-(cy-H/2)*(1-1/zoom))
 corridor()
 g.restore()
 g.fillStyle='rgba(1,3,4,'+(1-span(.723,.883,failTime))+')'
 g.fillRect(0,0,W,H)
}
function paint(){
 const nativeVideo=!atLift()&&!done&&!paused&&!(phase==='lose'&&catching())&&(phase==='lose'||phase==='play'&&view>.997)&&synced()
 if(live!==nativeVideo){live=nativeVideo;$('game').classList.toggle('live',live)}
 if(nativeVideo)return
 if(phase==='card'){g.fillStyle='#010202';g.fillRect(0,0,W,H);return}
 if(phase==='play'&&view>.997){corridor();return}
 if(phase==='win'&&failTime>=1.96){travel();return}
 if(phase==='lose'){
  g.fillStyle='#010202';g.fillRect(0,0,W,H)
  if(!done){if(catching())turningBack();else corridor()}
  return
 }
 const title=phase==='title',win=phase==='win',panic=clamp((sceneTime()-9.35)/3.4),v=view,look=v>.5,s=look?1-v:v
 g.save()
 g.fillStyle='#020404';g.fillRect(0,0,W,H);
 let zoom=title?1.06+Math.sin(real*.38)*.017:1.028+panic*.018
 g.translate(W/2+Math.sin(real*1.3)*4+panic*6*Math.sin(real*43),H/2+Math.sin(real*1.92)*6+panic*5*Math.sin(real*33))
 g.scale(zoom,zoom);g.rotate(Math.sin(real*1.2)*.003+panic*Math.sin(real*38)*.006+s*.08)
 g.translate(-W/2+(look?1:-1)*s*s*3300,-H/2)
 if(look)corridor();else lockScene()
 g.restore()
 if(s>.002){
 let alpha=smooth(s*2.2);g.fillStyle='rgba(3,8,8,'+alpha+')';g.fillRect(0,0,W,H)
 g.fillStyle='rgba(85,112,100,'+(.29*alpha)+')';g.fillRect((look?-260:940)+s*(look?1170:-1170),0,240,H)
 }
 if(win&&failTime>1.74){
  g.fillStyle='rgba(1,3,3,'+span(1.74,1.96,failTime)+')';g.fillRect(0,0,W,H)
 }
 if(!look&&!win&&phase==='play'&&stage!==3){
 let flash=Math.abs(sceneTime()-9.74)<.045||Math.abs(sceneTime()-10.35)<.027||Math.abs(sceneTime()-10.89)<.038
 g.fillStyle='rgba(0,4,7,'+(flash?.3:.024*Math.sin(15*t)**4)+')';g.fillRect(0,0,W,H)
 if(panic>.001){let a=g.createRadialGradient(W/2,H/2,340,W/2,H/2,930);a.addColorStop(0,'transparent');a.addColorStop(1,'rgba(110,10,2,'+panic*.67+')');g.fillStyle=a;g.fillRect(0,0,W,H)}
 }

}
function travel(){
 const a=failTime,k=a-1.96,end=route[stage].travel
 const inside=stage===4
 const image=I[route[stage].entry]
 const run=span(0,2.1,k)
 const bob=inside?0:Math.sin(k*21.59)*15
 const shake=inside?[3.2,3.51,3.77,4.01,4.2,4.68].reduce((s,i)=>s+(a>i?Math.sin((a-i)*68)*Math.exp(-17*(a-i)):0),0):0
 const fade=span(0,.18,k)*span(end-.14,end-(inside?.68:.52),a)
 g.save();g.fillStyle='#010303';g.fillRect(0,0,W,H)
 g.globalAlpha=1
 g.translate(470+shake*16,810+shake*12)
 g.rotate(inside?.005*Math.sin(k*1.58):.018*Math.sin(10.79*k))
 // Move toward the next door, following the rhythm of the player’s footsteps.
 const x0=stage===2?371:stage===3?513:436,y0=stage===2?818:stage===3?753:785
 const stride=inside?0:Math.sin(10.795*k)
 const forward=inside?.14+.064*span(0,1.6,k):.09+.40*run
 const zoom=1.11/(1-forward)
 const tx=(stage===2?-324:stage===3?-68:15)*run+stride*16
 g.translate(-470,-810)
 const x=x0+tx,y=y0+bob
 g.drawImage(image,x-x0*zoom,y-y0*zoom,W*zoom,H*zoom)
 // Rays hitting the floor or ceiling move faster than the distant end wall.
 const top=stage===2?413:stage===3?457:372
 const bottom=stage===2?1014:stage===3?1019:1230
 for(const bound of [top,bottom]){
  const dir=bound>y0?1:-1
  const height=Math.abs(bound-y0)
  const distance=d=>d/(1.11+forward*d/height)
  const stride=10
  for(let d=height*zoom;d<(dir>0?H-y:y)+32;d+=stride){
   const lo=distance(d),hi=distance(d+stride+1)
   const scale=1.11+forward*(d+stride*.5)/height
   const sx=(x0-(x+42)/scale)*image.width/W
   g.drawImage(image,sx,(y0+(dir>0?lo:-hi))*image.height/H,
    (W+84)/scale*image.width/W,(hi-lo)*image.height/H,
    -42,y+(dir>0?d:-d-stride-1),W+84,stride+1)
  }
 }
 g.restore()
 if(fade<1){g.fillStyle='rgba(1,3,3,'+(1-fade)+')';g.fillRect(0,0,W,H)}
 if(stage===2&&a>3.97){
  g.save();g.fillStyle='rgba(2,5,4,'+span(3.97,4.27,a)+')';g.fillRect(0,0,W,H)
  g.globalAlpha=span(4.11,4.42,a)*span(5.78,5.37,a)
  g.fillStyle='#f19669';g.font='64px monospace';g.textAlign='center'
  g.shadowColor='#cb3417';g.shadowBlur=22
  g.fillText(Math.min(8,1+Math.floor((a-4.08)*7))+' F',470,811);g.restore()
 }
 if(inside){
  g.fillStyle='rgba(0,2,2,'+(.18+.38*span(2.15,2.39,a)+.42*span(6.03,8.18,a))+')';g.fillRect(0,0,W,H)
 }
}
function message(){
 let info=facing?'':mode==='wrong'?'違う、入らない…':mode==='insert'||mode==='turning'?'':mode==='turn'?'白い丸から時計回りになぞる':selected<0?'紙と同じ鍵をタップ':'上にスワイプして差し込む'
 if(!facing){
  if(mode==='between')info='上の鍵が開いた'
  else if(mode==='pick'&&selected<0&&doubleLock())info=upper()?'上の鍵を選ぶ':'下の鍵を選ぶ'
 }
 hint.textContent=info
 hint.className=facing?'':mode==='wrong'?'hot':mode==='turn'?'turn':''
 hint.hidden=!info;hint.disabled=mode!=='pick'||selected<0
 back.querySelector('span').textContent=facing?'鍵に戻る':'振り返る'
}
function screen(){
 $('chapter').hidden=phase!=='card'||paused
 for(let id of ['title','play','end','paused'])$(id).hidden=true
 if(paused)$('paused').hidden=false
 else if(phase==='title'||phase==='play')$(phase).hidden=false
 else if(done)$('end').hidden=false
 $('play').hidden=phase!=='play'||t<intro||paused
 $('clock').hidden=phase!=='play'||paused
 $('cue').hidden=phase!=='play'||t>=intro||paused
 $('top').style.visibility=phase==='title'||phase==='play'?'visible':'hidden'
 $('pause').hidden=phase!=='play'
}
function turn(force){
 if(!canPlay()||!['pick','turn'].includes(mode))return
 keyboardTurn=0;fromView=view;moveT=0;facing=typeof force==='number'?force:1-facing;drag=null;message();fx.whoosh()
}
function canPlay(){return !paused&&phase==='play'&&t>=intro}
function choose(n){
 if(!canPlay()||facing||view>=.5||mode!=='pick')return
 selected=(n+keys.length)%keys.length;fx.metal(.68,2);message()
}
function insert(){
 if(selected<0||facing||view>=.5||mode!=='pick'||!canPlay())return
 mode='insert';age=0;fx.insertKey(selected===wanted);message()
}
const travelAngle=1.38
let twist=0,keyboardTurn=0,detent=0
const pivot={x:0,y:0}
function resetTurn(){
 twist=0;keyboardTurn=0;detent=0;drag=null
}
function onScreen(x,y){
 const m=g.getTransform()
 return {x:(m.a*x+m.c*y+m.e)*W/canvas.width,y:(m.b*x+m.d*y+m.f)*H/canvas.height}
}
function showTurn(){
 // Match the socket's transform, even while the player's hands tremble.
 Object.assign(pivot,onScreen(640,upper()?208:426))
 const radius=201,start=pi/2,finish=start+travelAngle,angle=start+twist*travelAngle
 const ink='#171714',paper='#fff1cf',brass='#e7b76c'
 g.save()
 g.translate(640,upper()?208:426)
 g.lineCap='round';g.lineJoin='round'
 g.shadowColor='#000c';g.shadowBlur=7
 function arc(end,color,width){
  g.beginPath();g.arc(0,0,radius,start,end)
  g.strokeStyle=color;g.lineWidth=width;g.stroke()
 }
 arc(finish,ink,9);g.shadowBlur=0;arc(finish,paper,3)
 if(twist>0)arc(angle,brass,5)
 for(let j=1;j<6;j++){
  g.save();g.rotate(start+travelAngle*j/6)
  g.beginPath();g.moveTo(radius+8,0);g.lineTo(radius+15,0)
  g.lineWidth=2.4;g.strokeStyle=j/6<=twist?brass:paper;g.stroke();g.restore()
 }
 g.save();g.rotate(finish)
 g.beginPath();g.moveTo(radius-13,-9);g.lineTo(radius,10);g.lineTo(radius+13,-9)
 g.strokeStyle=ink;g.lineWidth=11;g.stroke();g.strokeStyle=paper;g.lineWidth=5;g.stroke();g.restore()
 const x=radius*Math.cos(angle),y=radius*Math.sin(angle)
 if(!drag&&twist===0){
  g.beginPath();g.arc(x,y,23+4*Math.sin(real*5),0,pi*2)
  g.strokeStyle='#fff0cd99';g.lineWidth=2.6;g.stroke()
 }
 g.beginPath();g.arc(x,y,17,0,pi*2);g.fillStyle=paper;g.fill()
 g.lineWidth=4;g.strokeStyle=ink;g.stroke()
 g.restore()
}
function adjustTurn(delta){
 if(!canPlay()||mode!=='turn'||facing||view>.02)return
 twist=clamp(twist+delta/travelAngle)
 const notch=Math.floor(twist*4)
 if(notch>detent&&notch<4)fx.metal(.22,1)
 detent=notch
 if(twist<1-1e-6)return
 twist=1;drag=null;keyboardTurn=0;age=0;mode='turning'
 fx.turnKey();message()
 if(navigator.vibrate)navigator.vibrate(18)
}
function bearing(p,d){
 const x=p.x-d.cx,y=p.y-d.cy
 return Math.hypot(x,y)<32?null:Math.atan2(y,x)
}
function followTurn(p,d){
 const next=bearing(p,d)
 if(next!==null&&d.angle!==null){
  const delta=next-d.angle
  // Unwrap at the left edge of the lock. A stroke across the centre has no direction.
  const step=Math.atan2(Math.sin(delta),Math.cos(delta))
  if(Math.abs(step)<2.42)adjustTurn(step)
 }
 d.angle=next
}
function start(){
 if(!ready||!sheetReady){location.reload();return}
 fx.init()
 total=misses=0
 begin(1)
}
function begin(n){
 stage=n;phase='card';age=0;done=paused=false
 stopClips();fx.stop()
 $('nightName').textContent=night(n)
 $('place').textContent=route[n].name
 $('chapter').style.opacity=1
 screen();paint();prev=performance.now()
}
function startNight(n){
 $('day').textContent=night(n)+'　'+(n===3?'EV前':route[n].name)
 $('cue').textContent=route[n].tip
 $('cue').style.opacity='1'
 $('clock').textContent=route[n].seconds.toFixed(1)
 $('clock').classList.toggle('urgent',false)
 phase='play';t=age=errors=failTime=swipe=0;moveT=1;fromView=facing=view=1;reveal=1;mode='pick';selected=-1;paused=done=front=false;drag=null;blink=0
 setupKeys()
 fx.start(stage,Math.max(0,playbackTime()));fx.whoosh()
 playClip(chase,playbackTime())
 message();screen();paint()
 prev=performance.now();back.blur()
}
function home(){
 fx.stop();fx.init();resetTurn();lastDoor=null;stopClips();phase='title';stage=1;titleLabel();done=paused=false;failTime=t=age=0;view=facing=1;moveT=1;fromView=1;drag=null
 setFootage(1);screen();paint()
}
function pause(){
 if(paused||done||phase==='title')return
 paused=true;drag=null;keyboardTurn=0;stopClips();fx.pause();screen()
}
function resume(){
 if(!paused)return
 fx.init();paused=false;prev=performance.now()
 if((phase==='play'&&!parked)||phase==='lose')playClip(clip,playbackTime())
 screen()
}
function finish(win){
 front=view>=.5&&mode!=='insert'&&mode!=='turning'
 if(!win&&!front)captureDoor()
 phase=win?'win':'lose';failTime=0;drag=null
 if(win){
  if(stage>=3)note(I.panel.getContext('2d'))
  total+=Math.max(0,t-intro);misses+=errors
  fx.stop();fx.open();fx.travel(stage);stopClips()
  if(stage<4)setFootage(stage+1)
 }
 else{
  fx.cancelEffects()
  useFrames=false;recoverAt=0
  if(!front||!synced())playClip(chase,lossStart())
  view=facing=1;fromView=1;moveT=1;fx.caught(front,contact-grabOffset)
  if(navigator.vibrate)navigator.vibrate([48,70,70])
 }
 $('end').classList.toggle('lost',!win)
 if(!win)outcome(false)
 screen()
}
function update(dt){
 real+=dt
 if(done||paused)return
 if(phase==='card'){
  age+=dt
  $('chapter').style.opacity=1-span(.95,1.23,age)
  if(age>=1.23)startNight(stage)
  return
 }
 if(phase==='win'||phase==='lose'){
  if(phase==='win'){
   failTime+=dt
   if(failTime<route[stage].travel)return
   if(stage<4){
    if(sheetReady)begin(stage+1)
    return
   }
   outcome(true)
  }else if(!advanceLoss(dt))return
  done=true;lastDoor=null;stopClips();fx.stop(phase==='lose')
  setFootage(1);screen()
  return
 }
 if(phase!=='play')return
 const prevT=t
 t=Math.min(limit(),t+dt);age+=dt;syncClip();fx.tick(sceneTime())
 const left=Math.min(route[stage].seconds,limit()-t)
 const digits=(Math.ceil(left*10-1e-7)/10).toFixed(1)
 if($('clock').textContent!==digits)$('clock').textContent=digits
 if((left<=3)!==(limit()-prevT<=3))$('clock').classList.toggle('urgent',left<=3)
 if(mode==='turn'&&keyboardTurn)adjustTurn(keyboardTurn*(t-prevT)*2.5)
 if(t>=limit()){
  if(mode==='turning'&&!upper()&&twist===1)finish(true)
  else finish(false)
  return
 }
 if(t<intro||prevT<intro){
  $('cue').style.opacity=String(span(1.65,1.31,t))
  if(t>=1.48&&!blink){
   blink=1;fromView=1;moveT=0;facing=0;fx.whoosh();message()
  }
  if(t>=intro)screen()
 }
 if(stage>=3&&t>=intro+paperAt&&!wind){wind=true;fx.wind()}
 reveal=1-ease((t-.91)/1.11)
 moveT=clamp(moveT+dt/.36);view=mix(fromView,facing,smooth(moveT))
 swipe*=Math.exp(-dt*18)

 for(let i=0;i<keys.length;i++)keys[i].lift+=((i===selected?1:0)-keys[i].lift)*(1-Math.exp(-dt*20))
 if(mode==='insert'&&age>=.67){
 resetTurn();mode=selected===wanted?'turn':'wrong';age=0;if(mode==='wrong'){errors++;fx.jam()}
 message()
 }else if(mode==='wrong'&&age>=1){mode='pick';selected=-1;message()}
 else if(mode==='turning'){
 if(age>=.21){
   if(upper()){mode='between';age=0;fx.metal(.29,2);message()}
   else finish(true)
  }
 }else if(mode==='between'&&age>=.427)switchLock()
}
let lastDoorPaint=0;function frame(now){
 let dt=Math.min(.39,Math.max(0,(now-prev)/1000));prev=now

 
 if(I.storm11&&phase==='title'&&!document.hidden&&now-lastDoorPaint>=32){
  real=now*.001;paint();lastDoorPaint=now
 }
 if(ready&&!paused&&!done&&phase!=='title'){
 update(dt)
 // High refresh screens do not need duplicate canvas work between 60 Hz animation frames.
 const interval=phase==='play'&&view===0&&mode==='pick'&&!drag?31:14
 if(done||now-lastDoorPaint>=interval){paint();lastDoorPaint=now}}
 requestAnimationFrame(frame)
}
function pos(e){let b=canvas.getBoundingClientRect();return {x:(e.clientX-b.left)/b.width*W,y:(e.clientY-b.top)/b.height*H,id:e.pointerId}}
function keyAt(x,y){
 if(y<700||y>1365)return -1
 let dist=Infinity,n=-1
 keys.forEach((k,i)=>{
  const b=k.hit||{x:k.x+swipe,y:k.y+832},p=k.tip
  const f=p?clamp((b.y-y)/(b.y-p.y)):0
  const d=Math.abs(x-(p?mix(b.x,p.x,f):b.x))
  if(d<dist){n=i;dist=d}
 })
 return n
}
canvas.onpointerdown=e=>{
 if(!canPlay()||drag||e.button!==0||(!facing&&view>=.5))return
 const p=pos(e)
 if(!facing&&mode==='turn'){
  if(view>.02||Math.hypot(p.x-pivot.x,p.y-pivot.y)>387)return
  drag={...p,turning:true,cx:pivot.x,cy:pivot.y}
  drag.angle=bearing(p,drag)
 }else if(facing||mode==='pick'){
  drag={...p,n:keyAt(p.x,p.y)}
 }else return
 canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
 if(!drag||e.pointerId!==drag.id||facing)return
 let p=pos(e),dx=p.x-drag.x
 if(drag.turning){followTurn(p,drag);return}
 if(mode!=='pick')return
 if(Math.abs(dx)>Math.abs(p.y-drag.y))swipe=Math.max(-68,Math.min(68,dx*.32))
}
canvas.onpointerup=e=>{
 if(!drag||e.pointerId!==drag.id)return
 let q=pos(e),d=drag;drag=null
 if(!canPlay())return
 if(facing){blink=1;turn(0);return}
 if(d.turning){followTurn(q,d);return}
 if(mode!=='pick')return
 let dx=q.x-d.x,dy=q.y-d.y
 if(dy<-93&&-dy>Math.abs(dx)*.63){
 if(d.n>=0&&d.n!==selected)choose(d.n)
 insert()
 }else if(Math.abs(dx)>77){choose((selected<0?2:selected)+(dx<0?1:-1))}
 else if(d.n>=0){if(d.n===selected)insert();else choose(d.n)}
 else if(selected>=0&&q.x>370&&q.y<735)insert()
}
canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null}
back.onclick=()=>{blink=1;turn()}
hint.onclick=()=>{if(mode==='pick'&&selected>=0)insert()}
$('start').onclick=()=>start()
$('retry').onclick=()=>start()
$('home').onclick=$('exit').onclick=home
$('pause').onclick=pause;$('resume').onclick=resume
$('sound').onclick=()=>{let off=fx.toggle();$('sound').setAttribute('aria-label',off?'音を出す':'音を消す');$('waves').setAttribute('d',off?'M16 9l6 6M22 9l-6 6':'M16 8q3.8 4 0 8M19 5q6.4 7 0 14');if(!off){fx.init();fx.metal(.3,2)}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
// Resume audio within a trusted gesture, including after a phone call or a page restore.
function wakeSound(){
 if(!paused&&!done&&phase!=='title')fx.wake()
}
document.addEventListener('pointerup',wakeSound,true)
document.addEventListener('touchend',wakeSound,{capture:true,passive:true})
window.onpagehide=pause
window.onkeydown=e=>{
 if(e.repeat)return
 if(e.key==='Escape'){paused?resume():pause();return}
 if(!canPlay())return
 if([' ','Enter','ArrowUp','ArrowLeft','ArrowRight'].includes(e.key))e.preventDefault()
 if(e.key===' '){blink=1;turn()}
  if(mode==='turn'&&!facing){
  if(e.key==='ArrowRight'||e.key==='ArrowLeft')keyboardTurn=e.key==='ArrowRight'?1:-1
  return
 }
 if(e.key==='ArrowLeft'||e.key==='ArrowRight')choose((selected<0?2:selected)+(e.key==='ArrowLeft'?-1:1))
 if(e.key==='ArrowUp'||e.key==='Enter')insert()
 if(/^[1-8]$/.test(e.key)&&+e.key<=keys.length)choose(+e.key-1)
}
window.onkeyup=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft')keyboardTurn=0}
window.onblur=()=>{keyboardTurn=0;drag=null}
async function boot(){
 view=facing=1;screen();titleLabel()
 const assets=['storm11','door','keys','pinch','handle','claw','hall','rain11','rain11-end']
 const images=assets.map(async name=>{
  I[name]=await loadImage(name)
  if(name==='storm11'){paint();requestAnimationFrame(frame)}
 })
 const introMovie=prepareEntrance()
 // Load the background movie as soon as the playable introduction is buffered.
 if(introMovie)introMovie.then(()=>{if(!ready)prepareMovie(1)})
 await Promise.all([...images,fx.preload(1),introMovie])
 bake();prepareLock();delete I.keys;delete I.pinch
 ready=true;setFootage(1);paint()
}
boot().catch(()=>{$('start').disabled=false;$('start').textContent='再読み込み';$('start').onclick=()=>location.reload()})
