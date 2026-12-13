// Tidebound Grid — pure tactics logic (browser + node share this file).
export const W = 7, H = 5;
export function rng(seed){ let a = seed>>>0; return ()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const HEROES = [
  {kind:'bell',    name:'Bellkeeper', glyph:'🔔', hp:14, dmg:4, range:2, move:2, x:1, y:1, skill:'Toll',    skillDesc:'Ring the bell: every foe within 2 takes 2 and is shoved right.'},
  {kind:'guard',   name:'Tideguard',  glyph:'🛡️', hp:19, dmg:5, range:1, move:2, x:1, y:2, skill:'Bulwark', skillDesc:'Raise a tide-wall: you and adjacent allies gain 5 shield.'},
  {kind:'lantern', name:'Lanternist', glyph:'🏮', hp:13, dmg:3, range:2, move:3, x:1, y:3, skill:'Flare',   skillDesc:'Flare a foe within 3: it is blinded and misses its next strike. (Click wounded ally to mend +4 instead of attacking.)'},
];
const ENEMY = {
  fog:    {name:'Fog Wraith',     glyph:'🌫️', hp:7,  dmg:3, range:1, move:2, armor:0},
  spitter:{name:'Fog Spitter',    glyph:'🫧', hp:5,  dmg:2, range:2, move:2, armor:0},
  brute:  {name:'Fog Brute',      glyph:'👹', hp:14, dmg:3, range:1, move:2, armor:1},
  boss:   {name:'Fog Bell Knight',glyph:'♞',  hp:30, dmg:4, range:1, move:1, armor:1},
};
const WAVES = [
  ['fog','fog','fog'],
  ['fog','brute','spitter','fog'],
  ['boss','fog','spitter'],
];
let uid = 1;
function spawnWave(g){
  const spots=[[6,0],[6,2],[6,4],[5,1],[5,3]];
  g.enemies = [];
  for(const [i,kind] of WAVES[g.wave-1].entries()){ const d=ENEMY[kind];
    let [x,y]=spots[i];
    if(at(g,x,y)){ outer: for(let cx=W-1;cx>=0;cx--) for(let cy=0;cy<H;cy++)
      if(!at(g,cx,cy)){ x=cx; y=cy; break outer; } }
    g.enemies.push({id:uid++, side:'enemy', kind, name:d.name, glyph:d.glyph,
      hp:d.hp, maxHp:d.hp, dmg:d.dmg, range:d.range, move:d.move, armor:d.armor,
      blind:false, x, y}); }
  g.log.push(`Wave ${g.wave} rises from the fog.`);
}
export function createGame(seed=20261214){
  uid = 1;
  const g = { seed, rand:rng(seed), turn:1, wave:1, phase:'player', // player|upgrade|won|lost
    heroes:HEROES.map(h=>({id:uid++, side:'hero', ...h, maxHp:h.hp, shield:0, cd:0, moved:false, acted:false})),
    enemies:[], log:['The tide is coming. Hold the grid.'], kills:0, tideCol:0, score:0 };
  spawnWave(g); return g;
}
export const all = g => [...g.heroes, ...g.enemies].filter(u=>u.hp>0);
export const at = (g,x,y) => all(g).find(u=>u.x===x&&u.y===y);
export const dist = (a,b) => Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
export const nextTideCol = g => g.turn % W; // column that floods at end of this turn
function damage(g,t,raw,source){
  let d = raw;
  if(t.side==='enemy' && t.armor) d = Math.max(1, d - t.armor);
  if(t.side==='hero' && t.shield>0){ const absorbed=Math.min(t.shield,d); t.shield-=absorbed; d-=absorbed;
    if(absorbed) g.log.push(`${t.name}'s shield absorbs ${absorbed}.`); }
  t.hp -= d;
  g.log.push(`${source} hits ${t.name} for ${d}${t.side==='enemy'&&t.armor?' (armor)':''}.`);
  if(t.hp<=0 && t.side==='enemy'){ g.kills++; g.score += t.kind==='boss'?500:t.kind==='brute'?150:100;
    g.log.push(`${t.name} dissolves.`); }
  return d;
}
export function reachable(g,u){
  const seen=new Map([[u.x+','+u.y,0]]), q=[[u.x,u.y,0]], out=[];
  while(q.length){ const [x,y,d]=q.shift(); if(d>0) out.push([x,y]); if(d===u.move) continue;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const nx=x+dx,ny=y+dy,k=nx+','+ny;
      if(nx<0||ny<0||nx>=W||ny>=H||seen.has(k)||at(g,nx,ny)) continue;
      seen.set(k,d+1); q.push([nx,ny,d+1]); } }
  return out;
}
export function moveHero(g,id,x,y){
  const u=g.heroes.find(h=>h.id===id);
  if(!u||u.hp<=0||u.moved||g.phase!=='player') return false;
  if(!reachable(g,u).some(([rx,ry])=>rx===x&&ry===y)) return false;
  u.x=x; u.y=y; u.moved=true; g.log.push(`${u.name} moves to ${x+1},${y+1}.`); return true;
}
function checkEnd(g){
  if(g.heroes.every(h=>h.hp<=0)){ g.phase='lost'; g.log.push('The lanterns go dark.'); return true; }
  if(g.enemies.every(e=>e.hp<=0)){
    if(g.wave>=3){ g.phase='won'; g.score += g.heroes.filter(h=>h.hp>0).reduce((s,h)=>s+h.hp*10,0);
      g.log.push('The Fog Bell Knight shatters. Dawn.'); }
    else { g.phase='upgrade'; g.log.push('Wave cleared — choose a boon.'); }
    return true;
  } return false;
}
export function heroAct(g,id,targetId){
  const u=g.heroes.find(h=>h.id===id), t=all(g).find(v=>v.id===targetId);
  if(!u||!t||u.hp<=0||u.acted||g.phase!=='player'||dist(u,t)>u.range) return false;
  if(t.side==='hero'){ // lanternist heals, others cannot target allies
    if(u.kind!=='lantern'||t===u||t.hp>=t.maxHp) return false;
    t.hp=Math.min(t.maxHp,t.hp+4); g.log.push(`${u.name} mends ${t.name} +4.`);
  } else {
    const crit=g.rand()<0.15?2:0;
    damage(g,t,u.dmg+crit,`${u.name}${crit?' (crit!)':''}`);
  }
  u.acted=true; checkEnd(g); return true;
}
export function heroSkill(g,id,targetId){ // cooldown skill, replaces the attack action
  const u=g.heroes.find(h=>h.id===id);
  if(!u||u.hp<=0||u.acted||u.cd>0||g.phase!=='player') return false;
  if(u.kind==='bell'){
    const foes=g.enemies.filter(e=>e.hp>0&&dist(u,e)<=2);
    if(!foes.length) return false;
    g.log.push(`${u.name} tolls the bell!`);
    for(const e of foes){ damage(g,e,2,'The toll');
      if(e.hp>0&&e.x+1<W&&!at(g,e.x+1,e.y)){ e.x+=1; g.log.push(`${e.name} is shoved right.`); } }
  } else if(u.kind==='guard'){
    for(const h of g.heroes.filter(h=>h.hp>0&&dist(u,h)<=1)) h.shield+=5;
    g.log.push(`${u.name} raises a tide-wall (+5 shield nearby).`);
  } else { // lantern flare needs a foe target in range 3
    const t=g.enemies.find(e=>e.id===targetId&&e.hp>0);
    if(!t||dist(u,t)>3) return false;
    t.blind=true; g.log.push(`${u.name} flares ${t.name} — blinded!`);
  }
  u.acted=true; u.cd=3; checkEnd(g); return true;
}
export function chooseUpgrade(g,choice){
  if(g.phase!=='upgrade') return false;
  for(const h of g.heroes.filter(h=>h.hp>0)){
    if(choice==='dmg') h.dmg+=1;
    else if(choice==='move') h.move+=1;
    else { h.maxHp+=3; h.hp=Math.min(h.maxHp,h.hp+6); }
  }
  g.wave++; g.turn++; g.tideCol=nextTideCol(g); spawnWave(g);
  for(const h of g.heroes){ h.moved=false; h.acted=false; h.cd=Math.max(0,h.cd-1); }
  g.phase='player'; return true;
}
export function intent(g,e){ // nearest living hero — shown to the player as a telegraph
  const hs=g.heroes.filter(h=>h.hp>0); if(!hs.length) return null;
  return hs.reduce((a,b)=>dist(e,b)<dist(e,a)?b:a);
}
export function endTurn(g){
  if(g.phase!=='player') return false;
  for(const e of g.enemies.filter(e=>e.hp>0)){
    const t=intent(g,e); if(!t) break;
    let steps=e.move;
    while(steps-->0 && dist(e,t)>e.range){
      const opts=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[e.x+dx,e.y+dy])
        .filter(([x,y])=>x>=0&&y>=0&&x<W&&y<H&&!at(g,x,y))
        .sort((a,b)=>(Math.abs(a[0]-t.x)+Math.abs(a[1]-t.y))-(Math.abs(b[0]-t.x)+Math.abs(b[1]-t.y)));
      if(!opts.length||Math.abs(opts[0][0]-t.x)+Math.abs(opts[0][1]-t.y)>=dist(e,t)) break;
      [e.x,e.y]=opts[0];
    }
    if(dist(e,t)<=e.range && t.hp>0){
      if(e.blind){ e.blind=false; g.log.push(`${e.name} swings blind and misses ${t.name}.`); }
      else { const enrage=e.kind==='boss'&&e.hp<=e.maxHp/2?1:0;
        damage(g,t,e.dmg+enrage+(g.rand()<0.3?1:0),`${e.name}${enrage?' (enraged)':''}`); }
    }
    if(checkEnd(g)) return true;
  }
  // tide sweep: the flooded column hurts and shoves everyone standing in it
  g.tideCol=nextTideCol(g);
  for(const u of all(g)) if(u.x===g.tideCol){
    damage(g,u,1,'The tide');
    if(u.hp>0 && u.x+1<W && !at(g,u.x+1,u.y)) u.x+=1;
  }
  if(checkEnd(g)) return true;
  g.turn++; g.tideCol=nextTideCol(g);
  for(const h of g.heroes){ h.moved=false; h.acted=false; h.cd=Math.max(0,h.cd-1); }
  return true;
}
