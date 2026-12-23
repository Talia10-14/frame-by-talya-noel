const $=id=>document.getElementById(id), decor=$('decor'),tree=$('tree')
function surface(w,h){let v=document.createElement('canvas');v.width=w;v.height=h;return v.getContext('2d')}
function photo(src){let p=new Image;p.src=src;return p}
const wide=photo('lumieres.webp'),preview=surface(224,252),cover=surface(224,252)
const photos=Array.from({length:11},(_,i)=>photo('noel/'+(10+i)+(i===10?'.jpg':'.webp')))
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches
function movie(name){let v=document.createElement('video');v.muted=v.loop=v.playsInline=true;v.src=name+'.mp4';v.preload='auto';if(!paused)v.play().catch(()=>{});return v}
const movies=Array.from({length:4},(_,i)=>movie('noel/clip'+i))
const posters=movies.map((_,i)=>photo('noel/clip'+i+'.jpg'))
const touch=matchMedia('(pointer:coarse)').matches
let scale,ox,oy,hatBuffer,hatMode,flightParams,projection,weight
let lastPreview=-1
const uploaded=movies.map(()=>-1)
function grad(ctx,x,y,u,v,stops){let g=ctx.createLinearGradient(x,y,u,v);stops.forEach(([s,k])=>g.addColorStop(s,k));return g}
function glow(ctx,x,y,r,color){let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)}
function resize(){
 let d=Math.min(devicePixelRatio,2,2400/innerWidth,Math.sqrt((touch?1150000:3200000)/(innerWidth*innerHeight))),w=decor.width=Math.round(innerWidth*d),h=decor.height=Math.round(innerHeight*d)
 scale=Math.min(w/Math.max(485,Math.min(540,w*970/h)),h/866);ox=w/2-296*scale;oy=h*.754-738*scale
 tree.width=dust.width=w;tree.height=dust.height=h;orbs.resize(w,h);orbs.paint(progress,0,paused)
 let a=decor.getContext('2d');a.setTransform(scale,0,0,scale,ox,oy)
 let W=w/scale,H=h/scale,L=296-W/2,T=-oy/scale
 a.fillStyle='#f8f8fc';a.fillRect(L,T,W,H)
 if(wide.width){
  const iw=wide.width,ih=wide.height
  {
   let edge=Math.min(W*.373,H*iw/ih*.32)
   a.drawImage(wide,0,0,iw*.32,ih,L,T,edge,H)
   a.drawImage(wide,iw*.32,0,iw*.36,ih,L+edge-.5,T,W-2*edge+1,H)
   a.drawImage(wide,iw*.68,0,iw*.32,ih,L+W-edge,T,edge,H)
  }
 }
 function oval(y,r,b,fill){a.fillStyle=fill;a.beginPath();a.ellipse(296,y,r,b,0,0,Math.PI*2);a.fill()}
 a.save();a.translate(296,833);a.scale(1,.17);glow(a,45,0,375,'#66647996');glow(a,0,0,292,'#625f72c9');a.restore()
 let side=grad(a,63,0,529,0,[[0,'#ccced7'],[.16,'#ffffff'],[.55,'#ececf3'],[.91,'#a6a7b6'],[1,'#e5e5ee']])
 oval(823,233,41,side);a.fillStyle=side;a.fillRect(63,738,466,85)
 oval(738,233,42,'#ffffff');oval(737,232,40,grad(a,0,697,0,777,[[0,'#e2e4ed'],[1,'#fff']]))
 let metal=grad(a,63,0,529,0,[[0,'#898287'],[.18,'#fff3da'],[.43,'#ae9175'],[.7,'#ffe9bd'],[1,'#938782']])
 for(let y of [749,818]){
 a.beginPath();a.ellipse(296,y,232,41,0,0,Math.PI);a.strokeStyle=metal;a.lineWidth=y===749?1.6:4;a.stroke()
 }
 if(ready&&!progress)draw(true)
 draw()
}
const gl=tree.getContext('webgl',{alpha:true,antialias:true}),ctx=gl?null:tree.getContext('2d')
const attributes=[]
let program,buffer,textures=[],images=[...photos,...movies]
function initGL(){
 if(!gl)return
 program=gl.createProgram()
 function attach(type,code){
 const s=gl.createShader(type);gl.shaderSource(s,code);gl.compileShader(s)
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
 gl.attachShader(program,s)
 }
 attach(gl.VERTEX_SHADER,`attribute vec3 p;attribute float flex;
 uniform bool hat;
 uniform vec4 motion,projection;attribute vec2 uv;attribute float light;
 varying vec2 tex;varying float shade;
 void main(){float w=p.z;
 if(hat){
  float f=motion.x,s=motion.y,b=motion.z;
  float roll=.08+.27*(1.-f)+.09*s;
  float angle=motion.w-1.57+.72*(1.-f)+.11*s;
  float a=p.x+flex*(7.*s+6.*(1.-f));
  float y=(p.y+flex*(9.*sin(3.141593*f)-11.*s))*(1.-.16*b);
  float X=a*cos(angle)-p.z*sin(angle);
  w=projection.w-p.z*cos(angle)-a*sin(angle);
  float x=X*cos(roll)-y*sin(roll)+21.*(1.-f);
  y=232.+128.*(1.-f*f*(2.68-1.68*f))-7.*b+X*sin(roll)+y*cos(roll);
  gl_Position=vec4(x*projection.x,y*projection.y+w*projection.z,w-16.,w);
 }else gl_Position=vec4(p.x,p.y,w-16.,w);
 tex=uv;shade=light;}`)
 attach(gl.FRAGMENT_SHADER,`precision mediump float;varying vec2 tex;varying float shade;
 uniform sampler2D pic;
 void main(){gl_FragColor=tex.x<0.?vec4(-tex.x,tex.y,shade,1.):vec4(texture2D(pic,tex).rgb*shade,1.);}`)
 gl.linkProgram(program);gl.useProgram(program)
 hatMode=gl.getUniformLocation(program,'hat')
 flightParams=gl.getUniformLocation(program,'motion')
 projection=gl.getUniformLocation(program,'projection')
 weight=gl.getAttribLocation(program,'flex')
 hatBuffer=gl.createBuffer()
 gl.bindBuffer(gl.ARRAY_BUFFER,hatBuffer)
 const mesh=new Float32Array(bonnet.verts.length*7)
 bonnet.verts.forEach(([x,y,z,t,r,g,b],i)=>mesh.set([x,y,z,-r,g,b,t],i*7))
 gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW)
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(bonnet.tris),gl.STATIC_DRAW)
 buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
 for(let [name,n,start] of [['p',3,0],['uv',2,3],['light',1,5]]){
 let a=gl.getAttribLocation(program,name);attributes.push([a,n,start*4]);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,n,gl.FLOAT,false,24,start*4)
 }
 gl.enable(gl.DEPTH_TEST)
 textures=images.map((im,i)=>{
 let t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t)
 for(let k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
 for(let k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR)
 upload(i<photos.length?im:posters[i-photos.length]);return t
 })
}
function upload(im){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im)}
const {sin,cos,PI}=Math,clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>x*x*(3-2*x)
const caches=movies.map(()=>surface(432,768));const dust=$('dust'),gold=dust.getContext('2d')
let drop=0,progress=0,target=0,clock=0,last=0,ready=false
const order=[1,3,7,12,4,0,9,14,2,6,8,11,5,10,13,7,3,1,14,6,9,0,11,4,2,10,12,8,5,13,0,9,7,1,4,12,10,8,3,14,6,5,2,13,11]
const ratios=[736/883,736/1308,700/1024,640/1136,736/1288,736/1307,736/1308,736/1313,736/1308,736/1096,736/981,9/16,9/16,9/16,1]
const turn=10*PI
function ramp(a,b,x){return ease(clamp((x-a)/(b-a)))}
function rise(t){
 let k=Math.floor(t*5),u=t*5-k
 return (k+(k===0?ramp(.5,1,u):.73*u+.27*ramp(.41,1,u)))/5
}
function radius(t){return 32+175*(1-rise(t))**1.08}
function height(t){return 76-31*rise(t)}
// Measure distance in local picture heights so each frame keeps its aspect
// ratio while travelling from the wide base towards the narrow tip.
const steps=2048,arc=new Float64Array(steps+1)
for(let i=1;i<=steps;i++){
 const t=(i-.5)/steps
 arc[i]=arc[i-1]+Math.hypot(turn*radius(t),610)/(height(t)*steps)
}
function position(d){
 let lo=0,hi=steps
 while(hi-lo>1){
  const m=(hi+lo)>>1
  if(arc[m]<d)lo=m
  else hi=m
 }
 return (lo+(d-arc[lo])/(arc[hi]-arc[lo]))/steps
}
let period=0
const reel=order.map(id=>{
 const start=period,width=ratios[id]
 period+=width*1.058
 return {id,start,width}
})
const batches=images.map(()=>new Float32Array(8192))
const guide=$('guide')
function draw(mini=false){
 if(!mini)guide.classList.toggle('away',progress>.002||target>.002)
 if(!ready)return
 if(!mini){
  
  const settle=ramp(.83,.99,progress)
  tree.style.transform=dust.style.transform='scale('+(1-.066*settle)+')'
  writeGreeting(progress>=.97&&drop>=.9,paused,scale*innerWidth/tree.width,(oy+824.5*scale)*innerHeight/tree.height)
 }
 let lists=batches;for(const list of lists)list.used=0;let faces=[],W=tree.width,H=tree.height
 if(gl){gl.viewport(0,0,W,H);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)}
 else ctx.clearRect(0,0,W,H)
 gold.clearRect(0,0,W,H)
 let p=mini?1:Math.min(1,progress/.88),head=Math.min(1,p*1.04),inside=ramp(.12,.44,p)*(1-ramp(.68,.95,p))
 let d=scale*innerWidth/W
 Object.assign($('shadow').style,{left:innerWidth/2-210*d+'px',top:(oy/scale+694)*d+'px',width:420*d+'px',height:84*d+'px',borderRadius:'50%',boxShadow:'0 3px 8px #48435545',opacity:clamp(p*6)*.8*(1-ramp(.12,.22,p)+ramp(.82,.98,p))})
 decor.style.transform='scale('+(1+inside*1.5)+')'
 decor.style.filter=inside>.01?'blur('+inside*6+'px) brightness('+(1-inside*.14)+')':''
 if(!p){preview.drawImage(cover.canvas,0,0);return}
 let base=oy+scale*426,center=base+(H/2-base)*inside
 const portrait=clamp((H/W-1.25)*1.4)
 let F=scale*(1130-(790-44*portrait)*inside),dist=1130*(1-ramp(.1,.46,p))+1130*ramp(.68,1,p)
 let track=.235+.38*ramp(.39,.714,p)
 let camY=-25*portrait*inside*(1-ramp(.4,.68,p))+(-270+521*track)*ramp(.1,.32,p)*(1-ramp(.79,1,p))
 let yaw=turn*(track-.1-ramp(.39,.714,p)*.4)-.8*(1-ramp(.08,.31,p))+(PI/2-turn*.115)*ramp(.81,1,p)
 let tilt=0,settled=1-inside
 function point(t,dy=0,dr=0){
 let a=t*turn-yaw,r=radius(t)+dr,x=sin(a)*r,z=cos(a)*r
 let y=-270+521*(t+(rise(t)-t)*settled)+dy-camY
 y-=settled*z*(y/1130+.176)
 return [x,y*cos(tilt)-z*sin(tilt),dist-z*cos(tilt)-y*sin(tilt)]
 }
 function emit(tri,id,light){
 if(gl){
  let a=lists[id],k=a.used
  for(let i=0;i<3;i++){
   const v=tri[i]
   a[k++]=v[0]*F*2/W;a[k++]=v[1]*F*2/H+v[2]*(1-2*center/H)
   a[k++]=v[2];a[k++]=v[3];a[k++]=v[4];a[k++]=light
  }
  a.used=k
 }
 else faces.push({tri,id,light,z:tri.reduce((n,a)=>n+a[2],0)})
 }
 const limit=arc[Math.floor(head*steps)]+(head*steps%1)*(arc[Math.min(steps,Math.floor(head*steps)+1)]-arc[Math.floor(head*steps)])
 const offset=(clock*.48)%period
 for(let origin=offset-period;origin<limit;origin+=period){
 for(const card of reel){
 const {id,width}=card,start=origin+card.start
 if(start>=limit)break
 if(start+width<=0)continue
 const first=Math.max(0,-start/width),last=Math.min(1,(limit-start)/width)
 if(first>=last)continue
 const mid=position(start+width*.5),reverse=cos(mid*turn-yaw)*dist<radius(mid)
 const n=gl?(inside>.1?9:5):Math.max(2,Math.ceil(2+inside*4+mid*2))
 let prev
 for(let j=0;j<=n;j++){
 const u=first+(last-first)*j/n,t=position(start+width*u)
 const texU=reverse?1-u:u
 let h=height(t)/2,top=[...point(t,h),texU,0],bottom=[...point(t,-h),texU,1]
 if(prev&&Math.min(top[2],bottom[2],prev[0][2],prev[1][2])>8){
 let light=.8+.23*cos(t*turn-yaw)+inside*.36
 emit([prev[0],prev[1],top],id,light);emit([bottom,top,prev[1]],id,light)
 }
 prev=[top,bottom]
 }
 }
 }
 if(!gl)drawBonnet((tri,id,light)=>emit(tri,images.length,light),mini?1:drop,tilt,dist,yaw,camY)
 if(gl){lists.forEach((list,i)=>{
 if(!list.used)return
 gl.bindTexture(gl.TEXTURE_2D,textures[i%images.length])
 if(i>=photos.length&&i<images.length&&images[i].readyState>=2){
  const k=i-photos.length,frame=images[i].getVideoPlaybackQuality?.().totalVideoFrames??Math.floor(images[i].currentTime*30)
  if(frame!==uploaded[k]){upload(images[i]);uploaded[k]=frame}
 }
 gl.bufferData(gl.ARRAY_BUFFER,list.subarray(0,list.used),gl.STREAM_DRAW);gl.drawArrays(gl.TRIANGLES,0,list.used/6)
 })
 if(mini||drop>0){
  const value=mini?1:drop,f=Math.min(1,value/.68),t=Math.max(0,value-.68)*5.5
  gl.uniform1i(hatMode,1)
  gl.uniform4f(flightParams,f,Math.exp(-2.2*t)*sin(8*t),Math.exp(-3.45*t)*sin(10*t),yaw)
  gl.uniform4f(projection,F*2/W,F*2/H,1-2*center/H,dist)
  gl.bindBuffer(gl.ARRAY_BUFFER,hatBuffer)
  gl.enableVertexAttribArray(weight)
  gl.vertexAttribPointer(weight,1,gl.FLOAT,false,28,24)
  for(const [name,n,start] of attributes)gl.vertexAttribPointer(name,n,gl.FLOAT,false,28,start)
  gl.drawElements(gl.TRIANGLES,bonnet.tris.length,gl.UNSIGNED_SHORT,0)
  gl.uniform1i(hatMode,0);gl.disableVertexAttribArray(weight)
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
  for(const [name,n,start] of attributes)gl.vertexAttribPointer(name,n,gl.FLOAT,false,24,start)
 }
 }
 else {movies.forEach((v,i)=>{if(v.readyState>=2)caches[i].drawImage(v,0,0,432,768)});faces.sort((a,b)=>b.z-a.z).forEach(({tri,id,light})=>{
 if(id===images.length){
 let [a,b,c]=tri
 ctx.beginPath();for(let [x,y,z] of tri)ctx.lineTo(W/2+x*F/z,center-y*F/z)
 ctx.closePath();ctx.fillStyle=ctx.strokeStyle='rgb('+[-a[3],a[4],a[5]].map(v=>Math.round(255*v)).join(',')+')'
 ctx.lineWidth=.68;ctx.fill();ctx.stroke();return
 }
 let im=id<photos.length?photos[id]:movies[id-photos.length].readyState>=2?caches[id-photos.length].canvas:posters[id-photos.length]
 let [[x,y,u,v],[X,Y,U,V],[a,b,r,s]]=tri.map(([x,y,z,u,v])=>[W/2+x*F/z,center-y*F/z,u,v])
 if(Math.min(x,X,a)>W||Math.max(x,X,a)<0||Math.min(y,Y,b)>H||Math.max(y,Y,b)<0)return
 let det=(U-u)*(s-v)-(V-v)*(r-u);if(!det)return
 ctx.save();ctx.beginPath()
 let mx=(x+X+a)/3,my=(y+Y+b)/3
 for(let [xx,yy] of [[x,y],[X,Y],[a,b]])ctx.lineTo(xx+Math.sign(xx-mx)*.6,yy+Math.sign(yy-my)*.6)
 ctx.closePath();ctx.clip()
 X-=x;Y-=y;a-=x;b-=y;U-=u;V-=v;r-=u;s-=v
 let A=(X*s-a*V)/det,B=(Y*s-b*V)/det,C=(a*U-X*r)/det,D=(b*U-Y*r)/det
 ctx.transform(A,B,C,D,x-A*u-C*v,y-B*u-D*v);ctx.drawImage(im,0,0,1,1)
 if(light<1){ctx.fillStyle='rgba(20,0,0,'+(1-light)+')';ctx.fillRect(0,0,1,1)}
 ctx.restore()
 })
 }
 // Composite the actual stage before the WebGL drawing buffer is released.
 if(mini||progress>.015&&inside<.18&&clock-lastPreview>.15){
  lastPreview=clock
  const sw=Math.min(W,H*224/252),sx=(W-sw)/2
  for(const layer of [decor,tree])preview.drawImage(layer,sx,0,sw,H,0,0,224,252)
 }
 if(mini){cover.drawImage(preview.canvas,0,0);return}
 // Particles follow the same camera as the curved photographs.
 gold.fillStyle='#d39c4f'
 for(let i=1;i<=(touch?1700:3000);i++){
 let t=(i*.61803399+clock*.003)%1
 if(t>head)continue
 let spread=i%6===0?65:10
 let [x,y,z]=point(t,-height(t)*.5-5+spread*sin(i*126.7+clock*.56),spread*cos(i*432.1))
 if(z<30||z>dist+50&&inside<.2)continue
 let size=Math.min(4,(touch?1.32:1)*F/z*(.24+i%8*.078))
 const px=W/2+x*F/z,py=center-y*F/z
 if(px< -4||px>W+4||py< -4||py>H+4)continue
 gold.globalAlpha=(.57+.4*sin(clock*1.6+i*37))*Math.min(1,(1-t)*28)
 gold.beginPath();gold.arc(px,py,size,0,PI*2);gold.fill()
 }
 gold.save()
 gold.fillStyle='#ffffff'
 for(let i=1;i<200;i++){
 let x=W*((i*.61803+.015*sin(clock*.32+i))%1),y=H*((i*.2844+clock*(.018+i%7*.004))%1)
 let r=scale*(.48+(i%13)**2*.012)
 gold.globalAlpha=(.66+.27*sin(clock+i))*(.5+.5*Math.min(1,Math.abs(x-W/2)/(230*scale)))
 gold.beginPath();gold.arc(x,y,r,0,2*PI);gold.fill()
 }
 gold.restore()
}
let orbTime=0
function animate(now){
 requestAnimationFrame(animate)
 orbs.paint(progress,Math.min(.06,(now-orbTime)/1000),paused);orbTime=now
 if(now-last<(progress===target&&drop%1===0?30:14)||progress===target&&drop===(progress>=.97?1:clamp((progress-.88)/.09)*.68)&&(paused||!progress))return
 let dt=Math.min(.065,(now-last)/1000);last=now
 if(!paused)clock+=dt
 progress+=Math.sign(target-progress)*Math.min(dt*(touch?.52:.32),Math.abs(target-progress)*(paused?1:1-Math.exp(-(touch?13:9)*dt)))
 if(Math.abs(progress-target)<.0001)progress=target
 let wanted=progress>=.97?1:clamp((progress-.88)/.09)*.68
 drop+=Math.sign(wanted-drop)*Math.min(Math.abs(wanted-drop),dt*.418)
 if(Math.abs(wanted-drop)<.0001)drop=wanted
 draw()
}
let journeyStarted=false
function beginJourney(){
 if(journeyStarted)return
 journeyStarted=true
 window.dispatchEvent(new Event('journeystart'))
}
function move(v){if(v>0)beginJourney();if(!paused)orbs.impulse(v);target=clamp(target+v);if(!paused)movies.forEach(m=>{if(m.paused)m.play().catch(()=>{})})}
let lastY,activeId,stamp,speed=0
window.onwheel=e=>move(e.deltaY*(e.deltaMode===1?24:e.deltaMode===2?700:1)/3900)
window.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 activeId=e.pointerId;lastY=e.clientY;stamp=e.timeStamp;speed=0
 tree.setPointerCapture(activeId)
}
window.onpointermove=e=>{
 if(e.pointerId!==activeId)return
 const dy=(lastY-e.clientY)/(innerHeight*2.7)
 if(dy*(target-progress)<0)target=progress
 speed=.4*speed+.6*dy/Math.max(8,e.timeStamp-stamp)
 move(dy);lastY=e.clientY;stamp=e.timeStamp
}
window.onpointerup=window.onpointercancel=e=>{
 if(e.pointerId!==activeId)return
 if(e.type==='pointerup'&&e.pointerType==='touch'&&!paused&&e.timeStamp-stamp<75)
  move(Math.max(-.105,Math.min(.105,speed*110)))
 activeId=null;speed=0
}
window.onkeydown=e=>{
 if(e.key==="Home"||e.key==="End"){if(e.key==="End")beginJourney();target=progress=e.key==="Home"?0:1;drop=0;draw()}
 if(['ArrowDown','ArrowUp','PageDown','PageUp'].includes(e.key))move(e.key.endsWith('Up')?-.1:.1)
 if(e.code==='Space'){paused=!paused;movies.forEach(v=>paused?v.pause():v.play().catch(()=>{}))}
}
let resizing
window.onresize=()=>{cancelAnimationFrame(resizing);resizing=requestAnimationFrame(resize)}
tree.addEventListener('webglcontextlost',e=>e.preventDefault())
tree.addEventListener('webglcontextrestored',()=>{attributes.length=0;uploaded.fill(-1);initGL();resize()})
Promise.all([wide,...photos,...posters].map(p=>p.decode())).then(()=>{initGL();ready=true;resize();requestAnimationFrame(animate)})
