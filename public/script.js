/* Sandwich Clicker — v1.0
   Client-side game logic. Online leaderboards and Google sign-in live in leaderboard.js,
   which reads the game through window.getGameState().
*/
'use strict';

const SAVE_KEY = 'sandwichClickerSave_v3';
const LEGACY_KEYS = ['sandwichClickerSave_v2', 'sandwichClickerSave_v1'];
const THEME_KEY = 'sandwichClickerTheme';
const OFFLINE_CAP_SECONDS = 8 * 60 * 60;
const ASSET = 'assets/ingredients/';
const $ = (id) => document.getElementById(id);

const recipes = [
  { id:'classic-turkey', name:'Classic Turkey', fullName:'Classic Turkey Sandwich', unlock:0, ability:'Deli Favorite', description:'Earn 5% additional sandwiches from all sources.', ingredients:['white_bread','mayo','turkey','american_cheese','tomato','lettuce','mustard','white_bread'] },
  { id:'classic-ham', name:'Classic Ham', fullName:'Classic Ham Sandwich', unlock:5, ability:'Double Portions', description:'Every 50th manual click awards an additional 10× your normal click payout.', ingredients:['white_bread','mayo','ham','swiss','tomato','lettuce','mustard','white_bread'] },
  { id:'italian', name:'Italian', fullName:'Italian Sandwich', unlock:10, ability:'Italian Rush', description:'Autoclicker and Deli Staff production increase by 12%.', ingredients:['sub_roll','pesto','salami','pepperoni','provolone','tomato','onion','lettuce','banana_peppers','pesto','sub_roll'] },
  { id:'blt', name:'BLT', fullName:'BLT Sandwich', unlock:15, ability:'Bacon Burst', description:'Critical clicks have a 10% chance to trigger an additional 3× click payout.', ingredients:['wheat_bread','mayo','bacon','tomato','lettuce','salt_pepper','wheat_bread'] },
  { id:'club', name:'Club', fullName:'Club Sandwich', unlock:20, ability:'Triple Decker', description:'Every 3rd consecutive manual click earns 50% additional sandwiches.', ingredients:['wheat_bread','mayo','turkey','ham','cheddar','bacon','tomato','onion','lettuce','pickles','mustard','wheat_bread'] },
  { id:'roast-beef', name:'Roast Beef', fullName:'Roast Beef Sandwich', unlock:25, ability:'Premium Cut', description:'Manual clicks receive a permanent 15% production bonus.', ingredients:['white_bread','mayo','roast_beef','cheddar','tomato','lettuce','white_mustard','white_bread'] },
  { id:'grilled-cheese', name:'Grilled Cheese', fullName:'Grilled Cheese Sandwich', unlock:30, ability:'Golden Toast', description:'Every 100th manual click triggers a Golden Toast bonus worth 15× your normal click payout.', ingredients:['white_bread','cheddar','american_cheese','cheddar','white_bread'], toast:true },
  { id:'reuben', name:'Reuben', fullName:'Reuben Sandwich', unlock:35, ability:'Deli Special', description:'All upgrade purchases receive an additional 5% discount.', ingredients:['rye_bread','corned_beef','swiss','sauerkraut','deli_mustard','rye_bread'] },
  { id:'tuna', name:'Tuna', fullName:'Tuna Sandwich', unlock:40, ability:'Stocked Pantry', description:'Passive production increases by 10%, plus 30 seconds of bonus passive production per minute.', ingredients:['wheat_bread','tuna_salad','tomato','lettuce','wheat_bread'] },
  { id:'chicken', name:'Chicken', fullName:'Chicken Sandwich', unlock:45, ability:'Crispy Critical', description:'Critical clicks have a 20% chance to award an additional 2× click payout.', ingredients:['bun','fried_chicken','tomato','lettuce','mayo','bun'] },
  { id:'pulled-pork', name:'Pulled Pork', fullName:'Pulled Pork Sandwich', unlock:50, ability:'BBQ Rush', description:'Every 5 minutes, activate a 30-second boost that increases all production by 25%.', ingredients:['bun','pulled_pork','bbq','bun'] },
  { id:'veggie', name:'Veggie', fullName:'Veggie Sandwich', unlock:55, ability:'Garden Fresh', description:'All sandwich production increases by 15%, and critical click chance increases by 5 percentage points.', ingredients:['wheat_bread','avocado','salt_pepper','swiss','tomato','lettuce','onion','mayo','wheat_bread'] },
  { id:'pbj', name:'PB&J', fullName:'Peanut Butter & Jelly Sandwich', unlock:60, ability:'Sweet Streak', description:'Every 25th manual click earns an extra 4× your normal click payout.', ingredients:['white_bread','peanut_butter','grape_jelly','white_bread'] }
];

const upgradeDefs = [
  { id:'strength', name:'Sandwich Strength', desc:'+1 sandwich per manual click', base:25, icon:'sandwich_strength', effect:l=>`+${l} sandwiches per click` },
  { id:'auto', name:'Autoclicker', desc:'+1 sandwich per second', base:50, icon:'autoclicker', effect:l=>`${l} sandwiches per second` },
  { id:'luck', name:'Luck', desc:'+1% critical chance', base:30, icon:'luck', effect:l=>`${l}% critical chance` },
  { id:'critical', name:'Critical Mastery', desc:'+0.1× critical payout', base:100, icon:'critical_mastery', effect:l=>`${(2+l*.1).toFixed(1)}× critical payout` },
  { id:'staff', name:'Deli Staff', desc:'+0.5 sandwiches per second', base:150, icon:'deli_staff', effect:l=>`${(l*.5).toFixed(1)} sandwiches per second` },
  { id:'combo', name:'Combo Master', desc:'+1% every 10 consecutive clicks', base:200, icon:'combo_master', effect:l=>`Up to ${l}% combo bonus` },
  { id:'fresh', name:'Fresh Ingredients', desc:'+1% total production', base:250, icon:'fresh_ingredients', effect:l=>`+${l}% total production` },
  { id:'wholesale', name:'Wholesale Deals', desc:'-1% upgrade costs (max 15%)', base:500, cap:15, icon:'wholesale_deals', effect:l=>`${l}% upgrade discount` }
];
const SIDE_INGREDIENTS = new Set(['white_bread','wheat_bread','rye_bread','sub_roll','bun','avocado','turkey','ham','salami','pepperoni','roast_beef','corned_beef','bacon','fried_chicken','pulled_pork','tuna_salad','cheddar','american_cheese','swiss','provolone']);
const ingredientLabel = (id) => id.replaceAll('_',' ').replace(/\b\w/g, c=>c.toUpperCase());

function freshGame(){
  return { sandwiches:0, rebirths:0, lifetimeSandwiches:0, lifetimeRebirths:0,
    upgrades:{strength:0,auto:0,luck:0,critical:0,staff:0,combo:0,fresh:0,wholesale:0},
    equipped:'classic-turkey', totalClicks:0, comboClicks:0, lastClickAt:0, lastSeen:Date.now(),
    sound:true, bbqLastUsed:Date.now(), bbqEndsAt:0 };
}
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
  g.sound=raw.sound!==false;
  g.bbqLastUsed=finiteInt(raw.bbqLastUsed,0,Date.now());
  g.bbqEndsAt=finiteInt(raw.bbqEndsAt);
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
let clickAudioContext=null, lastSoundAt=0, gainFrame=0;

function saveGame(){
  game.lastSeen=Date.now();
  try{localStorage.setItem(SAVE_KEY,JSON.stringify(game));}catch(err){console.error('Save failed:',err);showToast('Could not save. Check browser storage.');}
}
function currentRecipe(){return recipes.find(s=>s.id===game.equipped)||recipes[0];}
function unlockedSandwiches(){return recipes.filter(s=>game.rebirths>=s.unlock);}
function isUnlocked(id){const s=recipes.find(x=>x.id===id);return !!s&&game.rebirths>=s.unlock;}
function upgradeCap(def){return def.cap||20;}
function upgradeCost(def){const level=game.upgrades[def.id];const ownDiscount=game.upgrades.wholesale*.01;const sandwichDiscount=currentRecipe().id==='reuben'?.05:0;const discount=def.id==='wholesale'?sandwichDiscount:Math.min(.20,ownDiscount+sandwichDiscount);return Math.ceil(def.base*Math.pow(1.22,level)*(1-discount));}
function globalMultiplier(){let m=1+(game.rebirths*.02)+(game.upgrades.fresh*.01);const id=currentRecipe().id;if(id==='classic-turkey')m*=1.05;if(id==='roast-beef')m*=1.15;if(id==='veggie')m*=1.15;if(id==='pulled-pork'&&Date.now()<game.bbqEndsAt)m*=1.25;return m;}
function passiveRate(){let rate=game.upgrades.auto+(game.upgrades.staff*.5);const id=currentRecipe().id;if(id==='italian')rate*=1.12;if(id==='tuna')rate*=1.65;return rate*globalMultiplier();}
function baseClick(){return 1+game.upgrades.strength;}
function effectiveCritChance(){let chance=game.upgrades.luck*.01;if(currentRecipe().id==='veggie')chance+=.05;return Math.min(.5,chance);}
function criticalMultiplier(){return 2+game.upgrades.critical*.1;}
function rebirthRequirement(){return 50*(game.rebirths+1);}
function format(n){if(!Number.isFinite(n))return '0';if(n<1000000)return Math.floor(n).toLocaleString();const units=['K','M','B','T','Qa','Qi'];let u=-1;while(n>=1000&&u<units.length-1){n/=1000;u++;}return `${n.toFixed(n>=100?0:n>=10?1:2)}${units[u]}`;}
function formatRate(n){if(!Number.isFinite(n))return '0';return n<1000?Number(n).toFixed(n%1?1:0):format(n);}
function showToast(message){const node=$('toast');if(!node)return;node.textContent=message;node.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.classList.remove('show'),2400);}
function playClickSound(){
  if(!game.sound)return;
  const now=performance.now();if(now-lastSoundAt<38)return;lastSoundAt=now;
  try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
    clickAudioContext ||= new C();const ctx=clickAudioContext;if(ctx.state==='suspended')ctx.resume();
    const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='sine';
    osc.frequency.setValueAtTime(520,ctx.currentTime);osc.frequency.exponentialRampToValueAtTime(260,ctx.currentTime+.075);
    gain.gain.setValueAtTime(.045,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.085);
    osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+.09);
  }catch(e){}
}

function createIngredientImg(id,cls='ingredient-layer'){
  const img=document.createElement('img');img.className=cls;img.alt=ingredientLabel(id);img.src=`${ASSET}${id}.png`;img.draggable=false;img.decoding='async';img.loading='eager';
  if(SIDE_INGREDIENTS.has(id))img.classList.add('side-entry');else img.classList.add('fall');
  const bread=id.includes('bread')||id==='sub_roll'||id==='bun';
  const leafy=['lettuce','pulled_pork','tuna_salad','sauerkraut'].includes(id);
  img.style.setProperty('--layer-width',bread?'91%':leafy?'88%':'84%');
  img.style.setProperty('--layer-height',bread?'45px':leafy?'38px':'35px');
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
function animateAssembly(){
  const recipe=currentRecipe(),root=$('assembledSandwich');
  if(assemblyStep===0)root.innerHTML='';
  const id=recipe.ingredients[assemblyStep];
  if(!id)return;
  const img=createIngredientImg(id);img.classList.add('stack-bounce');img.style.animationDelay='0ms';
  img.style.setProperty('--settle-angle',`${(assemblyStep%2===0?-1:1)*(2+(assemblyStep%3))}deg`);
  root.appendChild(img);
  // Keep each click meaningful: one new layer is added, then the next click starts a fresh sandwich.
  assemblyStep++;
  if(id==='salt_pepper')rainIngredients(['salt_pepper']);
  if(recipe.toast && assemblyStep===recipe.ingredients.length){
    setTimeout(()=>{root.style.animation='grill-flip-one .62s ease-in-out forwards';setTimeout(()=>{root.style.animation='grill-flip-two .62s ease-in-out forwards';root.classList.add('toasted');},650);},260);
  }
  if(assemblyStep>=recipe.ingredients.length){
    assemblyStep=0;
    setTimeout(()=>{root.classList.remove('toasted');root.style.animation='';},950);
  }
}
function rainIngredients(ids){const stage=$('ingredientRain');ids.forEach((id,i)=>{const img=document.createElement('img');img.className='rain-ingredient';img.src=`${ASSET}${id}.png`;img.style.left=`${30+Math.random()*40}%`;img.style.animationDelay=`${i*60}ms`;stage.appendChild(img);setTimeout(()=>img.remove(),1300);});}
function floatGain(amount,critical){const node=$('floatingGain');node.textContent=`+${format(amount)}${critical?' CRITICAL!':''}`;node.classList.remove('gain-pop');cancelAnimationFrame(gainFrame);gainFrame=requestAnimationFrame(()=>node.classList.add('gain-pop'));}

function earn(amount,source='passive'){
  if(!Number.isFinite(amount)||amount<=0)return;
  const value=Math.max(0,Math.floor(amount));if(!value)return;
  game.sandwiches+=value;game.lifetimeSandwiches+=value;updateDisplay();saveGame();
}
function clickSandwich(){
  const now=Date.now();
  if(now-game.lastClickAt>5000)game.comboClicks=0;
  game.comboClicks++;game.totalClicks++;game.lastClickAt=now;
  let amount=baseClick()*globalMultiplier();
  if(game.comboClicks%10===0&&game.upgrades.combo>0)amount*=1+Math.min(.20,game.upgrades.combo*.01);
  const id=currentRecipe().id;
  if(id==='club'&&game.comboClicks%3===0)amount*=1.5;
  let critical=Math.random()<effectiveCritChance();
  if(critical){amount*=criticalMultiplier();if(id==='blt'&&Math.random()<.10)amount+=baseClick()*globalMultiplier()*3;if(id==='chicken'&&Math.random()<.20)amount+=baseClick()*globalMultiplier()*2;}
  if(id==='classic-ham'&&game.totalClicks%50===0)amount+=baseClick()*globalMultiplier()*10;
  if(id==='grilled-cheese'&&game.totalClicks%100===0)amount+=baseClick()*globalMultiplier()*15;
  if(id==='pbj'&&game.totalClicks%25===0)amount+=baseClick()*globalMultiplier()*4;
  amount=Math.max(1,Math.floor(amount));
  // Update only the live counters on manual clicks; rebuilding every upgrade and collection card
  // on every rapid click was causing avoidable DOM work and animation stutter.
  game.sandwiches+=amount;game.lifetimeSandwiches+=amount;updateClickDisplay();
  floatGain(amount,critical);playClickSound();animateAssembly();
  if(id==='pulled-pork'&&now-game.bbqLastUsed>=300000){game.bbqLastUsed=now;game.bbqEndsAt=now+30000;showToast('BBQ Rush activated! +25% production for 30 seconds.');}
  updateDisplay();saveGame();
}
function buyUpgrade(id){
  const def=upgradeDefs.find(x=>x.id===id);if(!def)return;
  const level=game.upgrades[id],cap=upgradeCap(def);if(level>=cap){showToast(`${def.name} is already maxed!`);return;}
  const cost=upgradeCost(def);if(game.sandwiches<cost){showToast('Not enough sandwiches for that upgrade.');return;}
  game.sandwiches-=cost;game.upgrades[id]++;saveGame();updateDisplay();showToast(`${def.name} upgraded to Level ${game.upgrades[id]}!`);
}
function doRebirth(){const goal=rebirthRequirement();if(game.sandwiches<goal)return;game.sandwiches=0;game.rebirths++;game.lifetimeRebirths=game.rebirths;game.upgrades={strength:0,auto:0,luck:0,critical:0,staff:0,combo:0,fresh:0,wholesale:0};game.comboClicks=0;game.bbqLastUsed=Date.now();game.bbqEndsAt=0;saveGame();updateDisplay();showToast(`Rebirth ${game.rebirths} complete! New sandwich unlocked when you reach its milestone.`);}
function applyOfflineEarnings(){
  const now=Date.now(),then=game.lastSeen||now,elapsed=Math.max(0,Math.min(OFFLINE_CAP_SECONDS,(now-then)/1000));
  if(elapsed<10)return 0;
  const earned=Math.floor(passiveRate()*elapsed);
  if(earned>0){game.sandwiches+=earned;game.lifetimeSandwiches+=earned;}
  return earned;
}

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
  recipes.forEach(recipe=>{
    const unlocked=isUnlocked(recipe.id),equipped=game.equipped===recipe.id;
    const button=document.createElement('button');button.type='button';button.className=`sandwich-card${equipped?' equipped':''}${!unlocked?' locked':''}`;button.disabled=!unlocked;
    const thumb=document.createElement('span');thumb.className='sandwich-thumb';buildSandwichPreview(thumb,recipe);
    const name=document.createElement('strong');name.textContent=recipe.name;
    const meta=document.createElement('small');meta.textContent=unlocked?(equipped?'Currently equipped':'Click to equip'):`${recipe.unlock} rebirths`;
    if(equipped){const tag=document.createElement('span');tag.className='equipped-tag';tag.textContent='EQUIPPED';button.appendChild(tag);}
    button.append(thumb,name,meta);button.addEventListener('click',()=>equipSandwich(recipe.id));root.appendChild(button);
  });
  $('collectionCount').textContent=`${unlockedSandwiches().length} / 13 unlocked`;
}
function equipSandwich(id){if(!isUnlocked(id))return;game.equipped=id;assemblyStep=0;$('assembledSandwich').innerHTML='';saveGame();updateDisplay();showToast(`${currentRecipe().fullName} equipped!`);}
function renderAbility(){
  const recipe=currentRecipe();$('currentSandwichName').textContent=recipe.fullName;$('currentSandwichAbility').textContent=`${recipe.ability} · ${recipe.description}`;
  const root=$('abilityCard');root.innerHTML='';const art=document.createElement('div');art.className='ability-art';buildSandwichPreview(art,recipe);
  const copy=document.createElement('div');copy.className='ability-copy';const title=document.createElement('strong');title.textContent=recipe.fullName;const ability=document.createElement('em');ability.textContent=recipe.ability;const desc=document.createElement('p');desc.textContent=recipe.description;copy.append(title,ability,desc);root.append(art,copy);
}
function updateClickDisplay(){
  const goal=rebirthRequirement(),progress=Math.min(100,(game.sandwiches/goal)*100),remaining=Math.max(0,goal-game.sandwiches);
  $('sandwichCount').textContent=format(game.sandwiches);$('lifetimeSandwiches').textContent=format(game.lifetimeSandwiches);
  $('progressFill').style.width=`${progress}%`;$('progressText').textContent=`${format(Math.min(game.sandwiches,goal))} / ${format(goal)}`;
  $('rebirthButton').disabled=remaining>0;$('rebirthHint').textContent=remaining===0?'Ready! Start fresh and unlock your next deli recipe.':`${format(remaining)} sandwiches to go`;
  $('progressCaption').textContent=remaining===0?'Goal reached — your next rebirth is ready!':`${format(remaining)} more sandwiches until your next rebirth.`;
  $('profileSandwiches').textContent=format(game.lifetimeSandwiches);$('perClick').textContent=format(Math.floor(baseClick()*globalMultiplier()));
}
function updateDisplay(){
  const goal=rebirthRequirement(),progress=Math.min(100,(game.sandwiches/goal)*100),remaining=Math.max(0,goal-game.sandwiches);
  $('sandwichCount').textContent=format(game.sandwiches);$('rebirthCount').textContent=format(game.rebirths);
  $('lifetimeSandwiches').textContent=format(game.lifetimeSandwiches);$('lifetimeRebirths').textContent=format(game.lifetimeRebirths);
  $('productionRate').textContent=`${formatRate(passiveRate())} / sec`;$('perClick').textContent=format(Math.floor(baseClick()*globalMultiplier()));
  $('progressFill').style.width=`${progress}%`;$('progressText').textContent=`${format(Math.min(game.sandwiches,goal))} / ${format(goal)}`;
  $('rebirthButton').disabled=remaining>0;$('rebirthHint').textContent=remaining===0?'Ready! Start fresh and unlock your next deli recipe.':`${format(remaining)} sandwiches to go`;
  $('progressCaption').textContent=remaining===0?'Goal reached — your next rebirth is ready!':`${format(remaining)} more sandwiches until your next rebirth.`;
  $('profileSandwiches').textContent=format(game.lifetimeSandwiches);$('profileRebirths').textContent=format(game.lifetimeRebirths);
  renderUpgrades();renderCollection();renderAbility();
}

function applyTheme(dark){document.body.classList.toggle('dark-mode',dark);$('darkModeToggle').checked=dark;try{localStorage.setItem(THEME_KEY,dark?'dark':'light');}catch(e){}}
function openDialog(id){const d=$(id);if(d&&typeof d.showModal==='function')d.showModal();}

// UI events
$('sandwichButton').addEventListener('click',clickSandwich);
$('rebirthButton').addEventListener('click',doRebirth);
$('settingsButton').addEventListener('click',()=>openDialog('settingsDialog'));
$('profileButton').addEventListener('click',()=>openDialog('profileDialog'));
$('darkModeToggle').addEventListener('change',e=>applyTheme(e.target.checked));
$('soundToggle').addEventListener('change',e=>{game.sound=e.target.checked;saveGame();});
$('resetAllButton').addEventListener('click',()=>{if(!confirm('Reset EVERYTHING? This clears sandwiches, lifetime stats, rebirths, unlocks, and upgrades in this browser. This cannot be undone.'))return;game=freshGame();saveGame();updateDisplay();$('settingsDialog').close();showToast('Your deli has been reset.');});

// Apply theme and restore sound preference.
try{applyTheme(localStorage.getItem(THEME_KEY)==='dark');}catch(e){applyTheme(false);}
$('soundToggle').checked=game.sound;
const offlineEarned=applyOfflineEarnings();
if(offlineEarned>0)showToast(`Welcome back! Your deli made ${format(offlineEarned)} sandwiches while you were away.`);
window.getGameState=()=>game;
updateDisplay();saveGame();

// Passive production loop. Fractional production is accumulated instead of discarded.
let passiveRemainder=0,lastTick=Date.now();
setInterval(()=>{
  const now=Date.now(),dt=Math.min(2,(now-lastTick)/1000);lastTick=now;
  const raw=passiveRate()*dt+passiveRemainder;const whole=Math.floor(raw);passiveRemainder=raw-whole;
  if(whole>0)earn(whole,'passive');
  if(currentRecipe().id==='pulled-pork'&&now-game.bbqLastUsed>=300000){game.bbqLastUsed=now;game.bbqEndsAt=now+30000;showToast('BBQ Rush activated! +25% production for 30 seconds.');saveGame();}
  if(now-game.lastSeen>15000)saveGame();
},1000);
