// Optional sound assets. build.cjs embeds the same files for offline play.
const effects = {
 registration:"se/new.mp3",
 flip:'se/flip.mp3',
 match:'se/match.mp3',
 clear:'se/clear.mp3',
 meow:'se/meow.mp3'
}
const volumes={flip:.48,match:.53,registration:.22,clear:.24,meow:.49}
const clearVoices=new Set()
const voices=new Set(),buffers=new Map()
const toggle=document.querySelector('#se-toggle')
let fx,epoch=0,soundOn=true
try{soundOn=localStorage.getItem('lenormand.se')!=='off'}catch{}
function reflectSE(){
 toggle.setAttribute('aria-pressed',String(soundOn))
 toggle.title=soundOn?'効果音をオフにする':'効果音をオンにする'
}
reflectSE()
toggle.onclick=()=>{
 soundOn=!soundOn
 if(!soundOn)stopEffects()
 reflectSE()
 try{localStorage.setItem('lenormand.se',soundOn?'on':'off')}catch{}
}
function loadEffect(name){
 if(!buffers.has(name)){
  buffers.set(name,fetch(effects[name]).then(r=>r.arrayBuffer()).then(bytes=>fx.decodeAudioData(bytes)).catch(()=>{
   buffers.delete(name)
   document.querySelector('#music-message').textContent='効果音を読み込めませんでした。'
  }))
 }
 return buffers.get(name)
}
async function playEffect(name,delay=0){
 if(!soundOn||document.hidden)return
 const token=epoch
 try{
  if(!fx){
   fx=new AudioContext()
   Object.keys(effects).forEach(loadEffect)
  }
  await fx.resume()
  const buffer=await loadEffect(name)
  if(!buffer||token!==epoch||document.hidden)return
  const voice=fx.createBufferSource(),gain=fx.createGain()
  gain.gain.value=volumes[name]
  voice.buffer=buffer
  voice.connect(gain).connect(fx.destination)
  voice.onended=()=>{
   voices.delete(voice)
   if(clearVoices.delete(voice)&&!clearVoices.size)playMusic()
  }
  voice.start(fx.currentTime+delay)
  voices.add(voice)
  if(name==='clear'||name==='meow'){
   if(!clearVoices.size)context?.suspend()
   clearVoices.add(voice)
  }
 }catch(e){console.warn(e)}
}
function stopEffects(){
 epoch++
 for(const voice of voices)voice.stop()
 voices.clear()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopEffects()})
