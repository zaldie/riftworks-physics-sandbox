// RIFTWORKS engine: impulse rigid bodies (polygons via SAT + circles), breakable joints, rifts.
// Written from scratch for this entry. Fixed-step, iterative solver, sleeping off (sandbox chaos is the point).
let NEXT = 1;
export function makeBody(shape, x, y, opts = {}) {
  const mat = opts.mat;
  const w = opts.w || 44, h = opts.h || 44, r = opts.r || 22;
  let area = shape === 'circle' || shape === 'wheel' ? Math.PI * r * r : (shape === 'tri' ? w * h / 2 : w * h);
  const density = opts.isStatic ? 0 : (mat ? mat.density : 1);
  const mass = opts.isStatic ? 0 : Math.max(0.2, area / 900 * density);
  let inertia = shape === 'circle' || shape === 'wheel' ? 0.5 * mass * r * r : mass * (w * w + h * h) / 12;
  if (shape === 'tri') inertia = mass * (w * w + h * h) / 18;
  return {
    id: NEXT++, shape, x, y, angle: opts.angle || 0, vx: opts.vx || 0, vy: opts.vy || 0, av: opts.av || 0,
    w, h, r, matKey: opts.matKey || 'wood', mat, mass, inv: opts.isStatic ? 0 : 1 / mass,
    inertia, invI: opts.isStatic ? 0 : 1 / inertia, friction: mat ? mat.friction : 0.5, rest: mat ? mat.rest : 0.1,
    hp: opts.hp ?? (mat ? mat.hp : 100), maxHp: opts.hp ?? (mat ? mat.hp : 100),
    isStatic: !!opts.isStatic, isBomb: !!opts.bomb, isBalloon: !!opts.balloon, isThruster: !!opts.thruster,
    color: opts.color, label: opts.label, born: performance.now(), touchedFlag: false, orbiting: 0,
  };
}
export function verts(b) {
  if (b.shape === 'tri') {
    const pts = [[-b.w/2, b.h/2],[b.w/2, b.h/2],[b.w/2, -b.h/2]];
    const c = Math.cos(b.angle), s = Math.sin(b.angle);
    return pts.map(([px,py]) => ({ x: b.x + px*c - py*s, y: b.y + px*s + py*c }));
  }
  const hw = b.w/2, hh = b.h/2, c = Math.cos(b.angle), s = Math.sin(b.angle);
  return [[-hw,-hh],[hw,-hh],[hw,hh],[-hw,hh]].map(([px,py]) => ({ x: b.x + px*c - py*s, y: b.y + px*s + py*c }));
}
function axesOf(poly) {
  const ax = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], d = poly[(i+1)%poly.length];
    const ex = d.x-a.x, ey = d.y-a.y, len = Math.hypot(ex,ey) || 1;
    ax.push({ x: -ey/len, y: ex/len });
  }
  return ax;
}
function proj(poly, ax) { let mn=1e9, mx=-1e9; for (const p of poly){ const v=p.x*ax.x+p.y*ax.y; if(v<mn)mn=v; if(v>mx)mx=v;} return [mn,mx]; }
// SAT polygon-polygon: returns {nx,ny,depth} or null
export function satPoly(a, b) {
  const pa = verts(a), pb = verts(b);
  let best = null;
  for (const ax of [...axesOf(pa), ...axesOf(pb)]) {
    const [mna,mxa] = proj(pa,ax), [mnb,mxb] = proj(pb,ax);
    const overlap = Math.min(mxa,mxb) - Math.max(mna,mnb);
    if (overlap <= 0) return null;
    if (!best || overlap < best.depth) best = { nx: ax.x, ny: ax.y, depth: overlap };
  }
  // orient normal from a to b
  const dx=b.x-a.x, dy=b.y-a.y;
  if (best.nx*dx + best.ny*dy < 0){ best.nx*=-1; best.ny*=-1; }
  // contact point: average of vertices of each polygon inside the other; fallback centroid midpoint
  const inside=(p,poly)=>{ for(const ax of axesOf(poly)){ const [mn,mx]=proj(poly,ax); const v=p.x*ax.x+p.y*ax.y; if(v<mn-0.01||v>mx+0.01) return false; } return true; };
  const pts=[...pa.filter(p=>inside(p,pb)), ...pb.filter(p=>inside(p,pa))];
  if(pts.length){ best.px=pts.reduce((s,p)=>s+p.x,0)/pts.length; best.py=pts.reduce((s,p)=>s+p.y,0)/pts.length; best.contacts=pts.slice(0,4); }
  else { best.px=(a.x+b.x)/2; best.py=(a.y+b.y)/2; best.contacts=[{x:best.px,y:best.py}]; }
  return best;
}
export function circlePoly(circ, polyB) {
  const pb = verts(polyB);
  // closest point on polygon edges
  let closest = null, cd = 1e18;
  for (let i=0;i<pb.length;i++){
    const a=pb[i], d=pb[(i+1)%pb.length], ex=d.x-a.x, ey=d.y-a.y, L2=ex*ex+ey*ey||1;
    let t=((circ.x-a.x)*ex+(circ.y-a.y)*ey)/L2; t=Math.max(0,Math.min(1,t));
    const px=a.x+ex*t, py=a.y+ey*t, dx=circ.x-px, dy=circ.y-py, dd=dx*dx+dy*dy;
    if(dd<cd){cd=dd;closest={x:px,y:py};}
  }
  const dist=Math.sqrt(cd);
  // centre inside polygon?
  let inside=true; const axList=axesOf(pb);
  for(const ax of axList){ const [mn,mx]=proj(pb,ax); const v=circ.x*ax.x+circ.y*ax.y; if(v<mn||v>mx){inside=false;break;} }
  if(!inside && dist>=circ.r) return null;
  if(inside){
    // push out along smallest axis
    let best=null;
    for(const ax of axList){ const [mn,mx]=proj(pb,ax); const v=circ.x*ax.x+circ.y*ax.y; const dep=Math.min(v-mn,mx-v)+circ.r; if(!best||dep<best.depth){ const dir=(v-mn<mx-v)?-1:1; best={nx:ax.x*dir,ny:ax.y*dir,depth:dep,px:circ.x,py:circ.y}; } }
    return best;
  }
  const nx=(circ.x-closest.x)/(dist||1), ny=(circ.y-closest.y)/(dist||1);
  return { nx, ny, depth: circ.r-dist, px: closest.x, py: closest.y };
}
export function collide(a, b) {
  const ac = a.shape==='circle'||a.shape==='wheel', bc = b.shape==='circle'||b.shape==='wheel';
  if (ac && bc) {
    const dx=b.x-a.x, dy=b.y-a.y, d=Math.hypot(dx,dy), rr=a.r+b.r;
    if (d>=rr||d===0) return null;
    return { nx:dx/d, ny:dy/d, depth:rr-d, px:(a.x+b.x)/2, py:(a.y+b.y)/2 };
  }
  if (ac && !bc) { const r=circlePoly(a,b); if(r){ r.nx*=-1; r.ny*=-1; } return r; }
  if (!ac && bc) return circlePoly(b,a);
  return satPoly(a,b);
}
export function applyImpulse(b, jx, jy, px, py) {
  b.vx += jx*b.inv; b.vy += jy*b.inv;
  const rx=px-b.x, ry=py-b.y; b.av += (rx*jy - ry*jx)*b.invI;
}
export function solveContact(a, b, hit, stats) {
  if(a.sleeping && b.sleeping) return;
  // a sleeping body acts static until a hard hit wakes it
  for(const [s,o] of [[a,b],[b,a]]){
    if(s.sleeping){
      const os=Math.abs(o.vx)+Math.abs(o.vy);
      if(os>230){ s.sleeping=false; s.sleepT=0; }
      else { const sv=[s.inv,s.invI]; s.inv=0; s.invI=0; solveContactInner(a,b,hit,stats); s.inv=sv[0]; s.invI=sv[1]; return; }
    }
  }
  solveContactInner(a,b,hit,stats);
}
function solveContactInner(a, b, hit, stats) {
  // solve each contact point (flat stacks need both corners, not one averaged point)
  const contacts = hit.contacts || [{x:hit.px, y:hit.py}];
  // positional correction once, at the averaged point
  {
    const totalInv0=a.inv+b.inv;
    if(totalInv0>0){ const corr=Math.max(hit.depth-0.5,0)*0.6/totalInv0; a.x-=hit.nx*corr*a.inv; a.y-=hit.ny*corr*a.inv; b.x+=hit.nx*corr*b.inv; b.y+=hit.ny*corr*b.inv; }
  }
  hit.nContacts = contacts.length;
  for(const cp of contacts) solvePoint(a,b,hit,cp,stats);
  // resting contact kills rocking (the "walking stack" bug)
  if(Math.abs(hit.nx)<0.4){ a.av*=0.85; b.av*=0.85; }
}
function solvePoint(a, b, hit, cp, stats) {
  const nx=hit.nx, ny=hit.ny;
  const rx1=cp.x-a.x, ry1=cp.y-a.y, rx2=cp.x-b.x, ry2=cp.y-b.y;
  const rvx=(b.vx - b.av*ry2)-(a.vx - a.av*ry1), rvy=(b.vy + b.av*rx2)-(a.vy + a.av*rx1);
  const vn=rvx*nx+rvy*ny;
  if(a.inv+b.inv===0) return;
  if (vn<0){
    const rest=Math.max(a.rest,b.rest);
    const rn1=rx1*ny-ry1*nx, rn2=rx2*ny-ry2*nx;
    const kn=a.inv+b.inv+rn1*rn1*a.invI+rn2*rn2*b.invI;
    let j=-(1+rest)*vn/(kn||1)/(hit.nContacts||1);
    applyImpulse(a,-j*nx,-j*ny,cp.x,cp.y); applyImpulse(b,j*nx,j*ny,cp.x,cp.y);
    // friction
    const tx=-ny, ty=nx;
    const rvx2=(b.vx - b.av*ry2)-(a.vx - a.av*ry1), rvy2=(b.vy + b.av*rx2)-(a.vy + a.av*rx1);
    const vt=rvx2*tx+rvy2*ty, rt1=rx1*ty-ry1*tx, rt2=rx2*ty-ry2*tx;
    const kt=a.inv+b.inv+rt1*rt1*a.invI+rt2*rt2*b.invI;
    let jt=-vt/(kt||1); const mu=Math.sqrt(a.friction*b.friction);
    jt=Math.max(-j*mu,Math.min(j*mu,jt));
    applyImpulse(a,-jt*tx,-jt*ty,cp.x,cp.y); applyImpulse(b,jt*tx,jt*ty,cp.x,cp.y);
    const impact=Math.abs(vn);
    if (impact>260){ damage(a,impact-220,stats); damage(b,impact-220,stats); }
  }
}
function damage(b, amt, stats){
  if(b.isStatic) return;
  if(b.isBomb){ // bombs ignore chip damage but a hard impact (fall >~150px) sets them off
    if(amt>300 && stats) stats.breakBody(b);
    return;
  }
  b.hp-=amt*0.12;
  if(b.hp<=0 && stats) stats.breakBody(b);
}
export function stepWorld(world, dt) {
  const g = world.gravity * 900;
  const sub=2, sdt=dt/sub;
  for(let s=0;s<sub;s++){
    for(const b of world.bodies){
      if(b.inv===0) continue;
      if(b.sleeping){ b.vx=0; b.vy=0; b.av=0; continue; }
      // inside a rift, gravity nearly vanishes — debris can truly orbit
      let gScale=1; for(const r of world.rifts){ const dd=Math.hypot(r.x-b.x,r.y-b.y); if(dd<r.radius) gScale=Math.min(gScale,0.12); }
      b.vy += g*gScale*sdt;
      if(b.isBalloon) b.vy -= 1500*sdt;
      if(b.isThruster){ b.vx += Math.cos(b.angle- Math.PI/2)*900*sdt; b.vy += Math.sin(b.angle-Math.PI/2)*900*sdt; }
      // rifts: strong centre pull + tangential speed regulation toward a stable orbit
      for(const r of world.rifts){
        const dx=r.x-b.x, dy=r.y-b.y, d=Math.hypot(dx,dy)||1;
        if(d<r.radius){
          const ux=dx/d, uy=dy/d, tx=-uy, ty=ux;
          const pull=(r.strength??1)*(500+1500*Math.max(0,1-d/r.radius));
          b.vx += ux*pull*sdt; b.vy += uy*pull*sdt;
          const vt=b.vx*tx+b.vy*ty, want=250;
          b.vx += tx*(want-vt)*2.2*sdt; b.vy += ty*(want-vt)*2.2*sdt;
          const spd=Math.abs(b.vx)+Math.abs(b.vy);
          if(d<r.radius && spd>90) b.orbiting+=sdt; else b.orbiting=Math.max(0,b.orbiting-sdt*0.5);
        }
      }
      if(world.wind) b.vx += world.wind*sdt;
      b.vx*= (1-0.02*sdt*10); b.av*= (1-0.4*sdt);
      // hard speed caps: <= ~10px per substep for anything, so nothing can tunnel through floors or walls
      const MAXV=1250; b.vx=Math.max(-MAXV,Math.min(MAXV,b.vx)); b.vy=Math.max(-MAXV,Math.min(MAXV,b.vy));
      if(b.isBalloon) b.vy=Math.max(-170,b.vy);
      b.av=Math.max(-12,Math.min(12,b.av));
      b.x+=b.vx*sdt; b.y+=b.vy*sdt; b.angle+=b.av*sdt;
    }
    // joints
    for(const j of [...world.joints]){
      const a=j.a,b=j.b; if(!world.bodies.includes(a)||!world.bodies.includes(b)){ world.joints.splice(world.joints.indexOf(j),1); continue; }
      const pa=local(a,j.ax,j.ay), pb=local(b,j.bx,j.by);
      const dx=pb.x-pa.x, dy=pb.y-pa.y, d=Math.hypot(dx,dy)||0.001;
      const diff=(d-j.rest)/d;
      if(Math.abs(d-j.rest)> (j.breakDist||26) && j.breakable){ world.joints.splice(world.joints.indexOf(j),1); world.stats.jointsBroken++; world.spawnSparks(pa.x,pa.y,6,'#ffe08a'); continue; }
      const corr=diff*0.5*j.stiff;
      const ti=a.inv+b.inv; if(ti===0) continue;
      a.x+=dx*corr*(a.inv/ti)*2*0.5; a.y+=dy*corr*(a.inv/ti);
      b.x-=dx*corr*(b.inv/ti); b.y-=dy*corr*(b.inv/ti);
      const rvx=b.vx-a.vx, rvy=b.vy-a.vy;
      a.vx+=rvx*0.02; a.vy+=rvy*0.02; b.vx-=rvx*0.02; b.vy-=rvy*0.02;
      // cancel radial (rope-stretching) velocity so hanging / wheeled bodies do not free-fall
      const ux=dx/d, uy=dy/d; const rvn=rvx*ux+rvy*uy;
      const stretch = d>j.rest ? rvn : rvn*0.4;
      a.vx+=ux*stretch*(a.inv/ti)*0.9; a.vy+=uy*stretch*(a.inv/ti)*0.9;
      b.vx-=ux*stretch*(b.inv/ti)*0.9; b.vy-=uy*stretch*(b.inv/ti)*0.9;
    }
    // sleep bookkeeping: a slow body resting on something below it dozes off (stable stacks)
    for(const b of world.bodies){
      if(b.inv===0||b.sleeping) continue;
      const speed=Math.abs(b.vx)+Math.abs(b.vy)+Math.abs(b.av)*30;
      let supported=false;
      for(const o of world.bodies){ if(o!==b && Math.abs(o.x-b.x)<(b.w+o.w)/2+4 && o.y>b.y && o.y-b.y < (b.h+o.h)/2+10) { supported=true; break; } }
      if(speed<70 && supported){ b.sleepT=(b.sleepT||0)+sdt; if(b.sleepT>0.13){ b.sleeping=true; b.vx=b.vy=b.av=0; } }
      else b.sleepT=0;
    }
    // collisions: find contacts once per substep, then iterate the solver over them (3x cheaper)
    const bs=world.bodies;
    const contacts=[];
    for(let i=0;i<bs.length;i++) for(let k=i+1;k<bs.length;k++){
      const a=bs[i], b=bs[k]; if(a.inv===0&&b.inv===0&&!a.sleeping&&!b.sleeping) { /* still skip */ }
      if(a.inv===0&&b.inv===0) continue;
      const dx=b.x-a.x, dy=b.y-a.y; const ra=(a.shape==='circle'||a.shape==='wheel')?a.r:Math.hypot(a.w,a.h)/2, rb=(b.shape==='circle'||b.shape==='wheel')?b.r:Math.hypot(b.w,b.h)/2; const rr=ra+rb+10;
      if(dx*dx+dy*dy>rr*rr) continue;
      const hit=collide(a,b); if(hit) contacts.push([a,b,hit]);
    }
    for(let it=0;it<3;it++) for(const [a,b,hit] of contacts){ if(!bs.includes(a)||!bs.includes(b)) continue; solveContact(a,b,hit,world.stats); }
    // bombs fuse by impact handled in stats via check
  }
}
export function local(b, lx, ly){ const c=Math.cos(b.angle), s=Math.sin(b.angle); return { x:b.x+lx*c-ly*s, y:b.y+lx*s+ly*c }; }
