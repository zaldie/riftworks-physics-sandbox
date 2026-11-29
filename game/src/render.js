// RIFTWORKS renderer: rich canvas scene — sky, parallax, shadows, materials with detail, rifts, particles, HUD panels drawn in DOM (this draws world only).
import { verts, local } from './engine.js';
export function draw(ctx, world, W, H, t){
  const shx=(Math.random()-0.5)*world.shake, shy=(Math.random()-0.5)*world.shake;
  ctx.save(); ctx.translate(shx,shy);
  // sky
  const sky=ctx.createLinearGradient(0,0,0,H); sky.addColorStop(0,'#1b2a52'); sky.addColorStop(0.55,'#3a5a8c'); sky.addColorStop(0.78,'#e8906a'); sky.addColorStop(1,'#f7b267');
  ctx.fillStyle=sky; ctx.fillRect(-20,-20,W+40,H+40);
  // sun + clouds + hills
  ctx.fillStyle='#ffd166'; ctx.beginPath(); ctx.arc(1120,120,44,0,6.29); ctx.fill();
  ctx.fillStyle='rgba(255,209,102,.25)'; ctx.beginPath(); ctx.arc(1120,120,70,0,6.29); ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.85)';
  for(const [cx,cy,s] of [[180,90,1],[480,60,0.7],[760,110,0.9]]){ ctx.beginPath(); ctx.ellipse(cx+Math.sin(t*0.1+cx)*8,cy,52*s,18*s,0,0,6.29); ctx.ellipse(cx+30*s,cy+4,38*s,14*s,0,0,6.29); ctx.fill(); }
  ctx.fillStyle='#2e4460'; hill(ctx,W,H,560,0.6); ctx.fillStyle='#24382e'; hill(ctx,W,H,620,1);
  // rifts (behind bodies, glowing swirl)
  for(const r of world.rifts){
    for(let ring=3;ring>=1;ring--){ ctx.strokeStyle=`rgba(126,240,255,${0.16*ring})`; ctx.lineWidth=10*ring; ctx.beginPath(); ctx.arc(r.x,r.y,r.radius*0.32+ring*14+Math.sin(t*3+ring)*4,0,6.29); ctx.stroke(); }
    ctx.save(); ctx.translate(r.x,r.y); ctx.rotate(t*1.8);
    ctx.strokeStyle='#7ef0ff'; ctx.lineWidth=5;
    for(let arm=0;arm<3;arm++){ ctx.beginPath(); ctx.arc(0,0,26+arm*13,arm*2.1,arm*2.1+3.6); ctx.stroke(); }
    ctx.restore();
    ctx.fillStyle='#0b1026'; ctx.beginPath(); ctx.arc(r.x,r.y,20,0,6.29); ctx.fill();
    ctx.strokeStyle='rgba(126,240,255,.35)'; ctx.setLineDash([4,8]); ctx.beginPath(); ctx.arc(r.x,r.y,r.radius,0,6.29); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle='#bffbff'; ctx.font='bold 13px system-ui'; ctx.textAlign='center'; ctx.fillText('GRAVITY RIFT',r.x,r.y-r.radius*0.32-58);
  }
  // tower height line for challenge
  ctx.strokeStyle='rgba(255,255,255,.5)'; ctx.setLineDash([10,8]); ctx.beginPath(); ctx.moveTo(0,240); ctx.lineTo(W,240); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle='rgba(255,255,255,.75)'; ctx.font='bold 12px system-ui'; ctx.textAlign='left'; ctx.fillText('— SKY TOWER LINE —',12,232);
  // bodies shadows then bodies
  for(const b of world.bodies){ ctx.fillStyle='rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(b.x,world.groundY+8,Math.max(b.w,b.r*2)*0.55,7,0,0,6.29); ctx.fill(); }
  for(const b of world.bodies) drawBody(ctx,b,t);
  // joints
  ctx.lineWidth=4;
  for(const j of world.joints){ const pa=local(j.a,j.ax,j.ay), pb=local(j.b,j.bx,j.by); ctx.strokeStyle=j.breakable?'#ffe08a':'#dfe6ee'; ctx.beginPath(); ctx.moveTo(pa.x,pa.y); ctx.lineTo(pb.x,pb.y); ctx.stroke(); ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(pa.x,pa.y,3.5,0,6.29); ctx.arc(pb.x,pb.y,3.5,0,6.29); ctx.fill(); }
  // particles + floaters
  for(const p of world.particles){ ctx.globalAlpha=1-p.t/p.life; ctx.fillStyle=p.color; ctx.fillRect(p.x-p.size/2,p.y-p.size/2,p.size,p.size); } ctx.globalAlpha=1;
  ctx.textAlign='center';
  for(const f of world.floaters){ ctx.globalAlpha=Math.min(1,(f.life-f.t)); ctx.fillStyle=f.color; ctx.font='bold 26px system-ui'; ctx.strokeStyle='rgba(0,0,0,.55)'; ctx.lineWidth=5; const y=f.y-f.t*26; ctx.strokeText(f.text,f.x,y); ctx.fillText(f.text,f.x,y); } ctx.globalAlpha=1;
  ctx.restore();
}
function hill(ctx,W,H,base,seed){ ctx.beginPath(); ctx.moveTo(0,base); for(let x=0;x<=W;x+=80) ctx.lineTo(x,base-40*Math.abs(Math.sin(x*0.004+seed*4))-18*Math.sin(x*0.011+seed)); ctx.lineTo(W,H); ctx.lineTo(0,H); ctx.closePath(); ctx.fill(); }
function drawBody(ctx,b,t){
  ctx.save(); ctx.translate(b.x,b.y); ctx.rotate(b.angle);
  const dmg=b.maxHp?1-b.hp/b.maxHp:0;
  if(b.isStatic){ ctx.fillStyle=b.color||'#43543e'; ctx.fillRect(-b.w/2,-b.h/2,b.w,b.h); ctx.fillStyle='rgba(255,255,255,.08)'; ctx.fillRect(-b.w/2,-b.h/2,b.w,10); ctx.restore(); return; }
  if(b.isBomb){ ctx.fillStyle='#23232b'; ctx.beginPath(); ctx.arc(0,0,b.r,0,6.29); ctx.fill(); ctx.fillStyle='#ff5d5d'; ctx.font='bold 20px system-ui'; ctx.textAlign='center'; ctx.fillText('✹',0,7); ctx.strokeStyle='#ffd166'; ctx.beginPath(); ctx.moveTo(6,-b.r+2); ctx.quadraticCurveTo(14,-b.r-10,20,-b.r-6); ctx.stroke(); ctx.restore(); return; }
  const m=b.mat||{fill:b.color||'#ccc',edge:'#666',dark:'#999'};
  const fill=b.color||m.fill;
  ctx.fillStyle=fill; ctx.strokeStyle=m.edge; ctx.lineWidth=3;
  if(b.shape==='circle'||b.shape==='wheel'){
    ctx.beginPath(); ctx.arc(0,0,b.r,0,6.29); ctx.fill(); ctx.stroke();
    if(b.shape==='wheel'){ ctx.fillStyle=m.dark; for(let i=0;i<4;i++){ ctx.save(); ctx.rotate(i*Math.PI/2); ctx.fillRect(-3,-b.r+4,6,b.r-6); ctx.restore(); } ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(0,0,6,0,6.29); ctx.fill(); }
    else { ctx.fillStyle='rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(-b.r*0.35,-b.r*0.35,b.r*0.22,0,6.29); ctx.fill(); }
  } else if(b.shape==='tri'){
    ctx.beginPath(); ctx.moveTo(-b.w/2,b.h/2); ctx.lineTo(b.w/2,b.h/2); ctx.lineTo(b.w/2,-b.h/2); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else {
    const r=5; ctx.beginPath(); ctx.roundRect(-b.w/2,-b.h/2,b.w,b.h,r); ctx.fill(); ctx.stroke();
    // material detail
    ctx.save(); ctx.clip();
    if(b.matKey==='wood'){ ctx.strokeStyle='rgba(120,72,20,.5)'; ctx.lineWidth=2; for(let y=-b.h/2+9;y<b.h/2;y+=11){ ctx.beginPath(); ctx.moveTo(-b.w/2,y); ctx.lineTo(b.w/2,y+3); ctx.stroke(); } }
    if(b.matKey==='stone'){ ctx.strokeStyle='rgba(60,66,72,.45)'; ctx.beginPath(); ctx.moveTo(-b.w/4,-b.h/2); ctx.lineTo(-b.w/6,b.h/2); ctx.moveTo(b.w/5,-b.h/2); ctx.lineTo(b.w/3,b.h/2); ctx.stroke(); }
    if(b.matKey==='glass'){ ctx.fillStyle='rgba(255,255,255,.45)'; ctx.beginPath(); ctx.moveTo(-b.w/2+6,b.h/2); ctx.lineTo(-b.w/6,-b.h/2); ctx.lineTo(b.w/6,-b.h/2); ctx.lineTo(-b.w/6,b.h/2); ctx.fill(); }
    if(b.matKey==='metal'){ ctx.fillStyle='rgba(0,0,0,.18)'; for(const [cx,cy] of [[-b.w/2+9,-b.h/2+9],[b.w/2-9,-b.h/2+9],[-b.w/2+9,b.h/2-9],[b.w/2-9,b.h/2-9]]){ ctx.beginPath(); ctx.arc(cx,cy,3.4,0,6.29); ctx.fill(); } }
    if(dmg>0.35){ ctx.strokeStyle='rgba(30,20,10,.65)'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(-b.w/4,-b.h/2); ctx.lineTo(0,0); ctx.lineTo(-b.w/6,b.h/2); ctx.moveTo(0,0); ctx.lineTo(b.w/3,b.h/4); ctx.stroke(); }
    ctx.restore();
    if(b.label){ ctx.fillStyle='rgba(0,0,0,.55)'; ctx.font='bold 11px system-ui'; ctx.textAlign='center'; ctx.fillText(b.label,0,4); }
  }
  ctx.restore();
}
