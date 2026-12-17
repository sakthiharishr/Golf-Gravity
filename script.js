{
const cv=document.getElementById('cv'),ctx=cv.getContext('2d');
const W=1280,H=720,DT=1/60,GRAV=900,MAX_PULL=170,POWER=7,MAXV=1300,BR=10,REST=.42,BMIN=60,ROLLF=1.4;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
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
}
