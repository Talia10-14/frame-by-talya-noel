(()=>{
 const track=new Audio('grelots.mp3'),btn=document.querySelector('#music')
 track.preload='auto'
 track.loop=true
 track.volume=.37
 let started=false,blocked=false,optedOut=false,pending=false,resume=false
 try{optedOut=localStorage.getItem('grelots')==='off'}catch{}
 function sync(){
  const playing=!track.paused
  btn.setAttribute('aria-label',playing?'Couper la musique':'Activer la musique')
  btn.title=btn.getAttribute('aria-label')
  btn.classList.toggle('playing',playing)
 }
 async function start(){
  if(optedOut||pending||!track.paused||document.hidden)return
  pending=true
  try{
   await track.play()
   blocked=false
   btn.classList.remove('blocked')
  }catch(err){
   blocked=err.name==='NotAllowedError'
   btn.classList.toggle('blocked',blocked)
  }finally{pending=false;sync()}
 }
 function toggle(){
  optedOut=!track.paused
  try{localStorage.setItem('grelots',optedOut?'off':'on')}catch{}
  if(optedOut)track.pause()
  else start()
  sync()
 }
 btn.addEventListener('click',toggle)
 btn.addEventListener('pointerdown',e=>e.stopPropagation())
 btn.addEventListener('keydown',e=>{if(['Space','Enter'].includes(e.code))e.stopPropagation()})
 window.addEventListener('journeystart',()=>{
  started=true
  start()
 },{once:true})
 for(const event of ['pointerup','click','touchend','keydown']){
  window.addEventListener(event,e=>{
   if(btn.contains(e.target)||e.ctrlKey||e.altKey||e.metaKey||e.key==='Tab')return
   if(event==='keydown'&&e.key.toLowerCase()==='m'&&!e.repeat)toggle()
   else if(started&&blocked)start()
  },{passive:true})
 }
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){resume=!track.paused;track.pause()}
  else if(resume)start()
 })
 track.addEventListener('playing',sync);track.addEventListener('pause',sync);sync()
})()
