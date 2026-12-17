{
const cv=document.getElementById('cv'),ctx=cv.getContext('2d');
const W=1280,H=720,DT=1/60,GRAV=900,MAX_PULL=170,POWER=7,MAXV=1300,BR=10,REST=.42,BMIN=60,ROLLF=1.4;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
const noMotion=()=>reduceMotion&&reduceMotion.matches;
const CEIL=110,FLOOR=600;
const SIDES=[[[-40,-40],[0,-40],[0,760],[-40,760]],[[1280,-40],[1320,-40],[1320,760],[1280,760]]];
const ceil=(extra)=>[[0,-40],[1280,-40],[1280,CEIL],...(extra||[]),[0,CEIL]];
const floor=(extra)=>[[0,760],[0,FLOOR],...(extra||[]),[1280,FLOOR],[1280,760]];

/* ---------- holes ----------
   solids: closed polygons. cup: {x,y,w,h,up}. switches open gates. storm: auto gravity flip every N s */
const LEVELS=[
 {key:'Hole 1',name:'First Swing',col:'#6ff0a0',par:2,start:[150,FLOOR-BR],
  solids:[...SIDES,ceil(),floor([[420,FLOOR],[500,560],[580,FLOOR],[880,FLOOR],[880,FLOOR+34],[922,FLOOR+34],[922,FLOOR]])],cup:{x:880,y:FLOOR,w:42,h:34,up:false},
  tip:'Drag back from anywhere, aim along the dots, and let go.'},
 {key:'Hole 2',name:'Looking Up',col:'#b58cff',par:2,start:[150,FLOOR-BR],
  solids:[...SIDES,ceil([[1280,CEIL],[900,CEIL],[900,CEIL-34],[858,CEIL-34],[858,CEIL]].slice(1)),floor()],cup:{x:858,y:CEIL-34,w:42,h:34,up:true},
  tip:'The cup is on the ceiling! Shoot, then press Space to flip gravity.'},
 {key:'Hole 3',name:'The Wall',col:'#69d9ef',par:3,start:[140,FLOOR-BR],
  solids:[...SIDES,ceil(),floor([[560,FLOOR],[560,215],[610,215],[610,FLOOR],[980,FLOOR],[980,FLOOR+34],[1022,FLOOR+34],[1022,FLOOR]])],cup:{x:980,y:FLOOR,w:42,h:34,up:false},
  tip:'Flip up, roll along the ceiling over the wall, then flip back down.'},
 {key:'Hole 4',name:'The Vault',col:'#ffb36b',par:4,start:[140,FLOOR-BR],
  solids:[...SIDES,ceil(),floor([[960,FLOOR],[960,470],[978,470],[978,FLOOR],[1100,FLOOR],[1100,FLOOR+34],[1142,FLOOR+34],[1142,FLOOR]])],cup:{x:1100,y:FLOOR,w:42,h:34,up:false},
  switches:[{x:560,y:CEIL+14,r:14,gate:'vault'}],gates:[{id:'vault',poly:[[978,456],[1280,456],[1280,470],[978,470]]}],
  tip:'The vault is locked. Hit the yellow switch on the ceiling first.'},
 {key:'Hole 5',name:'Gravity Storm',col:'#ff6f91',par:3,start:[140,FLOOR-BR],storm:3,
  solids:[...SIDES,ceil([[1280,CEIL],[700,CEIL],[700,330],[650,330],[650,CEIL]].slice(1)),floor([[380,FLOOR],[450,555],[520,FLOOR],[1060,FLOOR],[1060,FLOOR+34],[1102,FLOOR+34],[1102,FLOOR]])],cup:{x:1060,y:FLOOR,w:42,h:34,up:false},
  tip:'Gravity flips by itself every 3 seconds. Watch the storm meter!'}
];

/* ---------- story: T title, N narrator, J Juno, O ORBIT ---------- */
const STORY=[
 [['T','Hole 1','First Swing'],
  ['N','Moonbase Fairway: the only golf course in orbit. Tomorrow it hosts the Galactic Open.'],
  ['N','But tonight, the station’s gravity generator has started to glitch.'],
  ['O','Good evening, Captain Juno! I am ORBIT, your caddie. Bad news: gravity is… unstable.'],
  ['J','Unstable how, ORBIT?'],
  ['O','Each hole you sink re-syncs one of five gravity rings. Sink all five and the generator is fixed.'],
  ['O','First, the basics. Press on the course, drag back, and let go. The dots show the ball’s path.'],
  ['J','Like a slingshot. Easy.']],
 [['T','Hole 2','Looking Up'],
  ['O','Hole two. The cup is… on the ceiling. Please do not panic.'],
  ['J','How am I supposed to putt UP?'],
  ['O','Press Space, or the purple Flip button. Gravity reverses, even while the ball is flying.'],
  ['J','Golf is weird in space.']],
 [['T','Hole 3','The Wall'],
  ['N','A maintenance wall blocks the fairway, almost to the ceiling.'],
  ['O','Suggestion: flip up, roll along the ceiling over the wall, then flip back down near the hole.'],
  ['J','Ceiling golf. My new favourite sport.']],
 [['T','Hole 4','The Vault'],
  ['N','Hole four is sealed inside a maintenance vault.'],
  ['O','The vault opens with a switch… which is on the ceiling, of course.'],
  ['J','So: hit the switch first, then go for the cup. A two-part puzzle.'],
  ['O','Precisely. I would applaud, but I have no hands.']],
 [['T','Hole 5','Gravity Storm'],
  ['N','Alarms. The generator surges. Gravity starts flipping on its own.'],
  ['O','Warning! Gravity will flip every 3 seconds. Watch the storm meter and time your shot.'],
  ['J','Last hole, ORBIT. Let’s bring it home.']]
];
const ENDING=[
 ['T','Epilogue','Gravity Restored'],
 ['N','The ball drops. All five gravity rings glow green, and the generator settles into a steady hum.'],
 ['O','Gravity stable. Captain, you saved the Galactic Open!'],
 ['J','Think they’ll let me play in it?'],
 ['O','I already signed you up. Tee time: nine a.m. I also ordered you a trophy shelf.'],
 ['J','ORBIT!'],
 ['T','The End','Thanks for playing Golf Gravity']
];
const OOB_LINES=['Out of bounds! +1 stroke. The ball is back where you shot from.'];

/* ---------- progress ---------- */
let prog={stars:[],best:[]};
try{const p=JSON.parse(localStorage.getItem('gg-prog')||'null');if(p&&p.stars)prog=p}catch(e){}
const save=()=>{try{localStorage.setItem('gg-prog',JSON.stringify(prog))}catch(e){}};
const unlocked=i=>i===0||(prog.stars[i-1]||0)>0;

let S='MENU',lvl=0,G=null,menuSel=0,story=null,aim=null,muted=false;
try{muted=localStorage.getItem('gg-muted')==='1'}catch(e){}
function toggleMute(){muted=!muted;try{localStorage.setItem('gg-muted',muted?'1':'0')}catch(e){}if(G&&S==='PLAY')float(W/2,130,muted?'Audio muted':'Audio unmuted','#9aa6c4')}

function segs(){const out=[];const add=poly=>{for(let i=0;i<poly.length;i++)out.push([poly[i],poly[(i+1)%poly.length]])};
  G.c.solids.forEach(add);G.gates.forEach(g=>{if(!g.open)add(g.poly)});G.segs=out}
function loadLevel(i){
  lvl=i;const c=LEVELS[i];
  G={c,t:0,anim:0,ended:false,fx:[],pts:[],shake:0,strokes:0,flips:0,grav:1,
     ball:{x:c.start[0],y:c.start[1],vx:0,vy:0,rest:true,restT:0,trail:[]},last:{x:c.start[0],y:c.start[1],g:1},
     gates:(c.gates||[]).map(g=>({...g,open:false})),sw:(c.switches||[]).map(s=>({...s,on:false})),
     storm:c.storm||0,stormT:c.storm||0,sink:0,ending:false};
  segs();aim=null;
}
function startLevel(i,withStory){loadLevel(i);if(withStory){story={lines:STORY[i],idx:0,ch:0,after:'play'};S='STORY'}else S='PLAY'}
function startEnding(){G.ending=true;story={lines:ENDING,idx:0,ch:0,after:'menu'};S='STORY'}

/* ---------- physics (circle vs segment, sub-stepped) ---------- */
function stepBall(b,g,segList,dt,sim){
  const n=6,h=dt/n;let ground=false,impact=0;
  for(let s=0;s<n;s++){
    b.vy+=GRAV*g*h;const sp=Math.hypot(b.vx,b.vy);if(sp>MAXV){b.vx*=MAXV/sp;b.vy*=MAXV/sp}
    b.x+=b.vx*h;b.y+=b.vy*h;
    for(const[a,c]of segList){
      const abx=c[0]-a[0],aby=c[1]-a[1],t=clamp(((b.x-a[0])*abx+(b.y-a[1])*aby)/((abx*abx+aby*aby)||1),0,1),px=a[0]+abx*t,py=a[1]+aby*t;
      let dx=b.x-px,dy=b.y-py;const d=Math.hypot(dx,dy);if(d>=BR||d<1e-6)continue;
      const nx=dx/d,ny=dy/d;b.x=px+nx*BR;b.y=py+ny*BR;const vn=b.vx*nx+b.vy*ny;
      if(vn<0){const tx=b.vx-nx*vn,ty=b.vy-ny*vn,bounce=-vn>BMIN?REST:0,keep=Math.max(0,1-ROLLF*h);b.vx=tx*keep-nx*vn*bounce;b.vy=ty*keep-ny*vn*bounce;impact=Math.max(impact,-vn)}
      if(ny*g<-.3)ground=true;
    }
  }
  return{ground,impact};
}
function preview(vx,vy){
  const b={x:G.ball.x,y:G.ball.y,vx,vy},pts=[];
  for(let i=0;i<75;i++){const r=stepBall(b,G.grav,G.segs,DT);if(i%3===0)pts.push([b.x,b.y]);if(r.impact>80)break}
  return pts;
}

/* ---------- actions ---------- */
function shoot(vx,vy){
  if(S!=='PLAY'||!G.ball.rest)return;G.strokes++;G.last={x:G.ball.x,y:G.ball.y,g:G.grav};
  Object.assign(G.ball,{vx,vy,rest:false,restT:0});tone(220,.08,'triangle');tone(440,.06)
}
function flip(){
  if(S!=='PLAY'||G.ended)return;G.grav*=-1;G.flips++;G.ball.rest=false;G.ball.restT=0;G.flash=.3;tone(G.grav>0?330:660,.15,'sine');
}
function float(x,y,text,col){G.fx.push({x,y,text,col,t:0})}
function burst(x,y,col,n=16){for(let i=0;i<n;i++){const a=Math.PI*2*i/n+rnd(-.2,.2),sp=rnd(90,240);G.pts.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,col,t:0,life:rnd(.4,.8)})}}

/* ---------- update ---------- */
function update(dt){
  if(!G)return;G.anim+=dt;
  if(S==='STORY'){const ln=story.lines[story.idx];if(ln)story.ch=Math.min(ln[0]==='T'?99:ln[1].length,story.ch+dt*48);return}
  if(S!=='PLAY')return;
  G.t+=dt;G.flash=Math.max(0,(G.flash||0)-dt);G.shake=Math.max(0,G.shake-dt);
  if(G.sink>0){G.sink+=dt;if(G.sink>.9)win();return}
  if(G.storm){G.stormT-=dt;if(G.stormT<=0){G.stormT=G.storm;G.grav*=-1;G.ball.rest=false;G.ball.restT=0;G.flash=.4;G.shake=.2;tone(120,.25,'sawtooth');float(W/2,170,'STORM FLIP!','#ff6f91')}}
  const b=G.ball;
  if(!b.rest){
    const r=stepBall(b,G.grav,G.segs,dt);if(r.impact>140)tone(180+Math.min(400,r.impact/3),.04,'square');
    b.trail.push([b.x,b.y]);if(b.trail.length>18)b.trail.shift();
    if(r.ground&&Math.hypot(b.vx,b.vy)<14){b.restT+=dt;if(b.restT>.35){b.rest=true;b.vx=b.vy=0;b.trail=[]}}else b.restT=0;
  }
  // switches
  for(const s of G.sw){if(s.on||Math.hypot(s.x-b.x,s.y-b.y)>s.r+BR)continue;s.on=true;const g=G.gates.find(q=>q.id===s.gate);if(g){g.open=true;segs()}
    float(s.x,s.y+50,'Switch on: vault open!','#ffd36b');burst(s.x,s.y,'#ffd36b',14);chime([660,880,1100])}
  // cup
  const cp=G.c.cup;if(b.x>cp.x&&b.x<cp.x+cp.w&&b.y>cp.y-2&&b.y<cp.y+cp.h+2&&Math.hypot(b.vx,b.vy)<450){
    b.vx=b.vy=0;b.x=cp.x+cp.w/2;b.y=cp.up?cp.y+BR:cp.y+cp.h-BR;G.sink=.01;burst(b.x,b.y,G.c.col,22);chime([523,659,784,1046]);return}
  // out of bounds
  if(b.x<-30||b.x>W+30||b.y<-30||b.y>H+30){G.strokes++;Object.assign(b,{x:G.last.x,y:G.last.y,vx:0,vy:0,rest:true,restT:0,trail:[]});G.grav=G.last.g;float(W/2,200,OOB_LINES[0],'#ff8fa3');tone(140,.2)}
  G.fx=G.fx.filter(f=>(f.t+=dt)<1.6);
  G.pts=G.pts.filter(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.96;p.vy*=.96;return(p.t+=dt)<p.life});
}
const NAMES=d=>({'-3':'Albatross!','-2':'Eagle!','-1':'Birdie!','0':'Par','1':'Bogey','2':'Double bogey'})[d]||(d<-3?'Incredible!':'Holed out');
function win(){
  if(G.ended)return;G.ended=true;G.time=G.t;const c=G.c,d=G.strokes-c.par;
  G.stars=d<0?3:d===0?2:1;G.label=G.strokes===1?'Hole in one!':NAMES(d);
  G.score=Math.max(100,1000-(G.strokes-1)*120-Math.floor(G.t)*4);G.newBest=!(prog.best[lvl]>=G.score);
  prog.stars[lvl]=Math.max(prog.stars[lvl]||0,G.stars);prog.best[lvl]=Math.max(prog.best[lvl]||0,G.score);save();S='RESULT';
}

/* ---------- story flow ---------- */
function storyNext(){
  const ln=story.lines[story.idx];
  if(ln&&ln[0]!=='T'&&story.ch<ln[1].length){story.ch=ln[1].length;return}
  story.idx++;story.ch=0;tone(1200,.04);if(story.idx>=story.lines.length)storyDone();
}
function storyDone(){if(story.after==='play'){S='PLAY';aim=null}else{S='MENU';G=null;menuSel=LEVELS.length-1}story=null}

/* ---------- drawing ---------- */
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function label(s,x,y,c,sz,al='center',w=600,fam='Barlow'){ctx.fillStyle=c;ctx.font=`${w} ${sz}px ${fam},sans-serif`;ctx.textAlign=al;ctx.fillText(s,x,y)}
const title=(s,x,y,c,sz,al='center')=>label(s,x,y,c,sz,al,800,'Orbitron');
function wrap(s,x,y,maxW,lh,c,sz,style=''){ctx.font=`${style} 500 ${sz}px Barlow,sans-serif`;ctx.fillStyle=c;ctx.textAlign='left';
  let line='',yy=y;for(const wd of s.split(' ')){const t=line?line+' '+wd:wd;if(ctx.measureText(t).width>maxW&&line){ctx.fillText(line,x,yy);line=wd;yy+=lh}else line=t}ctx.fillText(line,x,yy)}
const stars=Array.from({length:110},()=>[Math.random()*W,Math.random()*H,Math.random()*1.5+.3]);
const BG_DOWN=ctx.createLinearGradient(0,0,0,H);BG_DOWN.addColorStop(0,'#0c1630');BG_DOWN.addColorStop(1,'#14204a');
const BG_UP=ctx.createLinearGradient(0,0,0,H);BG_UP.addColorStop(0,'#1a1440');BG_UP.addColorStop(1,'#2c1a50');
const EARTH_GRAD=ctx.createRadialGradient(760,440,20,820,520,230);EARTH_GRAD.addColorStop(0,'#5ab0ff');EARTH_GRAD.addColorStop(.7,'#1d5fb0');EARTH_GRAD.addColorStop(1,'#0b2a5a');
const SOLID_GRAD=ctx.createLinearGradient(0,0,0,H);SOLID_GRAD.addColorStop(0,'#1e2a4c');SOLID_GRAD.addColorStop(1,'#16203c');
const MENU_BG=ctx.createLinearGradient(0,0,0,H);MENU_BG.addColorStop(0,'#0a0f24');MENU_BG.addColorStop(1,'#1a2350');
const MENU_EARTH=ctx.createRadialGradient(1080,820,40,1080,880,380);MENU_EARTH.addColorStop(0,'#5ab0ff');MENU_EARTH.addColorStop(1,'#0b2a5a');
function drawBack(){
  const up=G.grav<0;ctx.fillStyle=up?BG_UP:BG_DOWN;ctx.fillRect(0,0,W,H);
  // station window with Earth
  ctx.save();rr(330,175,620,330,40);ctx.clip();ctx.fillStyle='#050816';ctx.fillRect(330,175,620,330);
  stars.forEach(([x,y,r])=>{ctx.globalAlpha=.4+.4*Math.sin(x+G.anim);ctx.fillStyle='#fff';ctx.fillRect(x,y,r,r)});ctx.globalAlpha=1;
  const ex=820,ey=520,er=230;ctx.fillStyle=EARTH_GRAD;ctx.beginPath();ctx.arc(ex,ey,er,0,7);ctx.fill();
  ctx.fillStyle='rgba(80,170,90,.7)';[[760,380,60,30],[850,430,50,40],[700,460,40,24]].forEach(([x,y,a,b])=>{ctx.beginPath();ctx.ellipse(x,y,a,b,.4,0,7);ctx.fill()});
  ctx.strokeStyle='rgba(150,210,255,.5)';ctx.lineWidth=6;ctx.beginPath();ctx.arc(ex,ey,er+3,0,7);ctx.stroke();ctx.restore();
  ctx.strokeStyle='#3a4670';ctx.lineWidth=10;rr(330,175,620,330,40);ctx.stroke();
  // gravity arrows on wall panels
  const col=up?'rgba(181,140,255,.22)':'rgba(111,240,160,.16)';ctx.fillStyle=col;
  [[150,330],[1130,330]].forEach(([x,y])=>{rr(x-60,y-110,120,220,14);ctx.fill();ctx.save();ctx.translate(x,y+((G.anim*40)%40-20)*(up?-1:1));ctx.scale(1,up?-1:1);ctx.fillStyle=up?'rgba(181,140,255,.6)':'rgba(111,240,160,.5)';
    for(let k=-1;k<=1;k++){ctx.beginPath();ctx.moveTo(-22,k*50-12);ctx.lineTo(0,k*50+12);ctx.lineTo(22,k*50-12);ctx.lineTo(22,k*50-2);ctx.lineTo(0,k*50+22);ctx.lineTo(-22,k*50-2);ctx.fill()}ctx.restore();ctx.fillStyle=col});
}
function drawCourse(){
  const up=G.grav<0,edge=up?'#b58cff':'#6ff0a0';
  G.c.solids.forEach((poly,i)=>{if(i<2)return;ctx.beginPath();poly.forEach(([x,y],k)=>k?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
    ctx.fillStyle=SOLID_GRAD;ctx.fill();ctx.strokeStyle=edge;ctx.lineWidth=3;ctx.stroke()});
  // cup and flag
  const cp=G.c.cup;ctx.fillStyle='#05070f';ctx.fillRect(cp.x,cp.y,cp.w,cp.h);
  const fx=cp.x+cp.w/2,fy=cp.up?cp.y+cp.h:cp.y,dir=cp.up?1:-1;ctx.strokeStyle='#e6ecfa';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(fx,fy);ctx.lineTo(fx,fy+dir*70);ctx.stroke();
  ctx.fillStyle='#ff6f91';ctx.beginPath();ctx.moveTo(fx,fy+dir*70);ctx.lineTo(fx+30,fy+dir*(62-Math.sin(G.anim*4)*3));ctx.lineTo(fx,fy+dir*52);ctx.fill();
  // gates and switches
  G.gates.forEach(g=>{if(g.open)return;ctx.beginPath();g.poly.forEach(([x,y],k)=>k?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle='#ffb36b';ctx.globalAlpha=.85;ctx.fill();ctx.globalAlpha=1;
    ctx.fillStyle='#3a2a10';for(let x=g.poly[0][0]+8;x<g.poly[1][0]-8;x+=26)ctx.fillRect(x,g.poly[0][1]+3,12,8)});
  G.sw.forEach(s=>{ctx.fillStyle=s.on?'#6ff0a0':'#ffd36b';ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=s.on?6:16;ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,7);ctx.fill();ctx.shadowBlur=0;
    ctx.fillStyle='#1a1a1a';ctx.fillRect(s.x-6,s.y-2,12,4);if(!s.on)label('SWITCH',s.x,s.y+38,'#ffd36b',14,'center',700)});
}
function drawBall(){
  const b=G.ball,sc=G.sink>0?Math.max(.1,1-G.sink):1;
  b.trail.forEach(([x,y],i)=>{ctx.globalAlpha=i/b.trail.length*.35;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y,BR*i/b.trail.length,0,7);ctx.fill()});ctx.globalAlpha=1;
  const g=ctx.createRadialGradient(b.x-3,b.y-3,1,b.x,b.y,BR*sc);g.addColorStop(0,'#fff');g.addColorStop(1,'#c3cddc');ctx.fillStyle=g;ctx.beginPath();ctx.arc(b.x,b.y,BR*sc,0,7);ctx.fill();
  if(S==='PLAY'&&b.rest&&!aim){const dir=G.grav>0?-1:1,y=b.y+dir*(26+Math.sin(G.anim*5)*4);ctx.fillStyle='#ffd36b';ctx.beginPath();ctx.moveTo(b.x-7,y);ctx.lineTo(b.x+7,y);ctx.lineTo(b.x,y-dir*10);ctx.fill()}
  if(aim&&b.rest){const[vx,vy]=aimVel();if(Math.hypot(vx,vy)>60){
    ctx.strokeStyle='rgba(255,211,107,.8)';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x-(aim.x-aim.sx),b.y-(aim.y-aim.sy));ctx.stroke();
    preview(vx,vy).forEach(([x,y],i)=>{ctx.globalAlpha=1-i/28;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y,3,0,7);ctx.fill()});ctx.globalAlpha=1;
    const pw=Math.min(1,Math.hypot(vx,vy)/(MAX_PULL*POWER));ctx.fillStyle='rgba(10,15,30,.7)';rr(b.x-40,b.y+(G.grav>0?24:-36),80,12,6);ctx.fill();ctx.fillStyle=pw>.85?'#ff6f91':'#ffd36b';rr(b.x-38,b.y+(G.grav>0?26:-34),76*pw,8,4);ctx.fill()}}
}
function aimVel(){let dx=aim.sx-aim.x,dy=aim.sy-aim.y;const l=Math.hypot(dx,dy);if(l>MAX_PULL){dx*=MAX_PULL/l;dy*=MAX_PULL/l}return[dx*POWER,dy*POWER]}
function drawRings(x,y,done){for(let k=0;k<5;k++){const on=k<done;ctx.strokeStyle=on?'#6ff0a0':'#3a4670';ctx.lineWidth=4;ctx.beginPath();ctx.arc(x+k*28,y,9,0,7);ctx.stroke();if(on){ctx.fillStyle='rgba(111,240,160,.4)';ctx.fill()}}}
function drawHUD(){
  ctx.fillStyle='rgba(6,10,24,.78)';ctx.fillRect(0,0,W,52);
  title(`${G.c.key}`,16,34,G.c.col,20,'left');label(G.c.name,124,34,'#e6ecfa',21,'left');
  label(`Strokes ${G.strokes}  ·  Par ${G.c.par}`,560,34,G.strokes<=G.c.par?'#e6ecfa':'#ffb36b',21);
  const up=G.grav<0;ctx.fillStyle=up?'#b58cff':'#6ff0a0';rr(720,12,150,30,15);ctx.fill();label(up?'⇅ Gravity UP':'⇅ Gravity DOWN',795,33,'#0a0f1e',17,'center',700);
  label('Rings',920,34,'#9aa6c4',17,'left');drawRings(980,28,G.ending?5:lvl);
  if(muted&&!G.storm)label('🔇 Muted (M)',1195,33,'#9aa6c4',15,'center',600);
  if(G.storm){const p=G.stormT/G.storm;ctx.fillStyle='#28345a';rr(1130,18,130,16,8);ctx.fill();ctx.fillStyle=p<.3?'#ff6f91':'#ffb36b';rr(1130,18,130*p,16,8);ctx.fill();label('storm',1195,49,'#ff9ab0',12,'center',700)}
  if(G.c.tip&&G.strokes===0&&!aim){ctx.font='600 20px Barlow,sans-serif';const tw=ctx.measureText(G.c.tip).width+40;ctx.fillStyle='rgba(6,10,24,.8)';rr(W/2-tw/2,64,tw,40,10);ctx.fill();label(G.c.tip,W/2,91,'#e6ecfa',20)}
  if(G.flash>0&&!noMotion()){ctx.fillStyle=`rgba(${G.grav<0?'181,140,255':'111,240,160'},${G.flash*.25})`;ctx.fillRect(0,0,W,H)}
  G.pts.forEach(p=>{ctx.globalAlpha=1-p.t/p.life;ctx.fillStyle=p.col;ctx.beginPath();ctx.arc(p.x,p.y,3.5,0,7);ctx.fill()});ctx.globalAlpha=1;
  G.fx.forEach(f=>{ctx.globalAlpha=clamp(1.6-f.t,0,1);title(f.text,f.x,f.y-f.t*25,f.col,20);ctx.globalAlpha=1});
}
function portrait(who,x,y,r){
  ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.clip();ctx.fillStyle=who==='J'?'#1d2c5a':'#13263a';ctx.fillRect(x-r,y-r,2*r,2*r);
  const talk=Math.sin(G.anim*18)>0&&story&&story.ch<(story.lines[story.idx]?.[1]?.length||0);
  if(who==='J'){ctx.fillStyle='#e8ecf4';ctx.beginPath();ctx.ellipse(x,y+r*.95,r*.9,r*.55,0,0,7);ctx.fill();ctx.fillStyle='#ff6f91';ctx.fillRect(x-r*.6,y+r*.62,r*.25,r*.12);
    ctx.fillStyle='#dfe6f2';ctx.beginPath();ctx.arc(x,y-r*.02,r*.62,0,7);ctx.fill();ctx.fillStyle='#1a2140';ctx.beginPath();ctx.arc(x,y-r*.02,r*.5,0,7);ctx.fill();
    ctx.fillStyle='#b07a58';ctx.beginPath();ctx.ellipse(x,y+r*.05,r*.34,r*.4,0,0,7);ctx.fill();ctx.fillStyle='#3a2216';ctx.beginPath();ctx.ellipse(x,y-r*.24,r*.36,r*.18,0,Math.PI,0);ctx.fill();
    ctx.fillStyle='rgba(255,200,120,.55)';ctx.beginPath();ctx.ellipse(x,y-r*.42,r*.44,r*.14,0,Math.PI,0);ctx.fill();
    ctx.fillStyle='#222';ctx.beginPath();ctx.arc(x-r*.13,y,r*.045,0,7);ctx.arc(x+r*.13,y,r*.045,0,7);ctx.fill();
    ctx.strokeStyle='#6a3a2a';ctx.lineWidth=2;ctx.beginPath();talk?ctx.ellipse(x,y+r*.22,r*.07,r*.05,0,0,7):ctx.arc(x,y+r*.16,r*.09,.2,Math.PI-.2);ctx.stroke();
  }else{const by=y+Math.sin(G.anim*3)*3;ctx.fillStyle='#e9eef8';ctx.beginPath();ctx.arc(x,by,r*.58,0,7);ctx.fill();ctx.fillStyle='#c5cfe2';ctx.beginPath();ctx.arc(x+r*.1,by+r*.1,r*.5,0,7);ctx.fill();
    ctx.fillStyle='#0e1530';ctx.beginPath();ctx.arc(x,by-r*.04,r*.28,0,7);ctx.fill();ctx.fillStyle=talk?'#ffd36b':'#6ff0a0';ctx.beginPath();ctx.arc(x,by-r*.04,r*.15,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x+r*.05,by-r*.1,r*.05,0,7);ctx.fill();
    ctx.strokeStyle='#c5cfe2';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,by-r*.58);ctx.lineTo(x,by-r*.8);ctx.stroke();ctx.fillStyle='#ff6f91';ctx.beginPath();ctx.arc(x,by-r*.82,r*.07,0,7);ctx.fill();
    ctx.strokeStyle='rgba(111,240,160,.6)';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,by+r*.62,r*.4,r*.08,0,0,7);ctx.stroke()}
  ctx.restore();ctx.strokeStyle=who==='J'?'#ff6f91':'#6ff0a0';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.stroke();
}
function drawStory(){
  const ln=story.lines[story.idx];if(!ln)return;
  ctx.fillStyle='#04060e';ctx.fillRect(0,0,W,56);ctx.fillRect(0,H-56,W,56);label('S · skip',W-20,H-22,'#4f5b78',18,'right');
  if(ln[0]==='T'){ctx.fillStyle='rgba(4,6,14,.72)';ctx.fillRect(0,0,W,H);ctx.globalAlpha=clamp(story.ch/20,0,1);
    label(ln[1],W/2,300,LEVELS[Math.min(lvl,4)].col,30,'center',700);title(ln[2],W/2,384,'#e6ecfa',64);ctx.globalAlpha=1;label('Press Enter or click',W/2,470,'#9aa6c4',22,'center',500);return}
  const txt=ln[1].slice(0,Math.floor(story.ch)),done=story.ch>=ln[1].length;
  if(ln[0]==='N'){ctx.fillStyle='rgba(4,6,14,.82)';rr(140,520,1000,110,12);ctx.fill();wrap(txt,180,566,920,32,'#e6ecfa',24,'italic')}
  else{const who=ln[0],name=who==='J'?'Captain Juno · Golfer':'ORBIT · AI Caddie';
    ctx.fillStyle='rgba(6,10,24,.94)';rr(60,478,1160,170,14);ctx.fill();ctx.strokeStyle=who==='J'?'#ff6f91':'#6ff0a0';ctx.lineWidth=2;ctx.stroke();
    portrait(who,150,563,66);title(name,240,522,who==='J'?'#ff9ab0':'#6ff0a0',18,'left');wrap(txt,240,562,940,32,'#f0f4ff',24)}
  if(done&&Math.sin(G.anim*6)>0)label('▸ Enter',W-90,630,'#6ff0a0',22,'center',700);
}
function overlay(head,lines,cta,starsN){
  ctx.fillStyle='rgba(6,10,24,.84)';ctx.fillRect(0,0,W,H);let y=starsN?200:250;title(head,W/2,y,'#e6ecfa',46);
  if(starsN){y+=64;for(let k=0;k<3;k++)label('★',W/2-70+k*70,y,k<starsN?'#ffd36b':'#28345a',58,'center',700);y+=10}
  lines.forEach((s,i)=>label(s,W/2,y+60+i*34,'#cdd6ee',22,'center',500));if(cta)label(cta,W/2,y+60+lines.length*34+46,'#6ff0a0',26,'center',700);
}
const cards=()=>LEVELS.map((L,i)=>({x:70+i*232,y:320,w:212,h:270,i}));
function drawMenu(){
  ctx.fillStyle=MENU_BG;ctx.fillRect(0,0,W,H);
  stars.forEach(([x,y,r])=>{ctx.fillStyle='rgba(255,255,255,.55)';ctx.fillRect(x,y,r,r)});
  ctx.fillStyle=MENU_EARTH;ctx.beginPath();ctx.arc(1080,900,380,0,7);ctx.fill();
  title('GOLF GRAVITY',W/2,130,'#e6ecfa',64);
  label('Five holes in orbit. One broken gravity generator.',W/2,184,'#cdd6ee',25,'center',500);
  const total=prog.stars.reduce((a,b)=>a+(b||0),0);label(`Pick a hole  ·  ★ ${total}/15`,W/2,268,'#6ff0a0',27,'center',700);
  cards().forEach(({x,y,w,h,i})=>{const L=LEVELS[i],on=i===menuSel,open=unlocked(i),st=prog.stars[i]||0;
    ctx.fillStyle=on?'#1e2a4c':'rgba(14,20,40,.93)';rr(x,y,w,h,12);ctx.fill();ctx.strokeStyle=on?L.col:'#28345a';ctx.lineWidth=on?3:1.5;ctx.stroke();
    ctx.fillStyle=open?L.col:'#28345a';rr(x,y,w,8,4);ctx.fill();
    title(L.key,x+w/2,y+58,open?L.col:'#4f5b78',22);label(L.name,x+w/2,y+92,open?'#e6ecfa':'#4f5b78',22,'center',700);
    if(!open){ctx.strokeStyle='#4f5b78';ctx.lineWidth=5;ctx.beginPath();ctx.arc(x+w/2,y+146,14,Math.PI,0);ctx.stroke();ctx.fillStyle='#4f5b78';rr(x+w/2-22,y+146,44,36,6);ctx.fill();
      label(`Sink ${LEVELS[i-1].key} to unlock`,x+w/2,y+232,'#4f5b78',17);return}
    const f=['Learn to shoot','Ceiling cup: flip!','Ride the ceiling','Switch, then cup','Gravity flips itself'][i];
    label(f,x+w/2,y+140,'#cdd6ee',18);label(`Par ${L.par}`,x+w/2,y+170,'#9aa6c4',17,'center',500);
    for(let k=0;k<3;k++)label('★',x+w/2-30+k*30,y+232,k<st?'#ffd36b':'#28345a',28,'center',700);
    label(prog.best[i]?`Best ${prog.best[i]} pts`:'Not played',x+w/2,y+258,prog.best[i]?'#6ff0a0':'#4f5b78',15);
  });
  label('Click a hole or press 1–5 · ← → and Enter also work',W/2,640,'#cdd6ee',20,'center',500);
}
function render(){
  syncButtons();
  ctx.save();if(G&&G.shake>0&&!noMotion())ctx.translate(rnd(-4,4),rnd(-4,4));
  if(S==='MENU'){drawMenu();ctx.restore();return}
  drawBack();drawCourse();drawBall();
  if(S==='STORY'){if(G.ending){ctx.fillStyle='rgba(6,10,24,.5)';ctx.fillRect(0,0,W,90);drawRings(W/2-56,46,5)}drawStory();ctx.restore();return}
  drawHUD();
  if(S==='RESULT'){const last=lvl===LEVELS.length-1;
    overlay(G.label,[`${G.c.key} · ${G.strokes} stroke${G.strokes>1?'s':''} (par ${G.c.par}) · ${G.flips} flip${G.flips===1?'':'s'} · ${G.time.toFixed(1)} s`,`Score ${G.score}${G.newBest?'  ·  NEW BEST!':''}  ·  gravity ring ${lvl+1}/5 synced`],
      last?'Enter to see if the Open is saved':`Enter for ${LEVELS[lvl+1].key} · R to replay · L for holes`,G.stars)}
  ctx.restore();
}

/* ---------- loop ---------- */
let acc=0,last=performance.now();
function frame(now){requestAnimationFrame(frame);acc+=Math.min((now-last)/1000,.25);last=now;while(acc>=DT){update(DT);acc-=DT}render()}
requestAnimationFrame(frame);

/* ---------- input ---------- */
function pos(e){const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height]}
function chooseLevel(i){if(!unlocked(i)){tone(90,.1);return}menuSel=i;audioOn();startLevel(i,true)}
cv.addEventListener('pointerdown',e=>{audioOn();cv.focus();const[x,y]=pos(e);
  if(e.button===2){flip();return}
  if(S==='MENU'){const c=cards().find(c=>x>=c.x&&x<=c.x+c.w&&y>=c.y&&y<=c.y+c.h);if(c)chooseLevel(c.i);return}
  if(S==='STORY'){storyNext();return}
  if(S!=='PLAY'){enter();return}
  if(!G.ball.rest||G.sink)return;aim={sx:x,sy:y,x,y};cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{const[x,y]=pos(e);
  if(S==='MENU'&&!aim){const c=cards().find(c=>x>=c.x&&x<=c.x+c.w&&y>=c.y&&y<=c.y+c.h);if(c)menuSel=c.i;cv.style.cursor=c&&unlocked(c.i)?'pointer':'default';return}
  cv.style.cursor=S==='PLAY'&&G&&G.ball.rest?'grab':'default';
  if(!aim)return;aim.x=x;aim.y=y;cv.style.cursor='grabbing'});
cv.addEventListener('pointerup',()=>{if(!aim)return;const[vx,vy]=aimVel();aim=null;if(Math.hypot(vx,vy)>60)shoot(vx,vy)});
cv.addEventListener('pointercancel',()=>aim=null);
window.addEventListener('blur',()=>aim=null);
cv.addEventListener('contextmenu',e=>e.preventDefault());
function enter(){audioOn();
  if(S==='MENU')chooseLevel(menuSel);else if(S==='STORY')storyNext();
  else if(S==='RESULT'){if(lvl<LEVELS.length-1){menuSel=lvl+1;startLevel(lvl+1,true)}else startEnding()}}
function restart(){audioOn();if(S==='MENU'||S==='STORY')return;startLevel(lvl,false)}
function toMenu(){S='MENU';story=null;aim=null;menuSel=lvl}
function skip(){if(S==='STORY')storyDone()}
window.addEventListener('keydown',e=>{
  const k=e.key.toLowerCase();
  if(k===' '||k.startsWith('arrow'))e.preventDefault();
  if(e.repeat)return;
  if(k==='enter'){enter();return}
  if(k===' '){if(S==='STORY')enter();else flip();return}
  if(k==='s'&&S==='STORY'){skip();return}
  if(k==='l'&&S!=='MENU'){toMenu();return}
  if(k==='r'){restart();return}
  if(k==='m'){toggleMute();return}
  if(S==='MENU'){const L=LEVELS.length;if(/^[1-9]$/.test(k)&&+k<=L)chooseLevel(+k-1);
    if(k==='arrowright')menuSel=(menuSel+1)%L;if(k==='arrowleft')menuSel=(menuSel+L-1)%L}
});
const bFlip=document.getElementById('bFlip'),bStart=document.getElementById('bStart'),bRestart=document.getElementById('bRestart'),bLevels=document.getElementById('bLevels'),bSkip=document.getElementById('bSkip');
function syncButtons(){
  bFlip.disabled=S!=='PLAY'||Boolean(G&&G.ended);
  bStart.disabled=S==='PLAY';
  bRestart.disabled=S==='MENU'||S==='STORY';
  bLevels.disabled=S==='MENU';
  bSkip.disabled=S!=='STORY';
}
bFlip.onclick=()=>{audioOn();flip();cv.focus()};
bStart.onclick=()=>{enter();cv.focus()};
bRestart.onclick=()=>{restart();cv.focus()};
bLevels.onclick=()=>{if(S!=='MENU')toMenu();cv.focus()};
bSkip.onclick=()=>{skip();cv.focus()};

/* ---------- audio ---------- */
let AC=null;
function audioOn(){if(AC)return;try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){AC=null}}
function tone(f,d=.08,type='square'){if(!AC||muted)return;try{const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=f;g.gain.value=.05;g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+d);o.connect(g).connect(AC.destination);o.start();o.stop(AC.currentTime+d+.01)}catch(e){}}
function chime(fs){if(!AC||muted)return;fs.forEach((f,i)=>{const o=AC.createOscillator(),g=AC.createGain(),t0=AC.currentTime+i*.12;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.08,t0);g.gain.exponentialRampToValueAtTime(.0001,t0+.4);o.connect(g).connect(AC.destination);o.start(t0);o.stop(t0+.45)})}
}
