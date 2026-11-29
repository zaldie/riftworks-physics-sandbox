// RIFTWORKS renderer: rich canvas scene — sky, parallax, shadows, materials with detail, rifts, particles, HUD panels drawn in DOM (this draws world only).
import { verts, local } from './engine.js';
export function draw(ctx, world, W, H, t){
  const shx=(Math.random()-0.5)*world.shake, shy=(Math.random()-0.5)*world.shake;
  ctx.save(); ctx.translate(shx,shy);
  // sky
  const sky=ctx.createLinearGradient(0,0,0,H); sky.addColorStop(0,'#1b2a52'); sky.addColorStop(0.55,'#3a5a8c'); sky.addColorStop(0.78,'#e8906a'); sky.addColorStop(1,'#f7b267');
  ctx.fillStyle=sky; ctx.fillRect(-20,-20,W+40,H+40);
  // stars fading in near the top of the dusk sky (fixed seed positions)
  ctx.fillStyle='rgba(255,255,255,.8)';
  for(let i=0;i<46;i++){ const sx=(i*167)%W, sy=(i*89)%210, tw=0.4+0.6*Math.abs(Math.sin(t*1.3+i)); ctx.globalAlpha=tw*(1-sy/240); ctx.fillRect(sx,sy,2.2,2.2); } ctx.globalAlpha=1;
  // sun + clouds + hills
  ctx.fillStyle='#ffd166'; ctx.beginPath(); ctx.arc(1120,120,44,0,6.29); ctx.fill();
  ctx.fillStyle='rgba(255,209,102,.25)'; ctx.beginPath(); ctx.arc(1120,120,70,0,6.29); ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.85)';
  for(const [cx,cy,s] of [[180,90,1],[480,60,0.7],[760,110,0.9]]){ ctx.beginPath(); ctx.ellipse(cx+Math.sin(t*0.1+cx)*8,cy,52*s,18*s,0,0,6.29); ctx.ellipse(cx+30*s,cy+4,38*s,14*s,0,0,6.29); ctx.fill(); }
  ctx.fillStyle='#2e4460'; hill(ctx,W,H,560,0.6); ctx.fillStyle='#24382e'; hill(ctx,W,H,620,1);
  // birds on the dusk wind
  ctx.strokeStyle='rgba(20,26,44,.75)'; ctx.lineWidth=2.4;
  for(const [bx,by,ph] of [[300,150,0],[380,120,1.4],[880,90,2.6]]){ const f=Math.sin(t*5+ph)*4; ctx.beginPath(); ctx.moveTo(bx-11,by+f); ctx.quadraticCurveTo(bx-4,by-6,bx,by); ctx.quadraticCurveTo(bx+4,by-6,bx+11,by+f); ctx.stroke(); }
  // pine trees + grass dressing along the yard (deterministic positions)
  for(const [tx,s] of [[60,1],[180,0.7],[700,0.8],[760,1.1],[1180,0.9],[60,1]]){ const base=world.groundY+2; ctx.fillStyle='#4a3520'; ctx.fillRect(tx-3*s,base-16*s,6*s,16*s); ctx.fillStyle='#1e4630'; for(let k=0;k<3;k++){ const wdt=(30-k*7)*s, y=base-14*s-k*15*s; ctx.beginPath(); ctx.moveTo(tx-wdt/2,y); ctx.lineTo(tx+wdt/2,y); ctx.lineTo(tx,y-20*s); ctx.closePath(); ctx.fill(); } }
  ctx.strokeStyle='rgba(140,220,120,.55)'; ctx.lineWidth=2;
  for(let gx2=14;gx2<W;gx2+=37){ const sway=Math.sin(t*1.6+gx2)*2; ctx.beginPath(); ctx.moveTo(gx2,world.groundY+3); ctx.quadraticCurveTo(gx2+sway,world.groundY-6,gx2+sway*1.6,world.groundY-11); ctx.stroke(); }
  // rifts (behind bodies, glowing swirl)
  for(const r of world.rifts){
    const halo=ctx.createRadialGradient(r.x,r.y,10,r.x,r.y,r.radius); halo.addColorStop(0,'rgba(126,240,255,.34)'); halo.addColorStop(0.55,'rgba(110,120,255,.13)'); halo.addColorStop(1,'rgba(110,120,255,0)'); ctx.fillStyle=halo; ctx.beginPath(); ctx.arc(r.x,r.y,r.radius,0,6.29); ctx.fill();
    for(let ring=3;ring>=1;ring--){ ctx.strokeStyle=`rgba(126,240,255,${0.16*ring})`; ctx.lineWidth=10*ring; ctx.beginPath(); ctx.arc(r.x,r.y,r.radius*0.32+ring*14+Math.sin(t*3+ring)*4,0,6.29); ctx.stroke(); }
    ctx.save(); ctx.translate(r.x,r.y); ctx.rotate(t*1.8);
    ctx.strokeStyle='#7ef0ff'; ctx.lineWidth=5;
    for(let arm=0;arm<3;arm++){ ctx.beginPath(); ctx.arc(0,0,26+arm*13,arm*2.1,arm*2.1+3.6); ctx.stroke(); }
    ctx.restore();
    ctx.fillStyle='#0b1026'; ctx.beginPath(); ctx.arc(r.x,r.y,20,0,6.29); ctx.fill();
    ctx.strokeStyle='rgba(126,240,255,.35)'; ctx.setLineDash([4,8]); ctx.beginPath(); ctx.arc(r.x,r.y,r.radius,0,6.29); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle='#bffbff'; ctx.font='bold 13px system-ui'; ctx.textAlign='center'; ctx.fillText('GRAVITY RIFT',r.x,r.y-r.radius*0.32-58);
  }
  // pseudo-3D ground plane: perspective grid over the yard
  ctx.save(); ctx.beginPath(); ctx.rect(0,world.groundY,W,H-world.groundY); ctx.clip();
  ctx.fillStyle='#31402c'; ctx.fillRect(0,world.groundY,W,H-world.groundY);
  ctx.strokeStyle='rgba(160,220,140,.20)'; ctx.lineWidth=2;
  for(let gx=-6;gx<22;gx++){ ctx.beginPath(); ctx.moveTo(gx*90+((gx*90-W/2)*0.12),world.groundY); ctx.lineTo(W/2+(gx*90-W/2)*1.7,H); ctx.stroke(); }
  for(let gy2=0;gy2<4;gy2++){ const y=world.groundY+10+gy2*gy2*7+gy2*8; ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke(); }
  ctx.fillStyle='rgba(255,235,180,.20)'; ctx.fillRect(0,world.groundY,W,4);
  ctx.restore();
  // tower height line for challenge
  ctx.strokeStyle='rgba(255,255,255,.5)'; ctx.setLineDash([10,8]); ctx.beginPath(); ctx.moveTo(0,240); ctx.lineTo(W,240); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle='rgba(255,255,255,.75)'; ctx.font='bold 12px system-ui'; ctx.textAlign='left'; ctx.fillText('— SKY TOWER LINE —',12,232);
  // motion trails (fast bodies streak)
  for(const b of world.bodies){ if(!b.trail) continue; b.trail.forEach((p,i)=>{ ctx.globalAlpha=i/b.trail.length*0.30; ctx.fillStyle=b.mat?b.mat.fill:'#fff'; ctx.beginPath(); ctx.arc(p.x,p.y,Math.max(3,(b.r||16)*i/b.trail.length),0,6.29); ctx.fill(); }); } ctx.globalAlpha=1;
  // soft shadows: tighter + darker when the part is near the ground, wide + faint when it flies
  for(const b of world.bodies){ if(b.isStatic) continue; const hgt=Math.max(0,world.groundY-b.y); const k=Math.max(0.25,1-hgt/560); ctx.fillStyle=`rgba(0,0,0,${0.30*k})`; ctx.beginPath(); ctx.ellipse(b.x+10,world.groundY+8,Math.max(b.w,b.r*2)*0.55*(1.6-k*0.6),6,0,0,6.29); ctx.fill(); }
  for(const b of world.bodies) drawBody(ctx,b,t);
  // joints
  ctx.lineWidth=4;
  for(const j of world.joints){ const pa=local(j.a,j.ax,j.ay), pb=local(j.b,j.bx,j.by); ctx.strokeStyle=j.breakable?'#ffe08a':'#dfe6ee'; ctx.beginPath(); ctx.moveTo(pa.x,pa.y); ctx.lineTo(pb.x,pb.y); ctx.stroke(); ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(pa.x,pa.y,3.5,0,6.29); ctx.arc(pb.x,pb.y,3.5,0,6.29); ctx.fill(); }
  // flags on poles, tied to a real block: the flag flies where its block is, and dies with it
  for(const f of (world.flags||[])){ if(!f.body||!world.bodies.includes(f.body)) continue; const fx=f.body.x+f.dx, fy=f.body.y+f.dy; ctx.strokeStyle='#e8ecf2'; ctx.lineWidth=3.4; ctx.beginPath(); ctx.moveTo(fx,fy); ctx.lineTo(fx,fy-34); ctx.stroke(); ctx.fillStyle=f.color; ctx.beginPath(); ctx.moveTo(fx,fy-34); ctx.quadraticCurveTo(fx+13,fy-32+Math.sin(t*6+fx)*3,fx+26,fy-28+Math.sin(t*6+fx+1)*4); ctx.quadraticCurveTo(fx+13,fy-22,fx,fy-20); ctx.closePath(); ctx.fill(); }
  // particles + floaters (smoke puffs rise and swell, sparks stay square)
  for(const p of world.particles){ ctx.globalAlpha=(1-p.t/p.life)*(p.smoke?0.4:1); ctx.fillStyle=p.color; if(p.smoke){ ctx.beginPath(); ctx.arc(p.x,p.y,p.size*(1+p.t*0.9),0,6.29); ctx.fill(); } else ctx.fillRect(p.x-p.size/2,p.y-p.size/2,p.size,p.size); } ctx.globalAlpha=1;
  ctx.textAlign='center';
  for(const f of world.floaters){ ctx.globalAlpha=Math.min(1,(f.life-f.t)); ctx.fillStyle=f.color; ctx.font='bold 26px system-ui'; ctx.strokeStyle='rgba(0,0,0,.55)'; ctx.lineWidth=5; const y=f.y-f.t*26; ctx.strokeText(f.text,f.x,y); ctx.fillText(f.text,f.x,y); } ctx.globalAlpha=1;
  // explosion shockwave rings + flash
  for(const r of world.rings){ ctx.globalAlpha=1-r.t/r.life; ctx.strokeStyle='#ffd166'; ctx.lineWidth=6*(1-r.t/r.life)+1; ctx.beginPath(); ctx.arc(r.x,r.y,r.r,0,6.29); ctx.stroke(); } ctx.globalAlpha=1;
  if(world.flash>0){ ctx.fillStyle=`rgba(255,220,150,${world.flash*0.5})`; ctx.fillRect(-20,-20,W+40,H+40); }
  // gentle vignette for depth
  const vg=ctx.createRadialGradient(W/2,H/2,H*0.42,W/2,H/2,H*0.95); vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,'rgba(5,8,20,.38)'); ctx.fillStyle=vg; ctx.fillRect(-20,-20,W+40,H+40);
  ctx.restore();
}
function hill(ctx,W,H,base,seed){ ctx.beginPath(); ctx.moveTo(0,base); for(let x=0;x<=W;x+=80) ctx.lineTo(x,base-40*Math.abs(Math.sin(x*0.004+seed*4))-18*Math.sin(x*0.011+seed)); ctx.lineTo(W,H); ctx.lineTo(0,H); ctx.closePath(); ctx.fill(); }
const DEPTH={x:13,y:-11}; // pseudo-3D extrusion offset: every part is a chunky 3D block now
function shade(hex,amt){ const n=parseInt(hex.slice(1),16); let r=(n>>16)+amt,g=((n>>8)&255)+amt,bl=(n&255)+amt; r=Math.max(0,Math.min(255,r)); g=Math.max(0,Math.min(255,g)); bl=Math.max(0,Math.min(255,bl)); return `rgb(${r},${g},${bl})`; }
function drawBody(ctx,b,t){
  ctx.save(); ctx.translate(b.x,b.y); ctx.rotate(b.angle);
  const dmg=b.maxHp?1-b.hp/b.maxHp:0;
  if(b.isStatic){ // ground/cliffs as 3D slabs: bright top face, darker front
    ctx.fillStyle=b.color||'#43543e'; ctx.fillRect(-b.w/2,-b.h/2,b.w,b.h);
    ctx.fillStyle='rgba(255,240,190,.35)'; ctx.fillRect(-b.w/2,-b.h/2,b.w,7);
    ctx.fillStyle='rgba(0,0,0,.18)'; for(let x=-b.w/2+30;x<b.w/2;x+=64) ctx.fillRect(x,-b.h/2+12,3,b.h-16);
    ctx.restore(); return; }
  if(b.isBomb){ const gr=ctx.createRadialGradient(-8,-8,4,0,0,b.r+2); gr.addColorStop(0,'#5a5a68'); gr.addColorStop(0.6,'#23232b'); gr.addColorStop(1,'#0c0c12'); ctx.fillStyle=gr; ctx.beginPath(); ctx.arc(0,0,b.r,0,6.29); ctx.fill(); ctx.fillStyle='#ff5d5d'; ctx.font='bold 20px system-ui'; ctx.textAlign='center'; ctx.fillText('✹',0,7); ctx.strokeStyle='#ffd166'; ctx.lineWidth=2.5; ctx.beginPath(); ctx.moveTo(6,-b.r+2); ctx.quadraticCurveTo(14,-b.r-10,20,-b.r-6); ctx.stroke(); ctx.restore(); return; }
  const m=b.mat||{fill:b.color||'#ccc',edge:'#666',dark:'#999'};
  const fill=b.color||m.fill;
  const isHex=/^#[0-9a-f]{6}$/i.test(fill);
  const topFill=isHex?shade(fill,42):fill, sideFill=isHex?shade(fill,-52):m.dark;
  ctx.fillStyle=fill; ctx.strokeStyle=m.edge; ctx.lineWidth=3;
  if(b.shape==='circle'||b.shape==='wheel'){
    // sphere shading: radial light from upper-left + rim
    const gr=ctx.createRadialGradient(-b.r*0.38,-b.r*0.42,b.r*0.15,0,0,b.r*1.05); gr.addColorStop(0,topFill); gr.addColorStop(0.55,fill); gr.addColorStop(1,sideFill);
    ctx.fillStyle=gr; ctx.beginPath(); ctx.arc(0,0,b.r,0,6.29); ctx.fill(); ctx.stroke();
    if(b.shape==='wheel'){ ctx.fillStyle='rgba(0,0,0,.35)'; for(let i=0;i<4;i++){ ctx.save(); ctx.rotate(i*Math.PI/2); ctx.fillRect(-3,-b.r+4,6,b.r-6); ctx.restore(); } const hg=ctx.createRadialGradient(-2,-2,1,0,0,7); hg.addColorStop(0,'#fff'); hg.addColorStop(1,'#9aa3ad'); ctx.fillStyle=hg; ctx.beginPath(); ctx.arc(0,0,6,0,6.29); ctx.fill(); }
    else { ctx.fillStyle='rgba(255,255,255,.65)'; ctx.beginPath(); ctx.arc(-b.r*0.36,-b.r*0.4,b.r*0.2,0,6.29); ctx.fill(); }
  } else if(b.shape==='tri'){
    // extruded wedge: side face then front face then lit top edge
    ctx.fillStyle=sideFill; ctx.beginPath(); ctx.moveTo(-b.w/2+DEPTH.x,b.h/2+DEPTH.y); ctx.lineTo(b.w/2+DEPTH.x,b.h/2+DEPTH.y); ctx.lineTo(b.w/2+DEPTH.x,-b.h/2+DEPTH.y); ctx.lineTo(b.w/2,-b.h/2); ctx.lineTo(b.w/2,b.h/2); ctx.lineTo(-b.w/2,b.h/2); ctx.closePath(); ctx.fill();
    ctx.fillStyle=fill; ctx.beginPath(); ctx.moveTo(-b.w/2,b.h/2); ctx.lineTo(b.w/2,b.h/2); ctx.lineTo(b.w/2,-b.h/2); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else {
    // 3D block: right side face (dark), top face (light parallelogram), then front face
    ctx.fillStyle=sideFill; ctx.beginPath(); ctx.moveTo(b.w/2,-b.h/2); ctx.lineTo(b.w/2+DEPTH.x,-b.h/2+DEPTH.y); ctx.lineTo(b.w/2+DEPTH.x,b.h/2+DEPTH.y); ctx.lineTo(b.w/2,b.h/2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle=topFill; ctx.beginPath(); ctx.moveTo(-b.w/2,-b.h/2); ctx.lineTo(-b.w/2+DEPTH.x,-b.h/2+DEPTH.y); ctx.lineTo(b.w/2+DEPTH.x,-b.h/2+DEPTH.y); ctx.lineTo(b.w/2,-b.h/2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle=fill;
    const r=5; ctx.beginPath(); ctx.roundRect(-b.w/2,-b.h/2,b.w,b.h,r); ctx.fill(); ctx.stroke();
    // material detail
    ctx.save(); ctx.clip();
    if(b.matKey==='wood'){ ctx.strokeStyle='rgba(120,72,20,.5)'; ctx.lineWidth=2; for(let y=-b.h/2+9;y<b.h/2;y+=11){ ctx.beginPath(); ctx.moveTo(-b.w/2,y); ctx.lineTo(b.w/2,y+3); ctx.stroke(); } ctx.fillStyle='rgba(70,42,10,.6)'; for(const [nx,ny] of [[-b.w/2+7,-b.h/2+7],[b.w/2-7,-b.h/2+7],[-b.w/2+7,b.h/2-7],[b.w/2-7,b.h/2-7]]){ ctx.beginPath(); ctx.arc(nx,ny,2,0,6.29); ctx.fill(); } }
    if(b.matKey==='stone'){ ctx.strokeStyle='rgba(60,66,72,.5)'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(-b.w/2,0); ctx.lineTo(b.w/2,0); ctx.moveTo(-b.w/6,-b.h/2); ctx.lineTo(-b.w/6,0); ctx.moveTo(b.w/4,0); ctx.lineTo(b.w/4,b.h/2); ctx.moveTo(b.w/3,-b.h/2); ctx.lineTo(b.w/3,0); ctx.moveTo(-b.w/3,0); ctx.lineTo(-b.w/3,b.h/2); ctx.stroke(); }
    if(b.matKey==='glass'){ const sw=((t*40+b.id*37)%(b.w+40))-20; ctx.fillStyle='rgba(255,255,255,.5)'; ctx.beginPath(); ctx.moveTo(-b.w/2+sw,b.h/2); ctx.lineTo(-b.w/2+sw+10,-b.h/2); ctx.lineTo(-b.w/2+sw+22,-b.h/2); ctx.lineTo(-b.w/2+sw+12,b.h/2); ctx.fill(); ctx.strokeStyle='rgba(255,255,255,.8)'; ctx.lineWidth=1.6; ctx.strokeRect(-b.w/2+5,-b.h/2+5,b.w-10,b.h-10); }
    if(b.matKey==='metal'){ ctx.fillStyle='rgba(0,0,0,.18)'; for(const [cx,cy] of [[-b.w/2+9,-b.h/2+9],[b.w/2-9,-b.h/2+9],[-b.w/2+9,b.h/2-9],[b.w/2-9,b.h/2-9]]){ ctx.beginPath(); ctx.arc(cx,cy,3.4,0,6.29); ctx.fill(); } }
    if(dmg>0.35){ ctx.strokeStyle='rgba(30,20,10,.65)'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(-b.w/4,-b.h/2); ctx.lineTo(0,0); ctx.lineTo(-b.w/6,b.h/2); ctx.moveTo(0,0); ctx.lineTo(b.w/3,b.h/4); ctx.stroke(); }
    ctx.restore();
    if(b.label){ ctx.fillStyle='rgba(0,0,0,.55)'; ctx.font='bold 11px system-ui'; ctx.textAlign='center'; ctx.fillText(b.label,0,4); }
  }
  ctx.restore();
}
