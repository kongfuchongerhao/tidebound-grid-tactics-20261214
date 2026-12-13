import assert from 'node:assert';
import {createGame,reachable,moveHero,heroAct,heroSkill,endTurn,chooseUpgrade,dist,all,W,H} from './logic.mjs';
import {readFileSync} from 'node:fs';

// unit checks
let g=createGame(1);
assert.equal(g.heroes.length,3); assert.equal(g.enemies.length,3);
assert.ok(reachable(g,g.heroes[0]).length>0,'hero has moves');
assert.equal(moveHero(g,g.heroes[0].id,6,0),false,'cannot teleport');
assert.ok(moveHero(g,g.heroes[0].id,2,1),'legal move');
assert.equal(moveHero(g,g.heroes[0].id,3,1),false,'one move per turn');
g.heroes[2].hp=5; assert.ok(heroAct(g,g.heroes[2].id,g.heroes[2].id)===false,'no self-heal');
g.heroes[0].hp=5; g.heroes[2].x=g.heroes[0].x; g.heroes[2].y=g.heroes[0].y+1;
assert.ok(heroAct(g,g.heroes[2].id,g.heroes[0].id),'lanternist mends ally');
assert.equal(g.heroes[0].hp,9);

// skills: bulwark shield absorbs, flare blinds, toll AoE+shove, cooldown gates reuse
g=createGame(2);
assert.ok(heroSkill(g,g.heroes[1].id),'bulwark fires');
assert.ok(g.heroes[1].shield>=5 && g.heroes[0].shield>=5,'adjacent allies shielded');
assert.equal(heroSkill(g,g.heroes[1].id),false,'one action per turn');
g.enemies[0].x=3; g.enemies[0].y=3;
assert.ok(heroSkill(g,g.heroes[2].id,g.enemies[0].id),'flare in range 3');
assert.equal(g.enemies[0].blind,true,'flare blinds');
g.enemies[1].x=2; g.enemies[1].y=1; const hpBefore=g.enemies[1].hp;
assert.ok(heroSkill(g,g.heroes[0].id),'toll fires with foe in radius');
assert.ok(g.enemies[1].hp<hpBefore,'toll damages');
endTurn(g);
assert.equal(g.heroes[0].cd,2,'cooldown ticks down');
assert.equal(heroSkill(g,g.heroes[0].id),false,'cooldown blocks reuse');

// armor reduces hero damage (brute in wave 2)
g=createGame(3); g.phase='upgrade'; chooseUpgrade(g,'dmg');
const brute=g.enemies.find(e=>e.kind==='brute'); assert.ok(brute&&brute.armor===1,'brute armored');
g.heroes[1].x=brute.x-1; g.heroes[1].y=brute.y; const bhp=brute.hp;
heroAct(g,g.heroes[1].id,brute.id);
assert.ok(brute.hp>=bhp-(g.heroes[1].dmg+2-1)&&brute.hp<=bhp-(g.heroes[1].dmg-1),'armor shaves 1');

// greedy bot full games (uses skills, avoids tide column)
function play(seed){
  const g=createGame(seed); let guard=0;
  while(!['won','lost'].includes(g.phase)&&guard++<300){
    if(g.phase==='upgrade'){ chooseUpgrade(g,['dmg','heal','move'][g.wave%3]); continue; }
    for(const h of g.heroes.filter(h=>h.hp>0)){
      const foes=g.enemies.filter(e=>e.hp>0).sort((a,b)=>dist(h,a)-dist(h,b));
      if(!foes.length)break;
      if(dist(h,foes[0])>h.range){
        const opts=reachable(g,h).sort((a,b)=>
          (Math.abs(a[0]-foes[0].x)+Math.abs(a[1]-foes[0].y)+(a[0]===g.tideCol?2:0))-
          (Math.abs(b[0]-foes[0].x)+Math.abs(b[1]-foes[0].y)+(b[0]===g.tideCol?2:0)));
        if(opts.length) moveHero(g,h.id,opts[0][0],opts[0][1]);
      }
      if(h.cd===0&&h.kind==='bell'&&g.enemies.filter(e=>e.hp>0&&dist(h,e)<=2).length>=2) heroSkill(g,h.id);
      else if(h.cd===0&&h.kind==='guard'&&g.enemies.some(e=>e.hp>0&&dist(h,e)<=2)) heroSkill(g,h.id);
      else if(h.cd===0&&h.kind==='lantern'){ const big=g.enemies.filter(e=>e.hp>0&&dist(h,e)<=3).sort((a,b)=>b.dmg-a.dmg)[0];
        if(big&&big.dmg>=4) heroSkill(g,h.id,big.id); }
      if(!h.acted){
        const inRange=g.enemies.filter(e=>e.hp>0&&dist(h,e)<=h.range).sort((a,b)=>a.hp-b.hp);
        if(inRange.length) heroAct(g,h.id,inRange[0].id);
        else if(h.kind==='lantern'){ const hurt=g.heroes.filter(a=>a!==h&&a.hp>0&&a.hp<a.maxHp&&dist(h,a)<=h.range);
          if(hurt.length) heroAct(g,h.id,hurt[0].id); }
      }
    }
    endTurn(g);
    for(const u of all(g)) assert.ok(u.x>=0&&u.x<W&&u.y>=0&&u.y<H,'in bounds');
    const cells=all(g).map(u=>u.x+','+u.y); assert.equal(new Set(cells).size,cells.length,'no stacking');
  }
  assert.ok(['won','lost'].includes(g.phase),'game terminates seed '+seed);
  return g.phase;
}
let wins=0; const N=200;
for(let i=0;i<N;i++) if(play(1000+i)==='won') wins++;
console.log(`greedy bot: ${wins}/${N} wins (${(100*wins/N).toFixed(1)}%)`);
assert.ok(wins/N>0.25&&wins/N<0.9,'balance band: challenging but winnable');

// dead-button / wiring check on the page
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
for(const id of ['end','restart','board','log','overlay','skill','unit']) assert.ok(html.includes(`id="${id}"`),'#'+id+' exists');
for(const fn of ['moveHero','heroAct','heroSkill','endTurn','chooseUpgrade']) assert.ok(html.includes(fn),fn+' wired');
console.log('ALL PASS');
