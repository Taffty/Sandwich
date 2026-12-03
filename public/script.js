/* Sandwich Clicker — v1.0
   Client-side game logic. Online leaderboards and Google sign-in live in leaderboard.js,
   which reads the game through window.getGameState().
*/
'use strict';

const SAVE_KEY = 'sandwichClickerSave_v3';
const LEGACY_KEYS = ['sandwichClickerSave_v2', 'sandwichClickerSave_v1'];
const THEME_KEY = 'sandwichClickerTheme';
const ASSET = 'assets/ingredients/';
const $ = (id) => document.getElementById(id);

const recipes = [
  { id:'classic-turkey', name:'Classic Turkey', fullName:'Classic Turkey Sandwich', cost:0, legacyUnlock:0, ability:'Deli Favorite', description:'Earn 5% additional sandwiches from all sources.', ingredients:['white_bread','mayo','turkey','american_cheese','tomato','lettuce','mustard','white_bread'] },
  { id:'classic-ham', name:'Classic Ham', fullName:'Classic Ham Sandwich', cost:2, legacyUnlock:5, ability:'Double Portions', description:'Every 50th manual click awards an additional 10× your normal click payout.', ingredients:['white_bread','mayo','ham','swiss','tomato','lettuce','mustard','white_bread'] },
  { id:'italian', name:'Italian', fullName:'Italian Sandwich', cost:3, legacyUnlock:10, ability:'Italian Rush', description:'Autoclicker production increases by 12%.', ingredients:['sub_roll','pesto','salami','pepperoni','provolone','tomato','onion','lettuce','banana_peppers','pesto','sub_roll'] },
  { id:'blt', name:'BLT', fullName:'BLT Sandwich', cost:4, legacyUnlock:15, ability:'Bacon Burst', description:'Critical clicks have a 10% chance to trigger an additional 3× click payout.', ingredients:['wheat_bread','mayo','bacon','tomato','lettuce','salt_pepper','wheat_bread'] },
  { id:'club', name:'Club', fullName:'Club Sandwich', cost:0, team:'classic', legacyUnlock:20, ability:'Triple Decker', description:'Every 3rd consecutive manual click earns 50% additional sandwiches.', ingredients:['wheat_bread','mayo','turkey','ham','cheddar','bacon','tomato','onion','lettuce','pickles','mustard','wheat_bread'] },
  { id:'roast-beef', name:'Roast Beef', fullName:'Roast Beef Sandwich', cost:5, legacyUnlock:25, ability:'Premium Cut', description:'Manual clicks receive a permanent 15% production bonus.', ingredients:['white_bread','mayo','roast_beef','cheddar','tomato','lettuce','white_mustard','white_bread'] },
  { id:'grilled-cheese', name:'Grilled Cheese', fullName:'Grilled Cheese Sandwich', cost:6, team:'classic', legacyUnlock:30, ability:'Golden Toast', description:'Every 100th manual click triggers a Golden Toast bonus worth 15× your normal click payout.', ingredients:['white_bread','cheddar','american_cheese','cheddar','white_bread'], toast:true },
  { id:'reuben', name:'Reuben', fullName:'Reuben Sandwich', cost:9, team:'classic', legacyUnlock:35, ability:'Deli Special', description:'All upgrade purchases receive an additional 5% discount.', ingredients:['rye_bread','corned_beef','swiss','sauerkraut','deli_mustard','rye_bread'] },
  { id:'tuna', name:'Tuna', fullName:'Tuna Sandwich', cost:6, legacyUnlock:40, ability:'Stocked Pantry', description:'Passive production increases by 10%, plus 30 seconds of bonus passive production per minute.', ingredients:['wheat_bread','tuna_salad','tomato','lettuce','wheat_bread'] },
  { id:'chicken', name:'Chicken', fullName:'Chicken Sandwich', cost:7, legacyUnlock:45, ability:'Crispy Critical', description:'Critical clicks have a 20% chance to award an additional 2× click payout.', ingredients:['sesame_bun','fried_chicken','tomato','lettuce','mayo','sesame_bun'] },
  { id:'pulled-pork', name:'Pulled Pork', fullName:'Pulled Pork Sandwich', cost:12, team:'classic', legacyUnlock:50, ability:'BBQ Rush', description:'Every 5 minutes, activate a 30-second boost that increases all production by 25%.', ingredients:['sesame_bun','pulled_pork','bbq','sesame_bun'] },
  { id:'pepperoni-pizza', name:'Pepperoni Pizza', fullName:'Pepperoni Pizza', cost:15, team:'classic', ability:'Done Right', description:'Every finished sandwich pays out 20% more. No gambling, just pepperoni.', ingredients:['pizza_crust','pizza_sauce','mozzarella','pizza_pepperoni'] },
  { id:'veggie', name:'Veggie', fullName:'Veggie Sandwich', cost:8, legacyUnlock:55, ability:'Garden Fresh', description:'All sandwich production increases by 15%, and critical click chance increases by 5 percentage points.', ingredients:['wheat_bread','avocado','salt_pepper','swiss','tomato','lettuce','onion','mayo','wheat_bread'] },
  { id:'pbj', name:'PB&J', fullName:'Peanut Butter & Jelly Sandwich', cost:9, legacyUnlock:60, ability:'Sweet Streak', description:'Every 25th manual click earns an extra 4× your normal click payout.', ingredients:['wheat_bread','peanut_butter','grape_jelly','wheat_bread'] },
  { id:'hotdog', name:'Hot Dog', fullName:'Hot Dog', cost:0, team:'weird', ability:'Ballpark Frank', description:'Every 2nd consecutive manual click earns 30% additional sandwiches.', ingredients:['hotdog_bun','sausage','mustard_drizzle'] },
  { id:'taco', name:'Taco', fullName:'Crunchy Taco', cost:6, team:'weird', ability:'Taco Tuesday', description:'Every 60th manual click triggers a bonus worth 10× your normal click payout.', ingredients:['taco_shell','ground_beef','shredded_lettuce','diced_tomato','shredded_cheese'] },
  { id:'burrito', name:'Burrito', fullName:'Loaded Burrito', cost:9, team:'weird', ability:'Big Wrap', description:'Autoclicker production increases by 15%.', ingredients:['flour_tortilla','rice','refried_beans','ground_beef','pico_de_gallo','shredded_cheese'] },
  { id:'quesadilla', name:'Quesadilla', fullName:'Chicken Quesadilla', cost:12, team:'weird', ability:'Cheese Pull', description:'Critical click chance increases by 5 percentage points.', ingredients:['flour_tortilla','shredded_cheese','grilled_chicken','shredded_cheese','flour_tortilla'] },
  { id:'hawaiian-pizza', name:'Pineapple Pizza', fullName:'Pineapple on Pizza 🍍', cost:15, team:'weird', ability:'Fight Me', description:'Every finished sandwich has a 20% chance to pay out double.', ingredients:['pizza_crust','pizza_sauce','mozzarella','pizza_ham','pineapple'] }
];
const TEAMS={
  classic:{name:'Team Righteous',short:'Righteous',icon:'🍕',img:'assets/teams/righteous.png',blurb:'Defenders of the true sandwich. Bread on both sides.'},
  weird:{name:'Team Chaos',short:'Chaos',icon:'🍍',img:'assets/teams/chaos.png',blurb:'Hot dogs, tacos and wraps count.'}
};

const upgradeDefs = [
  { id:'strength', name:'Sandwich Strength', desc:'+1 sandwich per manual click', base:25, icon:'sandwich_strength', effect:l=>`+${l} sandwiches per click` },
  { id:'auto', name:'Autoclicker', desc:'Clicks the sandwich for you, +1 click per second', base:50, icon:'autoclicker', effect:l=>`${l} click${l===1?'':'s'} per second` },
  { id:'luck', name:'Luck', desc:'+1% critical chance', base:30, icon:'luck', effect:l=>`${l}% critical chance` },
  { id:'critical', name:'Critical Mastery', desc:'+0.1× critical payout', base:100, icon:'critical_mastery', effect:l=>`${(2+l*.1).toFixed(1)}× critical payout` },
  { id:'staff', name:'Deli Staff', desc:'+10% bonus on every finished sandwich', base:150, icon:'deli_staff', effect:l=>`+${l*10}% per finished sandwich` },
  { id:'combo', name:'Combo Master', desc:'+1% every 10 consecutive clicks', base:200, icon:'combo_master', effect:l=>`Up to ${l}% combo bonus` },
  { id:'fresh', name:'Fresh Ingredients', desc:'+1% total production', base:250, icon:'fresh_ingredients', effect:l=>`+${l}% total production` },
  { id:'wholesale', name:'Wholesale Deals', desc:'-1% upgrade costs (max 15%)', base:500, cap:15, icon:'wholesale_deals', effect:l=>`${l}% upgrade discount` }
];
const SIDE_INGREDIENTS = new Set(['white_bread','wheat_bread','rye_bread','sub_roll','bun','sesame_bun','avocado','turkey','ham','salami','pepperoni','roast_beef','corned_beef','bacon','fried_chicken','pulled_pork','tuna_salad','cheddar','american_cheese','swiss','provolone','hotdog_bun','sausage','taco_shell','flour_tortilla','grilled_chicken']);
const ingredientLabel = (id) => id.replaceAll('_',' ').replace(/\b\w/g, c=>c.toUpperCase());

function freshGame(){
  return { sandwiches:0, rebirths:0, lifetimeSandwiches:0, lifetimeRebirths:0,
    upgrades:{strength:0,auto:0,luck:0,critical:0,staff:0,combo:0,fresh:0,wholesale:0},
    equipped:'classic-turkey', totalClicks:0, comboClicks:0, lastClickAt:0, lastSeen:Date.now(),
    bbqLastUsed:Date.now(), bbqEndsAt:0, pending:0,
    rebirthPoints:0, owned:['classic-turkey'], team:null, teamContrib:{classic:0,weird:0} };
}
function canEquipFor(g,id){const r=recipes.find(x=>x.id===id);return !!r&&g.owned.includes(id)&&(!r.team||r.team===g.team);}
function sanitizeGame(raw){
  const g=freshGame();
  if(!raw || typeof raw!=='object') return g;
  const finiteInt=(v,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isFinite(Number(v))?Math.min(max,Math.max(min,Math.floor(Number(v)))):min;
  g.sandwiches=finiteInt(raw.sandwiches);
  g.rebirths=finiteInt(raw.rebirths);
  g.lifetimeSandwiches=finiteInt(raw.lifetimeSandwiches ?? raw.totalSandwiches ?? raw.sandwiches);
  g.lifetimeRebirths=finiteInt(raw.lifetimeRebirths ?? raw.rebirths);
  // Migrate old upgrade IDs without carrying over runaway exponential levels.
  const old=raw.upgrades||{};
  g.upgrades.strength=finiteInt(old.strength ?? old.double,0,20);
  g.upgrades.auto=finiteInt(old.auto,0,20);
  g.upgrades.luck=finiteInt(old.luck,0,20);
  g.upgrades.critical=finiteInt(old.critical,0,20);
  g.upgrades.staff=finiteInt(old.staff,0,20);
  g.upgrades.combo=finiteInt(old.combo,0,20);
  g.upgrades.fresh=finiteInt(old.fresh,0,20);
  g.upgrades.wholesale=finiteInt(old.wholesale,0,15);
  g.equipped=recipes.some(s=>s.id===raw.equipped)?raw.equipped:'classic-turkey';
  g.totalClicks=finiteInt(raw.totalClicks);
  g.comboClicks=finiteInt(raw.comboClicks,0,100000);
  g.lastClickAt=finiteInt(raw.lastClickAt);
  g.lastSeen=finiteInt(raw.lastSeen,0,Date.now());
  g.bbqLastUsed=finiteInt(raw.bbqLastUsed,0,Date.now());
  g.bbqEndsAt=finiteInt(raw.bbqEndsAt);
  g.pending=finiteInt(raw.pending);
  // Sandwiches are now bought with rebirth points. Older saves keep everything their rebirths had unlocked.
  if(Array.isArray(raw.owned))g.owned=[...new Set(['classic-turkey',...raw.owned.filter(id=>recipes.some(r=>r.id===id))])];
  else g.owned=recipes.filter(r=>r.legacyUnlock!==undefined&&g.rebirths>=r.legacyUnlock).map(r=>r.id);
  g.rebirthPoints=finiteInt(raw.rebirthPoints);
  g.team=raw.team==='classic'||raw.team==='weird'?raw.team:null;
  g.teamContrib={classic:finiteInt(raw.teamContrib?.classic),weird:finiteInt(raw.teamContrib?.weird)};
  if(!canEquipFor(g,g.equipped))g.equipped='classic-turkey';
  return g;
}
function loadGame(){
  try{
    const keys=[SAVE_KEY,...LEGACY_KEYS];
    for(const key of keys){const raw=localStorage.getItem(key);if(raw){const parsed=JSON.parse(raw);return sanitizeGame(parsed);}}
  }catch(err){console.warn('Could not load local save:',err);}
  return freshGame();
}
let game=loadGame();
let toastTimer=null, assemblyStep=0;
let gainFrame=0;

function saveGame(){
  game.lastSeen=Date.now();
  try{localStorage.setItem(SAVE_KEY,JSON.stringify(game));}catch(err){console.error('Save failed:',err);showToast('Could not save. Check browser storage.');}
}
function currentRecipe(){return recipes.find(s=>s.id===game.equipped)||recipes[0];}
function isOwned(id){return game.owned.includes(id);}
// Each track (everyone / one team) is bought in order; the next one is the cheapest unowned in that track.
function track(team){return recipes.filter(r=>(r.team||null)===team).sort((a,b)=>a.cost-b.cost);}
function nextInTrack(team){return track(team).find(r=>!isOwned(r.id))||null;}
function canEquip(r){return isOwned(r.id)&&(!r.team||r.team===game.team);}
function isUnlocked(id){const r=recipes.find(x=>x.id===id);return !!r&&canEquip(r);}
function buySandwich(id){
  const r=recipes.find(x=>x.id===id);if(!r||isOwned(id))return;
  if(r.team&&r.team!==game.team){showToast(`Join ${TEAMS[r.team].name} to buy the ${r.name}.`);return;}
  if(nextInTrack(r.team||null)!==r){showToast('Buy the sandwiches before it first.');return;}
  if(game.rebirthPoints<r.cost){showToast(`You need ${r.cost} rebirth points (you have ${game.rebirthPoints}).`);return;}
  game.rebirthPoints-=r.cost;game.owned.push(id);saveGame();equipSandwich(id);showToast(`${r.fullName} bought and equipped!`);
}
function upgradeCap(def){return def.cap||20;}
function upgradeCost(def){const level=game.upgrades[def.id];const ownDiscount=game.upgrades.wholesale*.01;const sandwichDiscount=currentRecipe().id==='reuben'?.05:0;const discount=def.id==='wholesale'?sandwichDiscount:Math.min(.20,ownDiscount+sandwichDiscount);return Math.ceil(def.base*Math.pow(1.22,level)*(1-discount));}
// Rebirths give +2% each, up to +100% (50 rebirths). Uncapped, it snowballed into trillions.
const REBIRTH_BONUS_CAP=1;
function rebirthBonus(){return Math.min(REBIRTH_BONUS_CAP,game.rebirths*.02);}
function globalMultiplier(){let m=1+rebirthBonus()+(game.upgrades.fresh*.01);const id=currentRecipe().id;if(id==='classic-turkey')m*=1.05;if(id==='roast-beef')m*=1.15;if(id==='veggie')m*=1.15;if(id==='pulled-pork'&&Date.now()<game.bbqEndsAt)m*=1.25;return m;}
function passiveRate(){let rate=game.upgrades.auto*baseClick();const id=currentRecipe().id;if(id==='italian')rate*=1.12;if(id==='burrito')rate*=1.15;if(id==='tuna')rate*=1.65;return rate*globalMultiplier();}
// Deli Staff: every finished sandwich pays this much extra.
function staffBonus(){return 1+game.upgrades.staff*.10;}
function baseClick(){return 1+game.upgrades.strength;}
function effectiveCritChance(){let chance=game.upgrades.luck*.01;if(currentRecipe().id==='veggie'||currentRecipe().id==='quesadilla')chance+=.05;return Math.min(.5,chance);}
function criticalMultiplier(){return 2+game.upgrades.critical*.1;}
function rebirthRequirement(){return 50*(game.rebirths+1)**2;}
// One shared formatter: toLocaleString() builds a new one on every call and was a top cost while playing.
const NUM=new Intl.NumberFormat();
function format(n){if(!Number.isFinite(n))return '0';if(n<1000000)return NUM.format(Math.floor(n));const units=['K','M','B','T','Qa','Qi'];let u=-1;while(n>=1000&&u<units.length-1){n/=1000;u++;}return `${n.toFixed(n>=100?0:n>=10?1:2)}${units[u]}`;}
function formatRate(n){if(!Number.isFinite(n))return '0';return n<1000?Number(n).toFixed(n%1?1:0):format(n);}
function showToast(message){const node=$('toast');if(!node)return;node.textContent=message;node.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.classList.remove('show'),2400);}

const SAUCES=new Set(['mustard_drizzle','mayo','mustard','deli_mustard','white_mustard','pesto','bbq','peanut_butter','grape_jelly','salt_pepper']);
const isBread=(id)=>id.includes('bread')||id==='sub_roll'||id.endsWith('bun')||id==='flour_tortilla'||id==='taco_shell';
// Each layer is drawn large and overlapped so only a band of the ones below shows, like a real stack.
// Tall recipes (e.g. the Club) get a smaller step/box so the whole stack fits on the stage.
// Stage size and finished-stack geometry are measured once and reused; reading layout on every
// sandwich forced the browser to recalculate the page mid-frame. Both reset when the window resizes.
let areaSize=null;const stackGeom=new Map();
window.addEventListener('resize',()=>{areaSize=null;stackGeom.clear();});
function stackLayout(recipe){
  const area=document.querySelector('.assembly-area');
  if(!areaSize&&area)areaSize={w:area.clientWidth,h:area.clientHeight};
  const w=(areaSize&&areaSize.w)||500,h=(areaSize&&areaSize.h)||420,n=recipe.ingredients.length;
  // Each layer shows ~24% of its height above the one below it.
  let boxH=Math.min(h/(1+.24*(n-1)),(Math.min(w*.8,460))*.62);
  const boxW=boxH/.62,step=n>1?Math.min(boxH*.24,(h-boxH)/(n-1)):0;
  return {boxW:Math.round(boxW),boxH:Math.round(boxH),step:Math.round(step)};
}
function createIngredientImg(id,cls='ingredient-layer'){
  const img=document.createElement('img');img.className=cls;img.alt=ingredientLabel(id);img.src=`${ASSET}${id}.png`;img.draggable=false;img.decoding='async';img.loading='eager';
  if(SIDE_INGREDIENTS.has(id))img.classList.add('side-entry');else img.classList.add('fall');
  img.style.setProperty('--layer-scale',isBread(id)?1:SAUCES.has(id)?.62:.92);
  return img;
}
function buildSandwichPreview(container,recipe){
  // Collection/ability art is a separately illustrated complete sandwich,
  // never a miniature reconstruction from the ingredient sprites.
  container.innerHTML='';
  container.classList.add('sandwich-art');
  const img=document.createElement('img');
  img.className='finished-sandwich-art';
  img.src=`assets/sandwiches/${recipe.id}.png`;
  img.alt=recipe.fullName;
  img.draggable=false;
  container.appendChild(img);
}
let assemblyRun=0,sandwichDone=false,pendingCritical=false;
const finalArt={};
function preloadFinal(recipe){if(!finalArt[recipe.id]){const im=new Image();im.src=`assets/sandwiches/${recipe.id}.png`;finalArt[recipe.id]=im;}return finalArt[recipe.id];}
// One layer per step (a click or an autoclicker tick). Once every layer is on, the next step finishes
// the sandwich and pays out everything earned while building it; the step after that starts a new one.
function advanceSandwich(){
  const recipe=currentRecipe(),root=$('assembledSandwich'),n=recipe.ingredients.length;
  if(assemblyStep===0||sandwichDone){
    assemblyRun++;assemblyStep=0;sandwichDone=false;
    root.innerHTML='';root.classList.remove('toasted','gathering');root.style.animation='';
    const L=stackLayout(recipe);root.style.setProperty('--box-w',`${L.boxW}px`);root.style.setProperty('--box-h',`${L.boxH}px`);root.style.setProperty('--step',`${L.step}px`);
    preloadFinal(recipe);
  }
  if(assemblyStep>=n){
    sandwichDone=true;
    paySandwich();
    const run=assemblyRun;
    if(recipe.toast){
      root.style.animation='grill-flip-one .5s ease-in-out forwards';
      setTimeout(()=>{if(run!==assemblyRun)return;root.style.animation='';root.classList.add('toasted');showFinal(root,recipe);},520);
    }else showFinal(root,recipe);
    return;
  }
  const id=recipe.ingredients[assemblyStep];
  const img=createIngredientImg(id);img.classList.add('stack-bounce');img.style.animationDelay='0ms';
  img.style.setProperty('--settle-angle',`${(assemblyStep%2===0?-1:1)*(2+(assemblyStep%3))}deg`);
  root.appendChild(img);
  assemblyStep++;
  if(id==='salt_pepper')rainIngredients(['salt_pepper']);
}
function creditTeam(n){if(game.team){game.teamContrib[game.team]+=n;renderTeams();}}
// The team with fewer players gets a boost, so picking the smaller side pays off.
const UNDERDOG=.15;
function underdogTeam(){const t=window.teamTotals;if(!t||!t.members)return null;const a=t.members.classic,b=t.members.weird;return a===b?null:a<b?'classic':'weird';}
function underdogBonus(){return game.team&&underdogTeam()===game.team?1+UNDERDOG:1;}
function paySandwich(){
  const base=Math.floor(game.pending);
  game.pending-=base;
  let amount=Math.floor(base*staffBonus()*underdogBonus()+1e-9);
  if(currentRecipe().id==='hawaiian-pizza'&&amount>0&&Math.random()<.2){amount*=2;pendingCritical=true;}
  if(currentRecipe().id==='pepperoni-pizza')amount=Math.floor(amount*1.2+1e-9);
  if(amount>0){game.sandwiches+=amount;game.lifetimeSandwiches+=amount;creditTeam(amount);floatGain(amount,pendingCritical);}
  pendingCritical=false;
  updateClickDisplay();queueSave();
}
// Visible picture inside an <img> drawn with object-fit:contain + object-position:bottom.
function drawnRect(img){
  const r=img.getBoundingClientRect(),nw=img.naturalWidth||r.width,nh=img.naturalHeight||r.height;
  const k=Math.min(r.width/nw,r.height/nh),w=nw*k,h=nh*k;
  return {left:r.left+(r.width-w)/2,right:r.left+(r.width+w)/2,top:r.bottom-h,bottom:r.bottom};
}
// Very fast "gather": every layer slides to the middle of the stack while the finished art
// (sized to fit inside the stack, centred in it) fades in on top. ~200ms total.
function showFinal(root,recipe){
  const run=assemblyRun,layers=[...root.querySelectorAll('.ingredient-layer')];
  if(!layers.length)return;
  const art=preloadFinal(recipe);
  const go=()=>{
    if(run!==assemblyRun)return;
    const key=`${recipe.id}|${root.style.getPropertyValue('--box-w')}|${root.style.getPropertyValue('--step')}|${layers.length}`;
    let g=stackGeom.get(key);
    if(!g){const rb=root.getBoundingClientRect();g={rb,boxes:layers.map(drawnRect).map(b=>({left:b.left-rb.left,right:b.right-rb.left,top:b.top-rb.top,bottom:b.bottom-rb.top}))};if(layers.every(l=>l.naturalWidth))stackGeom.set(key,g);}
    const rootBox={left:0,top:0},boxes=g.boxes;
    const left=Math.min(...boxes.map(b=>b.left)),right=Math.max(...boxes.map(b=>b.right));
    const top=Math.min(...boxes.map(b=>b.top)),bottom=Math.max(...boxes.map(b=>b.bottom));
    const ratio=art.naturalHeight/art.naturalWidth||.8;
    const w=Math.min(right-left,(bottom-top)/ratio),h=w*ratio,cx=(left+right)/2,cy=(top+bottom)/2;
    layers.forEach((l,i)=>l.style.setProperty('--gather-y',`${cy-(boxes[i].top+boxes[i].bottom)/2}px`));
    const final=document.createElement('img');
    final.className='final-sandwich';final.src=art.src;final.alt=recipe.fullName;final.draggable=false;
    Object.assign(final.style,{width:`${w}px`,height:`${h}px`,left:`${cx-w/2-rootBox.left}px`,top:`${cy-h/2-rootBox.top}px`});
    root.appendChild(final);
    root.classList.add('gathering');
    setTimeout(()=>{if(run===assemblyRun){layers.forEach(l=>l.remove());root.classList.remove('gathering');}},220);
  };
  if(art.complete&&art.naturalWidth)go();else{art.onload=go;art.onerror=go;}
}
// Decode every image of a recipe up front so the first sandwich doesn't hitch while images load.
function preloadRecipe(recipe){
  recipe.ingredients.forEach(id=>{const im=new Image();im.src=`${ASSET}${id}.png`;im.decode?.().catch(()=>{});});
  preloadFinal(recipe).decode?.().catch(()=>{});
}
// The Autoclicker builds the sandwich on screen: one layer per second per level (shown at up to 5 a second).
function autoBuilders(){return game.upgrades.auto;}
// Saving to localStorage on every click is wasted work; batch it.
let saveTimer=null;
function queueSave(){if(saveTimer)return;saveTimer=setTimeout(()=>{saveTimer=null;saveGame();},1500);}
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveGame();else{updateClickDisplay();renderTeams();}});
window.addEventListener('pagehide',()=>saveGame());
function rainIngredients(ids){const stage=$('ingredientRain');ids.forEach((id,i)=>{const img=document.createElement('img');img.className='rain-ingredient';img.src=`${ASSET}${id}.png`;img.style.left=`${30+Math.random()*40}%`;img.style.animationDelay=`${i*60}ms`;stage.appendChild(img);setTimeout(()=>img.remove(),1300);});}
function floatGain(amount,critical){const node=$('floatingGain');node.textContent=`+${format(amount)}${critical?' CRITICAL!':''}${game.team?` ${TEAMS[game.team].icon}`:''}`;node.classList.remove('gain-pop');cancelAnimationFrame(gainFrame);gainFrame=requestAnimationFrame(()=>node.classList.add('gain-pop'));}

function earn(amount,source='passive'){
  if(!Number.isFinite(amount)||amount<=0)return;
  const value=Math.max(0,Math.floor(amount));if(!value)return;
  game.sandwiches+=value;game.lifetimeSandwiches+=value;updateDisplay();saveGame();
}
// At most 20 clicks count per second, so click macros or a held key can't flood the game.
const MAX_CLICKS_PER_SECOND=20;const recentClicks=[];
function clickSandwich(){
  const now=Date.now();
  while(recentClicks.length&&now-recentClicks[0]>=1000)recentClicks.shift();
  if(recentClicks.length>=MAX_CLICKS_PER_SECOND)return;
  recentClicks.push(now);
  if(now-game.lastClickAt>5000)game.comboClicks=0;
  game.comboClicks++;game.totalClicks++;game.lastClickAt=now;
  let amount=baseClick()*globalMultiplier();
  if(game.comboClicks%10===0&&game.upgrades.combo>0)amount*=1+Math.min(.20,game.upgrades.combo*.01);
  const id=currentRecipe().id;
  if(id==='club'&&game.comboClicks%3===0)amount*=1.5;
  if(id==='hotdog'&&game.comboClicks%2===0)amount*=1.3;
  let critical=Math.random()<effectiveCritChance();
  if(critical){amount*=criticalMultiplier();if(id==='blt'&&Math.random()<.10)amount+=baseClick()*globalMultiplier()*3;if(id==='chicken'&&Math.random()<.20)amount+=baseClick()*globalMultiplier()*2;}
  if(id==='classic-ham'&&game.totalClicks%50===0)amount+=baseClick()*globalMultiplier()*10;
  if(id==='grilled-cheese'&&game.totalClicks%100===0)amount+=baseClick()*globalMultiplier()*15;
  if(id==='pbj'&&game.totalClicks%25===0)amount+=baseClick()*globalMultiplier()*4;
  if(id==='taco'&&game.totalClicks%60===0)amount+=baseClick()*globalMultiplier()*10;
  amount=Math.max(1,Math.floor(amount));
  // Update only the live counters on manual clicks; rebuilding every upgrade and collection card
  // on every rapid click was causing avoidable DOM work and animation stutter.
  game.pending+=amount;if(critical)pendingCritical=true;
  advanceSandwich();
  if(id==='pulled-pork'&&now-game.bbqLastUsed>=300000){game.bbqLastUsed=now;game.bbqEndsAt=now+30000;showToast('BBQ Rush activated! +25% production for 30 seconds.');}
  updateClickDisplay();queueSave();
}
function buyUpgrade(id){
  const def=upgradeDefs.find(x=>x.id===id);if(!def)return;
  const level=game.upgrades[id],cap=upgradeCap(def);if(level>=cap){showToast(`${def.name} is already maxed!`);return;}
  const cost=upgradeCost(def);if(game.sandwiches<cost){showToast('Not enough sandwiches for that upgrade.');return;}
  game.sandwiches-=cost;game.upgrades[id]++;saveGame();updateDisplay();showToast(`${def.name} upgraded to Level ${game.upgrades[id]}!`);
}
function doRebirth(){const goal=rebirthRequirement();if(game.sandwiches<goal)return;game.sandwiches=0;game.pending=0;assemblyStep=0;sandwichDone=false;assemblyRun++;$('assembledSandwich').innerHTML='';game.rebirths++;game.lifetimeRebirths=game.rebirths;game.rebirthPoints++;game.upgrades={strength:0,auto:0,luck:0,critical:0,staff:0,combo:0,fresh:0,wholesale:0};game.comboClicks=0;game.bbqLastUsed=Date.now();game.bbqEndsAt=0;saveGame();updateDisplay();showToast(`Rebirth ${game.rebirths} complete! +1 rebirth point${game.rebirths<=50?` and +2% production (now +${Math.round(rebirthBonus()*100)}%)`:''}.`);}

function renderUpgrades(){
  const root=$('upgradeList');root.innerHTML='';
  upgradeDefs.forEach(def=>{
    const level=game.upgrades[def.id],cap=upgradeCap(def),cost=upgradeCost(def),maxed=level>=cap;
    const card=document.createElement('article');card.className='upgrade-card';
    const icon=document.createElement('div');icon.className='upgrade-icon';const image=document.createElement('img');image.src=`assets/upgrades/${def.icon}.svg`;image.alt='';icon.appendChild(image);
    const info=document.createElement('div');info.className='upgrade-info';
    const name=document.createElement('strong');name.textContent=def.name;
    const effect=document.createElement('small');effect.textContent=def.effect(level);
    const levelText=document.createElement('small');levelText.className='upgrade-level';levelText.textContent=`Level ${level}/${cap} · ${maxed?'MAX LEVEL':`Cost: ${format(cost)}`}`;
    info.append(name,effect,levelText);
    const button=document.createElement('button');button.className='buy-button';button.textContent=maxed?'MAX':'BUY';button.disabled=maxed||game.sandwiches<cost;button.addEventListener('click',()=>buyUpgrade(def.id));
    card.append(icon,info,button);root.appendChild(card);
  });
}
function renderCollection(){
  const root=$('sandwichCollection');root.innerHTML='';
  const nextIds=new Set([nextInTrack(null),nextInTrack('classic'),nextInTrack('weird')].filter(Boolean).map(r=>r.id));
  const groups=[[null,'Everyone'],['classic',`${TEAMS.classic.icon} ${TEAMS.classic.name} only`],['weird',`${TEAMS.weird.icon} ${TEAMS.weird.name} only`]];
  groups.forEach(([team,label])=>{
    const h=document.createElement('div');h.className='collection-group';h.textContent=label;
    if(team&&game.team!==team){const why=document.createElement('small');why.textContent=game.team?' · not your team':' · join this team to use';h.appendChild(why);}
    root.appendChild(h);
    track(team).forEach(recipe=>{
      const owned=isOwned(recipe.id),usable=canEquip(recipe),equipped=game.equipped===recipe.id,isNext=nextIds.has(recipe.id);
      const teamOk=!recipe.team||recipe.team===game.team,affordable=game.rebirthPoints>=recipe.cost;
      const button=document.createElement('button');button.type='button';
      button.className=`sandwich-card${equipped?' equipped':''}${!owned?' locked':''}${isNext&&teamOk?' buy-next':''}${owned&&!usable?' off-team':''}`;
      const thumb=document.createElement('span');thumb.className='sandwich-thumb';buildSandwichPreview(thumb,recipe);
      const name=document.createElement('strong');name.textContent=recipe.name;
      const meta=document.createElement('small');
      if(equipped)meta.textContent='Currently equipped';
      else if(usable)meta.textContent='Click to equip';
      else if(owned)meta.textContent=`Owned · ${TEAMS[recipe.team].short} team only`;
      else if(!teamOk)meta.textContent=recipe.cost?`${recipe.cost} pts · ${TEAMS[recipe.team].short} team`:`Free when you join ${TEAMS[recipe.team].short}`;
      else if(isNext)meta.textContent=!recipe.cost?'Free · click to claim':affordable?`Buy · ${recipe.cost} pts`:`${recipe.cost} pts (have ${game.rebirthPoints})`;
      else meta.textContent=`${recipe.cost} pts · buy earlier ones first`;
      if(equipped){const tag=document.createElement('span');tag.className='equipped-tag';tag.textContent='EQUIPPED';button.appendChild(tag);}
      else if(isNext&&teamOk&&!owned){const tag=document.createElement('span');tag.className='next-tag';tag.textContent='NEXT';button.appendChild(tag);}
      button.disabled=!(usable||(isNext&&teamOk&&affordable&&!owned));
      button.append(thumb,name,meta);
      button.addEventListener('click',()=>owned?equipSandwich(recipe.id):buySandwich(recipe.id));
      root.appendChild(button);
    });
  });
  $('collectionCount').textContent=`${game.owned.length} / ${recipes.length} owned · ${game.rebirthPoints} rebirth point${game.rebirthPoints===1?'':'s'}`;
  renderNextUp();
}
// "Next sandwich" preview under the rebirth bar.
function renderNextUp(){
  const root=$('nextUp');if(!root)return;root.innerHTML='';
  const items=[nextInTrack(null),game.team?nextInTrack(game.team):null].filter(Boolean);
  if(!items.length){root.textContent='You own every sandwich available to you!';return;}
  const label=document.createElement('span');label.className='next-up-label';label.textContent='Next sandwich';root.appendChild(label);
  items.forEach(r=>{
    const chip=document.createElement('button');chip.type='button';chip.className='next-up-item';
    const img=document.createElement('img');img.src=`assets/sandwiches/${r.id}.png`;img.alt='';
    const text=document.createElement('span');
    const need=Math.max(0,r.cost-game.rebirthPoints);
    text.innerHTML='';const b=document.createElement('strong');b.textContent=r.name;const sm=document.createElement('small');
    sm.textContent=!r.cost?'Free · click to claim':need?`${r.cost} pts · ${need} more rebirth${need===1?'':'s'}`:`${r.cost} pts · ready to buy!`;
    text.append(b,sm);chip.append(img,text);
    chip.classList.toggle('ready',!need);
    chip.addEventListener('click',()=>need?showShop():buySandwich(r.id));root.appendChild(chip);
  });
}
// ---- Teams (local side; totals and publishing live in leaderboard.js) ----
// Switching asks in a window on the page (not a browser pop-up).
function askSwitchTeam(team){
  const d=$('teamDialog'),from=TEAMS[game.team],to=TEAMS[team];
  $('teamDialogArt').src=to.img;$('teamDialogArt').alt=to.name;
  $('teamDialogTitle').textContent=`Switch to ${to.name}?`;
  $('teamDialogText').textContent=`The ${format(game.teamContrib[game.team])} sandwiches you made stay with ${from.name}. Only new sandwiches will count for ${to.name}.`;
  $('teamDialogGo').textContent=`Switch to ${to.short}`;
  d.dataset.team=team;d.returnValue='';d.classList.toggle('to-chaos',team==='weird');
  if(typeof d.showModal==='function')d.showModal();
}
$('teamDialog').addEventListener('close',e=>{const d=e.target;if(d.returnValue==='switch')joinTeam(d.dataset.team,true);});
function joinTeam(team,confirmed){
  if(!TEAMS[team]||game.team===team)return;
  if(game.team&&!confirmed){askSwitchTeam(team);return;}
  game.team=team;
  // Joining a team gives its first team sandwich for free.
  const gift=track(team).find(x=>x.cost===0&&!isOwned(x.id));
  if(gift)game.owned.push(gift.id);
  const r=currentRecipe();
  if(gift)game.equipped=gift.id;
  else if(r.team&&r.team!==team)game.equipped='classic-turkey';
  if(game.equipped!==r.id){preloadRecipe(currentRecipe());assemblyStep=0;sandwichDone=false;assemblyRun++;$('assembledSandwich').innerHTML='';}
  saveGame();updateDisplay();renderTeams();
  window.dispatchEvent(new Event('teamchange'));
  showToast(gift?`Welcome to ${TEAMS[team].name}! Your free ${gift.name} is equipped. ${TEAMS[team].icon}`:`Welcome to ${TEAMS[team].name}! ${TEAMS[team].icon}`);
}
// Live team totals between server fetches (every 30s). Nothing extra is read from or written to the database:
// - your own finished sandwiches are added to your team straight away
// - each team keeps climbing at the pace it had between the last two fetches
// - the shown number never goes backwards (unless an estimate ran far ahead of the real total)
const live={server:null,at:0,rate:{classic:0,weird:0},own:{classic:0,weird:0},shown:{classic:0,weird:0},ready:false};
let lastLeader=null;
function syncLive(t){
  if(!t||t===live.server)return;
  const now=performance.now();
  if(live.server){
    const dt=(now-live.at)/1000;
    if(dt>=5)['classic','weird'].forEach(team=>{
      const mine=Math.max(0,game.teamContrib[team]-live.own[team]);
      const pace=Math.max(0,(t[team]-live.server[team]-mine)/dt);
      live.rate[team]=live.ready?live.rate[team]*.4+pace*.6:pace;
    });
    if(dt>=5)live.ready=true;
  }
  live.server=t;live.at=now;live.own={...game.teamContrib};
}
function liveTotals(){
  const t=live.server;if(!t)return null;
  const el=Math.min(45,(performance.now()-live.at)/1000),out={};
  ['classic','weird'].forEach(team=>{
    const target=t[team]+live.rate[team]*el+Math.max(0,game.teamContrib[team]-live.own[team]);
    let v=Math.max(live.shown[team],target);
    if(v>target*1.1+1000)v=target; // estimate ran far ahead: snap back to the real number
    live.shown[team]=v;out[team]=Math.floor(v);
  });
  return out;
}
function setTotal(el,v){const txt=format(v);if(el.textContent===txt)return;const grew=el.dataset.v!==undefined&&v>Number(el.dataset.v);el.textContent=txt;el.dataset.v=v;if(grew&&!el.classList.contains('bump')){el.classList.add('bump');setTimeout(()=>el.classList.remove('bump'),500);}}
// Only touch the page when text actually changes (this runs twice a second).
function setText(el,txt){if(el&&el.textContent!==txt)el.textContent=txt;}
function renderTeams(){
  const server=window.teamTotals||null,banner=$('battleBanner');
  syncLive(server);
  const lt=server?liveTotals():null,t=server&&lt?{...server,...lt}:null;
  ['classic','weird'].forEach(team=>{
    const card=$(`team-${team}`);if(!card)return;
    card.classList.toggle('mine',game.team===team);
    const total=$(`total-${team}`);
    if(t)setTotal(total,t[team]);else{setText(total,'–');delete total.dataset.v;}
    setText(card.querySelector('.team-members'),t?`${t.members[team]} player${t.members[team]===1?'':'s'}`:'');
    setText(card.querySelector('.team-mine'),game.teamContrib[team]?`You made ${format(game.teamContrib[team])}`:'');
    const btn=card.querySelector('button');
    setText(btn,game.team===team?'✔ Yours':game.team?'Switch':'Join');
    if(btn.disabled!==(game.team===team))btn.disabled=game.team===team;
  });
  const dog=underdogTeam();
  const pc=t?t.members:null;
  ['classic','weird'].forEach(team=>{const tag=$(`team-${team}`)?.querySelector('.underdog-tag');if(!tag)return;tag.hidden=dog!==team;
    if(dog===team&&pc){const other=team==='classic'?'weird':'classic';setText(tag,`🔥 FEWER PLAYERS = +${UNDERDOG*100}%`);tag.title=`${TEAMS[team].name} has ${pc[team]} players vs ${pc[other]}, so its players earn +${UNDERDOG*100}% sandwiches until the teams even out.`;}});
  const odds=dog&&pc?`${pc[dog]} vs ${pc[dog==='classic'?'weird':'classic']}`:'';
  // Small team-themed touches across the page
  document.body.classList.toggle('team-classic',game.team==='classic');
  document.body.classList.toggle('team-weird',game.team==='weird');
  setText($('brandMark'),game.team?TEAMS[game.team].icon:'🥪');
  setText($('brandTag'),game.team?`${TEAMS[game.team].name.toUpperCase()} DELI`:'THE DELI');
  if(banner){banner.classList.toggle('no-team',!game.team);banner.dataset.team=game.team||'';}
  const a=t?t.classic:0,b=t?t.weird:0,share=a+b?a/(a+b)*100:50;
  const tot=$('battleTotal');if(tot){if(t)setText(tot,format(a+b));else setText(tot,'–');}
  const lead=$('teamLead');
  if(lead){
    if(!t)setText(lead,window.teamStatus||'Loading team scores…');
    else if(a===b)setText(lead,'⚖️ DEAD EVEN — every sandwich counts!');
    else{
      const w=a>b?'classic':'weird',gap=Math.abs(a-b);
      setText(lead,`${TEAMS[w].icon} ${TEAMS[w].name.toUpperCase()} LEADS BY ${format(gap)}`);
      if(lastLeader&&lastLeader!==w){
        showToast(`⚡ LEAD CHANGE! ${TEAMS[w].name} just took the lead!`);
        if(banner){banner.classList.remove('lead-flip');void banner.offsetWidth;banner.classList.add('lead-flip');}
      }
      lastLeader=w;
    }
  }
  const cta=$('battleCta');
  if(cta){
    if(!game.team)setText(cta,dog?`👉 PICK A SIDE! ${TEAMS[dog].name} has fewer players (${odds}): join for +${UNDERDOG*100}%!`:'👉 PICK A SIDE! Joining is free — and gets you a free Club or Hot Dog.');
    else if(dog===game.team)setText(cta,`🔥 Your team has fewer players (${odds}), so you earn +${UNDERDOG*100}%!`);
    else{
      const mine=t?t[game.team]:0,other=t?t[game.team==='classic'?'weird':'classic']:0;
      setText(cta,!t?`Every sandwich you finish counts for ${TEAMS[game.team].name}!`
        :mine>=other?`Keep the lead — every sandwich you finish counts for ${TEAMS[game.team].name}!`
        :`${TEAMS[game.team].name} is ${format(other-mine)} behind — get clicking!`);
    }
  }
}
window.renderTeams=renderTeams;
// Tick the battle strip twice a second so totals climb smoothly.
setInterval(()=>{if(!document.hidden&&window.teamTotals)renderTeams();},500);
function equipSandwich(id){if(!isUnlocked(id))return;game.equipped=id;preloadRecipe(currentRecipe());assemblyStep=0;sandwichDone=false;assemblyRun++;$('assembledSandwich').innerHTML='';saveGame();updateDisplay();showToast(`${currentRecipe().fullName} equipped!`);}
function renderAbility(){
  const recipe=currentRecipe();$('currentSandwichName').textContent=recipe.fullName;$('currentSandwichAbility').textContent=`${recipe.ability} · ${recipe.description}`;
  const root=$('abilityCard');root.innerHTML='';const art=document.createElement('div');art.className='ability-art';buildSandwichPreview(art,recipe);
  const copy=document.createElement('div');copy.className='ability-copy';const title=document.createElement('strong');title.textContent=recipe.fullName;const ability=document.createElement('em');ability.textContent=recipe.ability;const desc=document.createElement('p');desc.textContent=recipe.description;copy.append(title,ability,desc);root.append(art,copy);
}
function updateClickDisplay(){
  const goal=rebirthRequirement(),progress=Math.min(100,(game.sandwiches/goal)*100),remaining=Math.max(0,goal-game.sandwiches);
  setText($('sandwichCount'),format(game.sandwiches));setText($('lifetimeSandwiches'),format(game.lifetimeSandwiches));
  {const pf=$('progressFill'),w=`${progress.toFixed(1)}%`;if(pf.style.width!==w)pf.style.width=w;}setText($('progressText'),`${format(Math.min(game.sandwiches,goal))} / ${format(goal)}`);
  {const rb=$('rebirthButton');if(rb.disabled!==(remaining>0))rb.disabled=remaining>0;}setText($('rebirthHint'),remaining===0?'Ready! Start fresh and unlock your next deli recipe.':`${format(remaining)} sandwiches to go`);
  setText($('progressCaption'),remaining===0?'Goal reached — your next rebirth is ready!':`${format(remaining)} more sandwiches until your next rebirth.`);
  setText($('profileSandwiches'),format(game.lifetimeSandwiches));setText($('perClick'),format(Math.floor(baseClick()*globalMultiplier())));
  setText($('pendingCount'),`+${format(Math.floor(Math.floor(game.pending)*staffBonus()*underdogBonus()+1e-9))}`);
  refreshUpgradeButtons();
}
function refreshUpgradeButtons(){
  const buttons=$('upgradeList').querySelectorAll('.buy-button');
  upgradeDefs.forEach((def,i)=>{const b=buttons[i];if(b){const off=game.upgrades[def.id]>=upgradeCap(def)||game.sandwiches<upgradeCost(def);if(b.disabled!==off)b.disabled=off;}});
}
function updateDisplay(){
  const goal=rebirthRequirement(),progress=Math.min(100,(game.sandwiches/goal)*100),remaining=Math.max(0,goal-game.sandwiches);
  $('sandwichCount').textContent=format(game.sandwiches);$('rebirthCount').textContent=format(game.rebirths);
  $('lifetimeSandwiches').textContent=format(game.lifetimeSandwiches);$('lifetimeRebirths').textContent=format(game.lifetimeRebirths);
  $('productionRate').textContent=`${formatRate(passiveRate()*staffBonus())} / sec`;$('perClick').textContent=format(Math.floor(baseClick()*globalMultiplier()));
  $('progressFill').style.width=`${progress}%`;$('progressText').textContent=`${format(Math.min(game.sandwiches,goal))} / ${format(goal)}`;
  $('rebirthButton').disabled=remaining>0;$('rebirthHint').textContent=remaining===0?'Ready! Start fresh and unlock your next deli recipe.':`${format(remaining)} sandwiches to go`;
  $('progressCaption').textContent=remaining===0?'Goal reached — your next rebirth is ready!':`${format(remaining)} more sandwiches until your next rebirth.`;
  $('profileSandwiches').textContent=format(game.lifetimeSandwiches);$('profileRebirths').textContent=format(game.lifetimeRebirths);
  $('pendingCount').textContent=`+${format(Math.floor(Math.floor(game.pending)*staffBonus()*underdogBonus()+1e-9))}`;
  renderUpgrades();renderCollection();renderAbility();
}

function applyTheme(dark){document.body.classList.toggle('dark-mode',dark);$('darkModeToggle').checked=dark;$('themeButton').textContent=dark?'☀️':'🌙';$('themeButton').title=dark?'Light mode':'Dark mode';try{localStorage.setItem(THEME_KEY,dark?'dark':'light');}catch(e){}}
function openDialog(id){const d=$(id);if(d&&typeof d.showModal==='function')d.showModal();}

// UI events
$('sandwichButton').addEventListener('click',clickSandwich);
$('rebirthButton').addEventListener('click',doRebirth);
function showShop(){const p=document.querySelector('.shop-panel');if(!p)return;p.scrollIntoView({behavior:'smooth',block:'nearest'});p.classList.remove('flash');void p.offsetWidth;p.classList.add('flash');}
document.querySelectorAll('.battle-side button').forEach(b=>b.addEventListener('click',()=>joinTeam(b.dataset.team)));
$('settingsButton').addEventListener('click',()=>openDialog('settingsDialog'));
$('profileButton').addEventListener('click',()=>openDialog('profileDialog'));
$('darkModeToggle').addEventListener('change',e=>applyTheme(e.target.checked));
$('themeButton').addEventListener('click',()=>applyTheme(!document.body.classList.contains('dark-mode')));
$('resetAllButton').addEventListener('click',()=>{if(!confirm('Reset EVERYTHING? This clears sandwiches, lifetime stats, rebirths, unlocks, and upgrades in this browser. This cannot be undone.'))return;game=freshGame();saveGame();updateDisplay();$('settingsDialog').close();showToast('Your deli has been reset.');});

// Apply theme.
try{applyTheme(localStorage.getItem(THEME_KEY)==='dark');}catch(e){applyTheme(false);}
window.getGameState=()=>game;
updateDisplay();saveGame();
preloadRecipe(currentRecipe());renderTeams();
// Start the autoclicker building loop once everything is set up.
setTimeout(function autoBuild(){
  const b=autoBuilders();
  if(b>0&&!document.hidden)advanceSandwich();
  setTimeout(autoBuild,b>0?Math.max(200,1000/b):1000);
},1000);

// Passive production loop. Fractional production is accumulated instead of discarded.
// Nothing is earned while the page is closed. With the tab open in the background, the autoclicker
// earns 40% and pays straight in (sandwiches aren't built while hidden). Browsers only run this about
// once a minute in background tabs, so gaps up to 70s count; longer gaps (computer asleep) don't.
const BACKGROUND_RATE=.4;
let passiveRemainder=0,lastTick=Date.now();
setInterval(()=>{
  const now=Date.now(),gap=(now-lastTick)/1000;lastTick=now;
  if(document.hidden){
    const raw=passiveRate()*Math.min(70,gap)*BACKGROUND_RATE*staffBonus()*underdogBonus()+passiveRemainder;
    const whole=Math.floor(raw);passiveRemainder=raw-whole;
    if(whole>0){game.sandwiches+=whole;game.lifetimeSandwiches+=whole;creditTeam(whole);}
  }else{
    const raw=passiveRate()*Math.min(2,gap)+passiveRemainder;const whole=Math.floor(raw);passiveRemainder=raw-whole;
    if(whole>0){game.pending+=whole;updateClickDisplay();}
  }
  if(currentRecipe().id==='pulled-pork'&&now-game.bbqLastUsed>=300000){game.bbqLastUsed=now;game.bbqEndsAt=now+30000;showToast('BBQ Rush activated! +25% production for 30 seconds.');saveGame();}
  if(now-game.lastSeen>15000)saveGame();
},1000);
