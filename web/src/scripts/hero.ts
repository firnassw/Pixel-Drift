/* ---------- clock ---------- */
const clockEl=document.getElementById('clock')!,dateEl=document.getElementById('dateLine')!;
function tick(){
  const d=new Date();
  clockEl.textContent=d.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}).replace(/\s?[AP]M/i,'');
  dateEl.textContent=d.toLocaleDateString([], {weekday:'long',month:'long',day:'numeric'});
}
tick();setInterval(tick,10000);

/* ---------- pixel creatures ---------- */
interface Sprite{name:string;colors:string[];map:string[]}
const SPRITES:Record<string,Sprite>={
koi:{name:'Koi',colors:['#ff7a3c','#ffb03c','#f2f0ea'],map:[
"....XX......","...XXXX..X..","..XXXXXXX.X.",".XXXXXXXXXX.","XXXXXXXXXXXX",".XXXXXXXXXX.","..XXXXXXX.X.","...XXXX..X..","....XX......"]},
jelly:{name:'Jellyfish',colors:['#ff9ec4','#ffc7dd','#c77dff'],map:[
"...XXXX...",".XXXXXXXX.","XXXXXXXXXX","XXXXXXXXXX",".XX.XX.XX.",".X..XX..X.",".X..X...X.","X...X..X..","....X....."]},
rocket:{name:'Rocket',colors:['#f2f0ea','#ff5a5a','#ffb03c'],map:[
".....X....","....XXX...","....XXX...","...XXXXX..","...XX.XX..","...XXXXX..","..XXXXXXX.",".XX.XXX.XX","....X.X...","...X...X.."]},
planet:{name:'Planet',colors:['#7dd3fc','#38bdf8','#f2f0ea'],map:[
"...XXXX...",".XXXXXXXX.",".XX.XXXXX.","XXXXXXXXXX","XX.XXXX.XX","XXXXXXXXXX",".XXXXXXXX.","...XXXX..."]},
ghost:{name:'Ghost',colors:['#f2f0ea','#d9d7cf','#9aa59f'],map:[
"...XXXX...",".XXXXXXXX.","XXXXXXXXXX","XX.XXXX.XX","XXXXXXXXXX","XXXXXXXXXX","XXXXXXXXXX","X.XX.XX.XX"]},
donut:{name:'Donut',colors:['#ff9ec4','#f2c48d','#ff5a8a'],map:[
"..XXXXXX..",".XXXXXXXX.","XXX....XXX","XX......XX","XX......XX","XXX....XXX",".XXXXXXXX.","..XXXXXX.."]},
moon:{name:'Moon',colors:['#ffd166','#f2f0ea','#ffb03c'],map:[
"....XXXX..","..XXXXXX..",".XXXX.....",".XXX......","XXX.......","XXX.......",".XXX......",".XXXX.....","..XXXXXX..","....XXXX.."]},
car:{name:'Hot Wheels',colors:['#ff5a5a','#ffb03c','#f2f0ea'],map:[
"....XXXXXX....","..XXXXXXXXXX..",".XXXXXXXXXXXX.","XXXXXXXXXXXXXX","XXXXXXXXXXXXXX","..XX......XX..",".XXXX....XXXX.","..XX......XX.."]}
};
const KEYS=Object.keys(SPRITES);
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas=document.getElementById('sea') as HTMLCanvasElement,ctx=canvas.getContext('2d')!;
interface Creature{x:number;y:number;vx:number;vy:number;px:number;c:string;ph:number;a:number}
let W=0,H=0,scene=0,creatures:Creature[]=[],mouse={x:-9999,y:-9999},running=true,raf:number|null=null;
const DPR=Math.min(devicePixelRatio||1,1.5);

function resize(){
  const r=canvas.parentElement!.getBoundingClientRect();
  W=r.width;H=r.height;
  canvas.width=W*DPR;canvas.height=H*DPR;
  ctx.setTransform(DPR,0,0,DPR,0,0);
}
function spawn(){
  const sp=SPRITES[KEYS[scene]];
  const n=W<700?7:12;
  creatures=Array.from({length:n},(_,i)=>({
    x:Math.random()*W,y:Math.random()*H,
    vx:(Math.random()*.5+.25)*(Math.random()<.5?-1:1),
    vy:(Math.random()-.5)*.3,
    px:3+Math.random()*5.5,
    c:sp.colors[i%sp.colors.length],
    ph:Math.random()*Math.PI*2,
    a:.35+Math.random()*.6
  }));
}
function drawCreature(c:Creature,t:number){
  const map=SPRITES[KEYS[scene]].map;
  const w=map[0].length,h=map.length;
  const flip=c.vx<0?-1:1;
  const bob=Math.sin(t/700+c.ph)*4;
  ctx.globalAlpha=c.a;ctx.fillStyle=c.c;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(map[y][x]!=='X')continue;
    const dx=flip===1?x:(w-1-x);
    ctx.fillRect(c.x+(dx-w/2)*c.px,c.y+(y-h/2)*c.px+bob,c.px*.92,c.px*.92);
  }
  ctx.globalAlpha=1;
}
let last=0;
function frame(t:number){
  if(!running)return;
  if(t-last>33){ /* ~30fps cap, like the extension */
    last=t;
    ctx.clearRect(0,0,W,H);
    /* faint pixel grid */
    ctx.fillStyle='rgba(242,240,234,.045)';
    for(let x=14;x<W;x+=28)for(let y=14;y<H;y+=28)ctx.fillRect(x,y,2,2);
    for(const c of creatures){
      const dx=mouse.x-c.x,dy=mouse.y-c.y,d=Math.hypot(dx,dy);
      if(d<260&&d>40){c.vx+=dx/d*.012;c.vy+=dy/d*.012;}
      const sp=Math.hypot(c.vx,c.vy),max=.9;
      if(sp>max){c.vx*=max/sp;c.vy*=max/sp;}
      if(sp<.22){c.vx*=1.02;c.vy*=1.02;}
      c.x+=c.vx;c.y+=c.vy+Math.sin(t/900+c.ph)*.18;
      if(c.x<-90)c.x=W+90;if(c.x>W+90)c.x=-90;
      if(c.y<-70)c.y=H+70;if(c.y>H+70)c.y=-70;
      drawCreature(c,t);
    }
  }
  raf=requestAnimationFrame(frame);
}
function start(){if(running&&!raf&&!reduced)raf=requestAnimationFrame(frame);}
function stop(){if(raf)cancelAnimationFrame(raf);raf=null;}
document.addEventListener('visibilitychange',()=>{
  running=!document.hidden;
  if(running)start();else stop();
});
canvas.parentElement!.addEventListener('pointermove',(e:PointerEvent)=>{
  const r=canvas.getBoundingClientRect();
  mouse.x=e.clientX-r.left;mouse.y=e.clientY-r.top;
});
canvas.parentElement!.addEventListener('pointerleave',()=>{mouse.x=-9999;mouse.y=-9999;});

/* scene switcher */
const label=document.getElementById('sceneLabel')!,btns=document.getElementById('sceneBtns')!;
const ACCENTS=['#ff7a3c','#ff9ec4','#ff5a5a','#38bdf8','#f2f0ea','#ff5a8a','#ffd166','#ffb03c'];
function setScene(i:number){
  scene=(i+KEYS.length)%KEYS.length;
  const sp=SPRITES[KEYS[scene]];
  label.textContent='[ Scene 0'+(scene+1)+' — '+sp.name+' ]';
  document.documentElement.style.setProperty('--accent',ACCENTS[scene]);
  [...btns.children].forEach((b,j)=>b.classList.toggle('on',j===scene));
  spawn();
  if(reduced){ctx.clearRect(0,0,W,H);creatures.forEach(c=>drawCreature(c,0));}
}
KEYS.forEach((k,i)=>{
  const b=document.createElement('button');
  b.textContent=String(i+1);b.title=SPRITES[k].name;
  b.setAttribute('aria-label','Scene '+(i+1)+' '+SPRITES[k].name);
  b.onclick=()=>setScene(i);
  btns.appendChild(b);
});
addEventListener('keydown',(e:KeyboardEvent)=>{
  const n=parseInt(e.key,10);
  if(n>=1&&n<=8)setScene(n-1);
});
resize();setScene(0);start();
addEventListener('resize',()=>{resize();spawn();});

/* ---------- reveal on scroll ---------- */
const io=new IntersectionObserver(es=>es.forEach(e=>{
  if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}
}),{threshold:.12});
document.querySelectorAll('.reveal').forEach(el=>io.observe(el));