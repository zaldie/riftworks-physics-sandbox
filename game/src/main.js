// RIFTWORKS main: loop, input, toolbar, scenes, screenshot staging.
import { World } from './world.js';
import { stepWorld, makeBody } from './engine.js';
import { draw } from './render.js';
import { TOOLS, MATERIALS, CHALLENGES, W, H } from './config.js';
import { stageShot } from './shots.js';
import { initAudio, setMuted, sfxBoom, sfxBreak, sfxPop, sfxWin } from './audio.js';
const cv=document.getElementById('game'), ctx=cv.getContext('2d');
cv.width=W; cv.height=H;
const world=new World();
world.onBoom=()=>sfxBoom();
let lastBreakSfx=0;
world.onBreak=(kind)=>{ const n=performance.now(); if(n-lastBreakSfx<70) return; lastBreakSfx=n; sfxBreak(kind); };
const _win=world.winChallenge.bind(world); world.winChallenge=(t)=>{ const was=world.challengeDone; _win(t); if(!was&&world.challengeDone) sfxWin(); };
let tool='box', matKey='wood', linkFirst=null, drag=null, dragOff={x:0,y:0}, mouse={x:0,y:0};
const $=id=>document.getElementById(id);
// toolbar
for(const t of TOOLS){ const d=document.createElement('div'); d.className='tool'+(t.id===tool?' on':''); d.innerHTML=`<span class="ic">${t.icon}</span>${t.label}<small>${t.key}</small>`; d.onclick=()=>setTool(t.id); d.dataset.tool=t.id; $('tools').appendChild(d); }
function setTool(id){ tool=id; linkFirst=null; clearDrag(); document.querySelectorAll('.tool').forEach(e=>e.classList.toggle('on',e.dataset.tool===id)); }
function clearDrag(){ drag=null; dragPrev=null; dragVel={x:0,y:0}; }
for(const k of Object.keys(MATERIALS)){ const b=document.createElement('button'); b.textContent=MATERIALS[k].name; b.style.borderColor=MATERIALS[k].edge; if(k===matKey)b.classList.add('on'); b.onclick=()=>{matKey=k; document.querySelectorAll('#mats button').forEach(e=>e.classList.remove('on')); b.classList.add('on');}; $('mats').appendChild(b); }
for(const c of CHALLENGES){ const b=document.createElement('button'); b.textContent=`${c.name} — ${c.desc}`; b.onclick=()=>{ startChallenge(c.id); }; b.id='chal-'+c.id; $('chals').appendChild(b); }
function startChallenge(id){ clearDrag();
  if(id==='demolish'){ world.sceneCastle(); world.challenge='demolish'; banner('🏆 DEMOLITION: score 600 destruction — bombs & wrecking ball!'); }
  if(id==='tower'){ world.sceneCastle(); world.challenge='tower'; banner('🏆 SKY TOWER: stack any part above the dashed line!'); }
  if(id==='bridge'){ world.sceneBridge(); banner('🏆 GAP RUNNER: build a bridge / drive the rover to the FLAG!'); }
  if(id==='orbit'){ world.sceneCastle(); world.challenge='orbit'; banner('🏆 ORBIT TRAP: the Rift already spins debris — keep 8 parts orbiting!'); }
}
function banner(t){ $('banner').textContent=t; }
document.querySelectorAll('[data-scene]').forEach(b=>b.onclick=()=>{ clearDrag(); const s=b.dataset.scene;
  if(s==='castle'){ world.sceneCastle(); banner('🏰 CASTLE YARD — drag parts, drop a BOMB, place a RIFT, then ⏪ REWIND!'); }
  if(s==='bridge'){ world.sceneBridge(); banner('🌉 Bridge the Gap — planks are in your toolbar (key 4), Link them (key 7)!'); }
  if(s==='collapse'){ world.sceneCollapse(); banner('💥 MID-COLLAPSE — hit ⏪ REWIND to undo it, then break it better!'); }
  if(s==='rain'){ world.sceneCastle(); for(let i=0;i<26;i++) world.ball(80+Math.random()*1100,40+Math.random()*160,13+Math.random()*14,['rubber','glass','wood'][i%3]); banner('☂ BALL RAIN — pure sandbox chaos!'); }
});
$('bSound').onclick=()=>{ initAudio(); const m=$('bSound').textContent.includes('🔊'); setMuted(m); $('bSound').textContent=m?'🔇 Muted':'🔊 Sound'; };
$('bPause').onclick=()=>{ world.paused=!world.paused; $('bPause').textContent=world.paused?'▶ Play':'⏸ Pause'; };
$('bSlow').onclick=()=>{ world.slowmo=!world.slowmo; $('bSlow').classList.toggle('on',world.slowmo); };
$('bRewind').onclick=()=>world.rewind();
$('bReset').onclick=()=>{ clearDrag(); world.sceneCastle(); };
$('bBoom').onclick=()=>{ const b=world.bodies.find(x=>x.isBomb); if(b){ world.bodies.splice(world.bodies.indexOf(b),1); world.explode(b.x,b.y,190);} else world.explode(400+Math.random()*400,300,170); };
$('bShake').onclick=()=>{ world.shake=16; for(const b of world.bodies) if(!b.isStatic){ b.vx+=(Math.random()-0.5)*160; b.vy-=Math.random()*140; } };
$('grav').oninput=e=>{ world.gravity=parseFloat(e.target.value); };
function pos(e){ const r=cv.getBoundingClientRect(); return { x:(e.clientX-r.left)*W/r.width, y:(e.clientY-r.top)*H/r.height }; }
function bodyAt(p){ for(let i=world.bodies.length-1;i>=0;i--){ const b=world.bodies[i]; if(b.isStatic&&!b.pinned) continue; const dx=p.x-b.x, dy=p.y-b.y; if(Math.abs(dx)<Math.max(b.w/2,b.r)+6&&Math.abs(dy)<Math.max(b.h/2,b.r)+6) return b; } return null; }
document.addEventListener('pointerdown',()=>initAudio());
cv.addEventListener('pointerdown',e=>{ initAudio(); const p=pos(e); mouse=p;
  if(tool==='drag'){ const b=bodyAt(p); if(b&&!b.pinned){ drag=b; b.sleeping=false; b.sleepT=0; dragOff={x:b.x-p.x,y:b.y-p.y}; b.vx=b.vy=b.av=0; } return; }
  if(tool==='erase'){ const b=bodyAt(p); if(b){ world.spawnSparks(b.x,b.y,8,'#fff'); world.bodies.splice(world.bodies.indexOf(b),1);} world.rifts=world.rifts.filter(r=>Math.hypot(r.x-p.x,r.y-p.y)>85); return; }
  if(tool==='link'){ const b=bodyAt(p); if(b){ if(!linkFirst){ linkFirst=b; world.spawnSparks(b.x,b.y,5,'#ffe08a'); banner('🔗 LINK: now click the second part'); } else if(linkFirst!==b){ world.link(linkFirst,b,true); linkFirst=null; } else { linkFirst=null; banner('🔗 LINK cancelled'); } } else if(linkFirst){ linkFirst=null; banner('🔗 LINK cancelled'); } return; }
  if(tool==='pin'){ const b=bodyAt(p); if(b){ b.inv=0; b.invI=0; b.isStatic=true; b.pinned=true; b.sleeping=false; b.vx=b.vy=b.av=0; world.spawnSparks(b.x,b.y,6,'#7ef0ff'); } return; }
  if(tool==='rift'){ world.rifts.push({x:p.x,y:p.y,radius:190,strength:1}); world.spawnSparks(p.x,p.y,20,'#7ef0ff'); banner('◌ RIFT PLACED — watch debris orbit it!'); return; }
  if(tool==='rain'){ for(let i=0;i<8;i++) world.ball(p.x+(Math.random()-0.5)*90,Math.max(30,p.y-40-Math.random()*60),12+Math.random()*12,['rubber','glass','wood'][i%3]); return; }
  if(tool==='bomb'){ world.add(makeBody('circle',p.x,p.y,{r:24,mat:MATERIALS.metal,matKey:'metal',bomb:true,hp:40})); return; }
  if(tool==='box') world.box(p.x,p.y,46,46,matKey);
  if(tool==='ball') world.ball(p.x,p.y,23,matKey);
  if(tool==='plank') world.box(p.x,p.y,120,20,matKey);
  if(tool==='tri') world.add(makeBody('tri',p.x,p.y,{w:56,h:56,mat:MATERIALS[matKey],matKey}));
  if(tool==='wheel') world.add(makeBody('wheel',p.x,p.y,{r:24,mat:MATERIALS[matKey],matKey}));
  if(['box','ball','plank','tri','wheel','bomb','rain'].includes(tool)) sfxPop();
});
let dragVel={x:0,y:0}, dragPrev=null;
cv.addEventListener('pointermove',e=>{ mouse=pos(e); if(drag){ const nx=mouse.x+dragOff.x, ny=mouse.y+dragOff.y; if(dragPrev) { dragVel={x:(nx-dragPrev.x)*22, y:(ny-dragPrev.y)*22}; } dragPrev={x:nx,y:ny}; drag.x=nx; drag.y=ny; drag.vx=0; drag.vy=0; } });
addEventListener('pointerup',()=>{ if(drag){ // release with the velocity of your hand: parts can finally be THROWN
  drag.vx=Math.max(-1100,Math.min(1100,dragVel.x)); drag.vy=Math.max(-1100,Math.min(1100,dragVel.y)); } drag=null; dragPrev=null; dragVel={x:0,y:0}; });
addEventListener('keydown',e=>{
  const t=TOOLS.find(x=>x.key.toLowerCase()===e.key.toLowerCase()); if(t) setTool(t.id);
  if(e.code==='Space'){ e.preventDefault(); $('bPause').click(); }
  if(e.key==='b'||e.key==='B') setTool('bomb');
  if(e.key==='z'||e.key==='Z') world.rewind();
  if(e.key==='x'||e.key==='X') world.explode(mouse.x,mouse.y,170);
});
// screenshot staging
const q=new URLSearchParams(location.search);
if(q.get('shot')){ stageShot(q.get('shot'),world); setTimeout(()=>{ window.__shotReady=true; },350); }
else world.sceneCastle();
// loop
let last=performance.now(), acc=0;
function frame(now){ requestAnimationFrame(frame); let dt=Math.min(0.05,(now-last)/1000); last=now;
  if(!world.paused){ const steps=world.slowmo?0.35:1; acc+=dt*steps; const h=1/60; let n=0; while(acc>h&&n<4){ stepWorld(world,h); world.update(h); world.recordHistory(h); acc-=h; n++; } }
  draw(ctx,world,W,H,now/1000);
  $('score').textContent=Math.round(world.score); $('destr').textContent=Math.round(world.destruction); $('parts').textContent=world.bodies.filter(b=>!b.isStatic).length;
  for(const c of CHALLENGES){ const el=$('chal-'+c.id); if(el&&world.challenge===c.id) el.textContent=(world.challengeDone?'✅ ':'🎯 ')+c.name+' — '+c.desc; }
}
requestAnimationFrame(frame);
