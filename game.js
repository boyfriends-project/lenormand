const $=s=>document.querySelector(s), grid=$('#grid'), modal=$('#play-area dialog')
const {cards,key}=deck
$('#title').textContent=deck.title
document.title=deck.title+' 神経衰弱'
$('#cat').src=deck.guide
let owned=new Set(),size,first,busy,timer,moves,pairs
function warn(){ $('#warning').textContent='保存できないため、図鑑の記録はこの画面を閉じるまで有効です。' }
function read(){try{for(const id of JSON.parse(localStorage.getItem(key)||'[]'))owned.add(id)}catch{warn()}}
read()
function count(){return cards.filter(c=>owned.has(c.id)).length}
function update(){
 $('#pairs').textContent=pairs+' / '+size
 $('#moves').textContent=moves
 $('small').textContent=count()+' / '+cards.length
}
function shuffle(list){
 for(let i=list.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[list[i],list[j]]=[list[j],list[i]]
 }
 return list
}
function button(label,action,parent){
 const b=document.createElement('button')
 b.innerHTML=label;b.onclick=action;parent.append(b);return b
}
function art(c,parent){
 const icon=document.createElement('em')
 icon.textContent=c.icon||'✦';parent.append(icon)
 if(c.image){
  const img=new Image()
  img.alt=c.name
  icon.replaceWith(img)
  img.onerror=()=>img.replaceWith(icon)
  img.src=c.image
 }
}
function popup(content,label,next,album=false){
 modal.className=album?'album':''
 modal.innerHTML=content
 function finish(){modal.close();next?.()}
 button(label,finish,modal).className='primary'
 modal.oncancel=e=>{e.preventDefault();finish()}
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
 modal.querySelector('.primary').focus({preventScroll:true})
}
function details(c,collection=false){
 const last=pairs===size
 popup(`<b>${collection?'No. '+c.id:'✦ ペア成立！ ✦'}</b><div id="art"></div><h2>${c.name}</h2><b>${c.keywords.join(' ・ ')}</b><p>${c.description}</p>`,collection?'図鑑に戻る':last?'結果を見る':'つづける',collection?album:last?clearGame:null)
 art(c,$('#art'))
 if(!collection)celebrate()
}
function album(){
 popup(`<h2>カード図鑑</h2><b>${count()} / ${cards.length} 枚　達成率 ${Math.floor(100*count()/cards.length)}%</b><p class="storage-note">図鑑はこの端末のブラウザに保存されます。他の端末やブラウザとは同期されません。サイトデータを削除すると記録も消えます。</p><div class="collection"></div>`,'閉じる',null,true)
 button('×',()=>modal.close(),modal).className='close'
 $('.close').ariaLabel='閉じる'
 for(const c of cards){
  const seen=owned.has(c.id)
  const b=button('No. '+c.id,()=>details(c,true),$('.collection'))
  b.disabled=!seen
  if(seen)art(c,b)
  else b.innerHTML+='<em>？</em>'
  b.append(seen?c.name:'未獲得')
 }
}
function clearGame(){
 stopEffects()
 playEffect('clear')
 if(size===8)playEffect('meow',.55)
 const [picture,description]={
  4:['smile.png','カードを胸に抱えてニヤリと笑う黒猫'],
  6:['victory.png','得意げにカードを掲げる黒猫'],
  8:['banzai.png','両前足を上げてバンザイする黒猫']
 }[size]
 popup(`<div class="cutin"><img src="${picture}" alt="${description}"></div><h2 class="clear-title">クリア！</h2>${moves} 手で ${size} ペアそろったよ！<p>図鑑　${count()} / ${cards.length} 枚</p>`,'もう一度遊ぶ',()=>start(size))
 button('カード図鑑を見る',album,modal).style.margin='12px auto'
 modal.oncancel=()=>{}
}
function start(n){
 stopEffects()
 clearTimeout(timer);size=n;first=null;busy=false;moves=pairs=0;update()
 showLine(lines.start)
 Array.from($('#levels').children).forEach((b,i)=>b.setAttribute('aria-pressed',4+i*2===n))
 grid.replaceChildren()
 grid.style.maxWidth=({4:650,6:500,8:404})[n]+'px'
 const pick=shuffle([...cards]).slice(0,n)
 shuffle([...pick,...pick]).forEach((c,i)=>{
  const b=button('',()=>flip(b,c),grid)
  b.ariaLabel=(i+1)+'枚目'
 })
}
function flip(b,c){
 if(busy||b.disabled)return
 b.disabled=true;b.className='face';art(c,b);const label=document.createElement('span');label.textContent=c.name;b.append(label)
 b.setAttribute('aria-label',c.name)
 if(!first){playEffect('flip');first={b,c};if(moves===0)randomLine();return}
 const other=first;first=null;moves++
 randomLine()
 if(other.c===c){
  playEffect('match')
  pairs++;read()
  if(!owned.has(c.id))playEffect('registration',.78)
  owned.add(c.id)
  try{localStorage.setItem(key,JSON.stringify([...owned]))}catch{warn()}
  b.classList.add('done');other.b.classList.add('done')
  details(c)
 }else{
  busy=true
  timer=setTimeout(()=>{
   for(const el of [other.b,b]){
    el.replaceChildren();el.disabled=false;el.className=''
    el.ariaLabel=(Array.from(grid.children).indexOf(el)+1)+'枚目'
   }
   busy=false
  },1050)
 }
 update()
}
;['初級','中級','上級'].forEach((name,i)=>{
 const n=4+i*2
 button(`<i>${'★'.repeat(i+1)}</i>${name}<span>${n*2}枚</span>`,()=>start(n),$('#levels'))
})
$('#book').onclick=album
$('#reset').onclick=()=>start(size)
const pairExample=`
<div class="pair-example" role="img" aria-label="裏向きの2枚をめくって、両方とも騎士ならペア成立！">
 <img src="back.svg" alt=""><img src="back.svg" alt="">
 <svg viewBox="0 0 60 44" aria-hidden="true"><path d="M5 27Q23 10 51 22M41 9L53 22 37 30" fill="none" stroke="#b38442" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>
 <span><img src="cards/01.webp" alt="">騎士</span>
 <span><img src="cards/01.webp" alt="">騎士</span>
</div>`
$('#help').onclick=()=>popup(`<h2>遊び方</h2><p>裏向きのカードを2枚選びます。絵柄が違うと自動で裏返るので、場所を覚えておきましょう。</p>${pairExample}<p>同じ絵柄がそろうと、意味を読めて図鑑にも登録されます。すべてそろえたらクリア！</p>難易度の変更や「やり直す」で、新しいゲームが始まります。図鑑の記録は残ります。`,'閉じる')

// Keep the canvas inside the dialog so it renders above the modal backdrop.
function celebrate(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const canvas=document.createElement('canvas')
 canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none'
 canvas.setAttribute('aria-hidden','true')
 modal.append(canvas)
 const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio,2)
 canvas.width=w*d
 canvas.height=h*d
 const ctx=canvas.getContext('2d')
 ctx.scale(d,d)
 const colors=['#ffd364','#ff819e','#a4f7e3','#cba4ff','#fff2bf','#ffab62','#83cfff']
 const star=new Path2D()
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5-Math.PI/2,r=i%2?0.46:1
  star.lineTo(Math.cos(a)*r,Math.sin(a)*r)
 }
 star.closePath()
 const rand=Math.random
 const pieces=Array.from({length:(w<600?116:192)},(_,i)=>{
  const side=i%2
  return {
   delay:rand()*.14,
   x:side?w*.98:w*.02, vx:(side?-1:1)*w*(.03+rand()*.84),
   vy:h*(1.25+rand()*.88),spin:rand()*16-8,
   radius:(w<600?4:5)+rand()*6,
   star:i%5===0,color:i%5===0?'#ffda64':colors[i%colors.length]
  }
 })
 const start=performance.now()
 function draw(now){
  if(!modal.open||!canvas.isConnected){canvas.remove();return}
  const elapsed=(now-start)/1000
  ctx.clearRect(0,0,w,h)
  const box=modal.getBoundingClientRect()
  let active=false
  for(const p of pieces){
   const t=elapsed-p.delay
   if(t>2.2)continue
   active=true
   if(t<0)continue
   const x=p.x+p.vx*(1-Math.exp(-2*t))+14*Math.sin(t*6+p.spin)
   const y=.74*h-p.vy*t+1.07*h*t*t
   if(y>h+20)continue
   ctx.save()
   ctx.globalAlpha=Math.min(1,(2.2-t)*2)*(x>box.left+15&&x<box.right-15&&y>box.top&&y<box.bottom ? 0.22 : 1)
   ctx.translate(x,y)
   ctx.rotate(p.spin*t)
   ctx.fillStyle=p.color
   const r=p.radius
   if(p.star){
    ctx.scale(r*1.4,r*1.4)
    ctx.fill(star)
   }else ctx.fillRect(-r*.45,-r*Math.cos(t*10+p.spin),r*.9,2*r*Math.cos(t*10+p.spin))
   ctx.restore()
  }
  if(active)requestAnimationFrame(draw)
  else canvas.remove()
 }
 requestAnimationFrame(draw)
}

const speech=$('#talk')
let lines=JSON.parse($('#line-data').textContent)
function showLine(text){
 speech.textContent=text
 speech.classList.toggle('long',text.length>24)
}
function randomLine(){
 const choices=[...lines.facts,...lines.murmurs].filter(s=>s!==speech.textContent)
 if(choices.length)showLine(choices[Math.floor(Math.random()*choices.length)])
}
start(4)
if(!$('#line-data').hasAttribute('data-standalone') && location.protocol!=='file:'){
 fetch('lines.json',{cache:'no-cache'}).then(r=>r.json()).then(data=>{
  if(!data.start || !Array.isArray(data.facts) || !Array.isArray(data.murmurs))return
  lines=data
  if(!first && !moves)showLine(lines.start)
 }).catch(()=>console.warn('内蔵のセリフを使用します。'))
}

const music=$('#music')
const musicKey=key+'.bgm'
let context,track,loading,enabled=false
function setMusic(on){
 enabled=on
 music.setAttribute('aria-pressed',String(on))
 music.title=on?'BGMを止める':'BGMを流す'
 try{localStorage.setItem(musicKey,String(on))}catch{}
}
async function playMusic(){
 if(!enabled||$('#play-area').hidden||document.hidden||clearVoices.size)return
 try{
  if(!context)context=new AudioContext()
  await context.resume()
  if(!loading)loading=fetch('bgm.wav').then(r=>r.arrayBuffer()).then(data=>context.decodeAudioData(data))
  const buffer=await loading
  if(!enabled||$('#play-area').hidden||document.hidden||clearVoices.size){context.suspend();return}
  if(track)return
  const gain=context.createGain()
  gain.gain.value=.15
  track=context.createBufferSource()
  track.buffer=buffer
  track.loop=true
  track.connect(gain).connect(context.destination)
  track.start()
 }catch{
  loading=null
  setMusic(false)
  $('#music-message').textContent='BGMを読み込めませんでした。端末で直接開く場合は単体HTML版をお使いください。'
 }
}
music.onclick=()=>{
 $('#music-message').textContent=''
 setMusic(!enabled)
 if(enabled)playMusic()
 else context?.suspend()
}
try{setMusic(localStorage.getItem(musicKey)==='true')}catch{}
document.addEventListener('click',e=>{
 if(!document.getElementById('play-area').hidden&&!music.contains(e.target)&&context?.state!=='running')playMusic()
})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)context?.suspend()
 else if(context&&enabled)playMusic()
})

$('#deck-name').textContent=deck.title
function showPreference(){
 const previous=$('#previous')
 previous.replaceChildren()
 if(enabled!==soundOn){
  button((enabled?'BGM':'SE')+'のみで遊ぶ（前回の設定）',e=>enterGame(e,enabled,soundOn),previous)
 }else{
  previous.textContent='前回の設定　'+(enabled?'音あり':'音なし')
 }
}
try{if(localStorage.getItem(key+'.entry'))showPreference()}catch{}
function enterGame(event,on,se=on){
 event.stopPropagation()
 try{localStorage.setItem(key+'.entry',on?'on':'off')}catch{}
 if(soundOn!==se)toggle.click()
 setMusic(on)
 $('#cover').hidden=true
 $('#play-area').hidden=false
 if(on)playMusic()
 window.scrollTo(0,0)
 grid.firstElementChild.focus({preventScroll:true})
}
$('#with-audio').onclick=e=>enterGame(e,true)
$('#silent').onclick=e=>enterGame(e,false)
$('#credits-open').onclick=()=>$('#credits').showModal()

function returnToTitle(){
 modal.close()
 $('#play-area').hidden=true
 context?.suspend()
 start(size)
 showPreference()
 $('#cover').hidden=false
 window.scrollTo(0,0)
 $(enabled!==soundOn?'#previous button':enabled?'#with-audio':'#silent').focus({preventScroll:true})
}
$('#home').onclick=()=>{
 if((!first&&!moves)||pairs===size)return returnToTitle()
 popup(`<img src="${deck.guide}" alt="黒猫">
  <h2 id="home-question">タイトルに戻る？</h2>
  <p>今のゲームは最初からになるけど、集めたカードは残るよ。</p>`,'つづける')
 const actions=document.createElement('div')
 actions.className='home-actions'
 actions.append(modal.querySelector('.primary'))
 actions.prepend(button('戻る',returnToTitle,modal))
 modal.append(actions)
 actions.querySelector('.primary').focus()
}
