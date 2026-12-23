(()=>{
// Centerlines of the two inscriptions in pen order. Downstrokes take more ink.
const joy=[
'M42 39 C-2 48 9 -3 71 8 C96 13 113 2 117 -3 C90 13 80 77 57 96 C20 128 -9 103 13 84 C33 66 62 108 95 71',
'M126 58 C117 38 85 72 91 93 C98 113 130 83 126 60 C121 42 100 88 150 56',
'M150 56 C137 79 124 105 145 99 Q159 94 180 55 C167 84 146 147 116 147 C83 147 129 111 164 93 Q178 86 191 70',
'M184 82 C218 76 220 43 202 57 C181 72 172 121 219 90 L242 55 C220 94 219 125 270 55 C245 104 258 115 289 77',
'M281 69 Q299 39 304 73 C309 109 316 113 351 78',
'M330 55 C306 67 294 103 277 103',
'M170 129 C236 98 298 136 372 95'
]
const noel=[
'M7 59 C-6 28 48 -4 73 9 C57 30 55 95 19 108 C-7 117 2 96 24 96',
'M73 9 C66 39 81 72 79 102 C98 39 113 -2 151 3 C167 7 162 25 139 28',
'M145 58 C136 38 104 72 110 93 C117 113 149 83 145 60 C140 42 119 88 169 56',
'M157 81 C200 69 189 37 167 66 C145 98 171 122 210 68 C258 1 232 -22 207 48 C186 105 202 133 278 63',
'M174 38 l2 -5','M191 38 l2 -5',
'M41 137 C126 97 214 142 300 94'
]
function inscription(paths,width){
 const dots=[]
 paths.forEach((d,j)=>{
  const path=document.createElementNS('http://www.w3.org/2000/svg','path')
  path.setAttribute('d',d)
  const length=path.getTotalLength(),flourish=j===paths.length-1
  for(let k=0;k<=length;k+=.85){
   const {x,y}=path.getPointAtLength(k),a=path.getPointAtLength(k-1),b=path.getPointAtLength(k+1)
   const pressure=Math.max(0,(b.y-a.y-.12*(b.x-a.x))/Math.max(.01,Math.hypot(b.x-a.x,b.y-a.y)))
   const taper=Math.min(1,k/12,(length-k)/12)
   const r=length<10?4.7:flourish?.5+1.15*Math.sin(Math.PI*k/length):1.15+4.4*pressure**1.45*taper
   dots.push({x,y,r})
  }
 })
 const layer=document.createElement('canvas'),ink=layer.getContext('2d')
 layer.width=(width+20)*3;layer.height=510
 ink.setTransform(3,0,0,3,30,30)
 const color=ink.createLinearGradient(0,0,0,150)
 color.addColorStop(0,'#791026');color.addColorStop(.52,'#ba1731');color.addColorStop(1,'#750d22')
 ink.fillStyle=color
 let done=0
 return function draw(c,x,y,scale,p,t){
  const count=Math.floor(p*dots.length)
  if(count<done){ink.clearRect(-10,-10,width+20,170);done=0}
  if(!count)return
  if(done<count){
   ink.beginPath()
   for(;done<count;done++){
    const {x,y,r}=dots[done]
    ink.moveTo(x+r,y);ink.arc(x,y,r,0,Math.PI*2)
   }
   ink.fill()
  }
  c.save()
  const offset=(x-innerWidth/2)/stageScale
  const curve=Math.sqrt(1-(offset/232)**2)
  c.translate(x,y+41*(curve-1)*stageScale)
  c.transform(1,-41*offset/(232**2*curve),0,1,0,0)
  c.scale(scale,scale);c.translate(-width/2,-73)
  c.shadowColor="#ffffff";c.shadowBlur=4
  c.drawImage(layer,-10,-10,width+20,170)
  c.shadowBlur=0
  const spark=(X,Y,r,opacity,star)=>{
   c.globalAlpha=opacity
   const halo=c.createRadialGradient(X,Y,0,X,Y,5*r)
   halo.addColorStop(0,'#ffffff');halo.addColorStop(.21,'#ffffff');halo.addColorStop(.48,'#d7eaffaa');halo.addColorStop(1,'#7287af00')
   c.fillStyle=halo;c.fillRect(X-r*5,Y-r*5,10*r,10*r)
   c.fillStyle='#fff'
   c.beginPath()
   for(let j=0;j<8;j++){
    const size=j%2?r*.46:r*(star?4.1:1.2)
    c.lineTo(X+size*Math.cos(j*Math.PI/4),Y+size*Math.sin(j*Math.PI/4))
   }
   if(p<1){
    c.strokeStyle='#566b9959';c.lineWidth=1.6;c.stroke()
   }
   c.fill()
  }
  if(p<1){
   for(let j=0;j<40;j++){
    const age=(j*.618+t*1.6)%1,pt=dots[Math.max(0,count-1-Math.floor(age*185))]
    spark(pt.x+age*39*Math.sin(j*72),pt.y-age*(51+48*Math.cos(j*16)),2.1+j%4*.92,1-age*age,j%5===0)
   }
   const tip=dots[count-1];spark(tip.x,tip.y,8.5,1,true)
  }
  for(let j=0;j<34;j++){
   const k=j*2.399+width,phase=t*1.9+k
   spark(width*(.5+.54*Math.sin(k)),65+Math.cos(k)*(57+14*Math.sin(k*21))+6*Math.sin(phase),0.8+j%5*.28,p*(.5+.43*Math.cos(phase)),j%7===0)
  }
  c.restore()
 }
}
const left=inscription(joy,374),right=inscription(noel,302)
const title=document.getElementById('voeux'),c=title.getContext('2d')
let stageScale=1,centerY=0,started=null,raf=0,stop=false
function render(now){
 const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio,2)
 const unit=.355*stageScale
 const y=centerY
 const t=(now-started)/1000
 if(title.width!==Math.round(w*d)||title.height!==Math.round(h*d)){
  title.width=Math.round(w*d);title.height=Math.round(h*d)
 }
 c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h)
 const progress=delay=>stop?1:Math.min(1,Math.max(0,(t-delay)/2.3))
 left(c,w/2-171*unit,y,unit,progress(0),t)
 right(c,w/2+207*unit,y,unit,progress(2.15),t)
 if(!stop&&t<4.45)raf=requestAnimationFrame(render)
}
window.writeGreeting=(show,paused,zoom,baseline)=>{
 const resized=stageScale!==zoom||centerY!==baseline
 stageScale=zoom;centerY=baseline
 if(!show){
  if(started!==null){cancelAnimationFrame(raf);started=null;title.hidden=true}
  return
 }
 if(started===null||stop!==paused){
  cancelAnimationFrame(raf);stop=paused;started=performance.now();title.hidden=false;render(started)
 }else if(resized){cancelAnimationFrame(raf);render(performance.now())}
}
})()
