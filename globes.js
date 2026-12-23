(()=>{
const canvas=document.getElementById('globes'),pen=canvas.getContext('2d')
const {sin,cos,PI,abs,pow,sqrt,max,min}=Math,T=2*PI
const buffer=(n)=>{let b=document.createElement('canvas');b.width=b.height=n;return b}
function crystal(n,view){
 let c=buffer(n),a=c.getContext('2d'),im=a.createImageData(n,n),d=im.data
 const smooth=x=>min(1,max(0,x))
 for(let i=0;i<n*n;i++){
 let x=2*(i%n+.5)/n-1,y=1-2*(Math.floor(i/n)+.5)/n,r=sqrt(x*x+y*y)
 if(r>=1)continue
 let z=sqrt(1-r*r),u=2*x*z,v=2*y*z,w=2*z*z-1
 let X=u*cos(view)-w*sin(view),Z=w*cos(view)+u*sin(view)
 let f=.04+.96*pow(1-z,5)
 // Sample the Cycles mirror probe in the reflected ray direction.
 let Y=v*.94-Z*.341,Q=Z*.94+v*.341
 let m=190/sqrt(max(.00001,2+2*Q))
 let j=4*((192-X*m|0)+384*(192-Y*m|0))
 let l=environment[j]/255
 let edge=pow(r,12),rim=pow(max(0,1-abs(r-.972)*62),2)
 let horizon=pow(max(0,1-abs(v+.28)*7),2)
 let dark=edge*(.55+.33*sin(9*x+6*y+view))+.21*horizon
 let alpha=min(.96,f+.06*edge+.26*dark+.49*rim+pow(l,3)*(.24+.53*r*r))
 let val=190+23*v-125*dark
 for(let k=0;k<3;k++)d[4*i+k]=min(255,val+k*4+(255-val)*l+rim*180)
 d[4*i+3]=255*alpha
 }
 a.putImageData(im,0,0);return c
}
const compact=matchMedia('(pointer:coarse)').matches||innerWidth<760
const pixelsPerBall=compact?224:384
const maps=new Map()
function reflection(v){
 let key=v<0?-1:1
 if(!maps.has(key))maps.set(key,crystal(pixelsPerBall,key*.11))
 return maps.get(key)
}
const screen=buffer(pixelsPerBall),gl=screen.getContext('webgl',{antialias:true,alpha:true})
let shader,environment
if(gl){
 shader=gl.createProgram()
 function attach(type,src){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
  gl.attachShader(shader,s)
 }
 attach(gl.VERTEX_SHADER,`attribute vec3 p; uniform vec2 angle;varying vec2 uv;
 void main(){
  vec3 v=p/30000.;
  uv=vec2(.5+v.x*.5,.5-v.y*.5);
  vec3 q=vec3(dot(v.xz,angle),v.y,dot(v.xz,vec2(-angle.y,angle.x)));
  float lens=1.054-.041*dot(q.xy,q.xy);
  gl_Position=vec4(q.xy*lens,-q.z,1.);
 }`)
 attach(gl.FRAGMENT_SHADER,`precision mediump float;varying vec2 uv;uniform sampler2D tex;
 void main(){vec4 c=texture2D(tex,uv);if(c.a<.08)discard;gl_FragColor=c;}`)
 gl.linkProgram(shader);gl.useProgram(shader);gl.enable(gl.DEPTH_TEST)
}
function scene(raw,photo,id){
 const count=new Uint32Array(raw,0,1)[0],xyz=new Int16Array(raw,4,3*count),indices=new Uint16Array(raw,4+6*count)
 const n=gl?pixelsPerBall:id<2?384:224,out=buffer(n),a=out.getContext('2d')
 let prev=99,vbo,ibo,tex,pixels,source,depth,verts
 if(gl){
  vbo=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,xyz,gl.STATIC_DRAW)
  ibo=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)
  tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,photo)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D)
 }else{
  let tmp=buffer(512).getContext('2d');tmp.drawImage(photo,0,0)
  source=new Uint32Array(tmp.getImageData(0,0,512,512).data.buffer)
  pixels=a.createImageData(n,n);depth=new Float32Array(n*n);verts=new Float32Array(xyz.length)
 }
 return yaw=>{
  if(abs(prev-yaw)<(compact?.019:.006))return out
  prev=yaw
  let c=cos(yaw),s=sin(yaw)
  if(gl){
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
   gl.bindTexture(gl.TEXTURE_2D,tex);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo)
   const pos=gl.getAttribLocation(shader,'p')
   gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,3,gl.SHORT,false,0,0)
   gl.uniform2f(gl.getUniformLocation(shader,'angle'),c,s)
   gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)
   a.clearRect(0,0,n,n);a.drawImage(screen,0,0,n,n)
  }else{
   const dest=new Uint32Array(pixels.data.buffer);dest.fill(0);depth.fill(-40000)
   for(let i=0;i<xyz.length;i+=3){
    let x=(c*xyz[i]+s*xyz[i+2])/30000,y=xyz[i+1]/30000,k=1.054-.041*(x*x+y*y)
    verts[i]=n*.5*(1+x*k);verts[i+1]=n*.5*(1-y*k);verts[i+2]=c*xyz[i+2]-s*xyz[i]
   }
   for(let j=0;j<indices.length;j+=3){
    let i=indices[j]*3,b=indices[j+1]*3,d=indices[j+2]*3
    let x=verts[i],y=verts[i+1],X=verts[b],Y=verts[b+1],U=verts[d],V=verts[d+1]
    let det=(X-x)*(V-y)-(Y-y)*(U-x)
    if(abs(det)<.001)continue
    for(let v=Math.ceil(min(y,Y,V));v<=max(y,Y,V);v++)for(let u=Math.ceil(min(x,X,U));u<=max(x,X,U);u++){
     let f=((u-x)*(V-y)-(v-y)*(U-x))/det,g=((X-x)*(v-y)-(Y-y)*(u-x))/det,h=1-f-g
     if(f<0||g<0||h<0)continue
     let z=verts[i+2]*h+verts[b+2]*f+verts[d+2]*g,p=v*n+u
     if(z<depth[p])continue
     let tx=256+(xyz[i]*h+xyz[b]*f+xyz[d]*g)*256/30000
     let ty=256-(xyz[i+1]*h+xyz[b+1]*f+xyz[d+1]*g)*256/30000
     let color=source[(ty|0)*512+(tx|0)]
     if(!color)continue
     dest[p]=color;depth[p]=z
    }
   }
   a.putImageData(pixels,0,0)
  }
  return out
 }
}
async function loadPhoto(name){
 let im=new Image;im.src='atelier/'+name+'.webp';await im.decode();return im
}
// Orthographic camera and lens match the Blender meshes and the globe shader.
function display(id,yaw,t){
 const motion=id===1,theta=motion?-.28:.27,tilt=Math.atan(motion?.232:.378)
 const w=motion?1.062:.95,h=motion?.584:.54,Y=motion?-.03:.241,Z=motion?.276:.058
 function project(X,H){
  const u=X*cos(theta)+Y*sin(theta),v=X*sin(theta)-Y*cos(theta)
  const l=H*cos(tilt)-v*sin(tilt),d=H*sin(tilt)+v*cos(tilt)
  const x=u*cos(yaw)+d*sin(yaw),k=1.054-.041*(x*x+l*l)
  return [x*k,-l*k]
 }
 let [x,y]=project(-w/2,Z+h/2),[u,v]=project(w/2,Z+h/2),[a,b]=project(-w/2,Z-h/2)
 pen.save();pen.transform((u-x)/320,(v-y)/320,(a-x)/180,(b-y)/180,x,y)
 pen.beginPath();pen.rect(0,0,320,180);pen.clip()
 const rect=(x,y,w,h,c)=>{pen.fillStyle=c;pen.fillRect(x,y,w,h)}
 const circle=(x,y,r,c)=>{pen.beginPath();pen.arc(x,y,r,0,T);pen.fillStyle=c;pen.fill()}
 const colors=['#aa80ff','#56ffe3','#ff648d','#ffcb59','#f5efff']
 rect(0,0,320,180,'#13162d')
 if(motion){
  const video=movies[2],frame=video.readyState>=2?video:posters[2]
  const p=video.duration?video.currentTime/video.duration:0
  if(frame.videoWidth||frame.naturalWidth){
   const w=frame.videoWidth||frame.naturalWidth,h=frame.videoHeight||frame.naturalHeight
   pen.drawImage(frame,0,h*.27,w,w*.41,0,0,320,131)
  }
  rect(0,131,320,49,'#171829')
  for(let j=0;j<4;j++){
   rect(8,136+j*11,9,7,'#ffcd54');rect(28+j*36,136+j*11,140,7,colors[j])
  }
  rect(23+p*286,131,4,49,'white');rect(19+p*286,131,12,6,'white')
 }else{
  pen.save();pen.beginPath();pen.rect(0,0,160,180);pen.clip()
  const lines=['const tree',' = draw();','let t = 0;','render(t);','for (let',' i of img)','  add(i);','// Noël','glow();','snow(t);','t += dt;','scroll();']
  pen.font='bold 22px monospace'
  let offset=t*1.65
  for(let j=0;j<7;j++){
   let k=(Math.floor(offset)+j)%lines.length,y=26+32*(j-offset%1)
   rect(5,y-13,12,6,colors[0])
   let x=21
   for(let token of lines[k].split(/(\w+)/)){
    pen.fillStyle=/^(const|for|let|function)$/.test(token)?colors[2]:/^\d+$/.test(token)?colors[3]:/^\w/.test(token)?colors[1]:colors[4]
    pen.fillText(token,x,y);x+=pen.measureText(token).width
   }
   if(j===4&&sin(7*t)>0)rect(x,y-22,5,24,colors[3])
  }
  pen.restore()
  pen.drawImage(preview.canvas,160,0,160,180)
  rect(158,0,3,180,'#7185be')
 }
 pen.restore()
}
function typingBeat(t){
 const elapsed=min(t%12.6,10.79),cycle=elapsed%3.6
 const step=Math.floor(cycle*9.43+.06*sin(cycle*11))
 return {pose:cycle>3.18?0:step%10,letters:min(6,Math.floor(step/5)),row:Math.floor(elapsed/3.6)}
}
function wishlist(yaw,t){
 // Project the four corners using the same camera as the Blender model.
 function corner(v,h){
  const u=-.0045
  const x=.39+u*cos(.61)-v*sin(.61),y=-.28+u*sin(.61)+v*cos(.61)
  const a=x*cos(.36)-y*sin(.36),b=-x*sin(.36)-y*cos(.36)
  const c=(h-.21*b)/Math.hypot(1,.21),d=(.21*h+b)/Math.hypot(1,.21)
  const X=a*cos(yaw)+d*sin(yaw),k=1.054-.041*(X*X+c*c)
  return [X*k,-c*k]
 }
 const [x,y]=corner(.469,.52),[r,s]=corner(.003,.52),[a,b]=corner(.469,.209)
 const {row,letters}=typingBeat(t)
 const names=['Robot','Vélo','Ballon']
 pen.save();pen.transform((r-x)/240,(s-y)/240,(a-x)/189,(b-y)/189,x,y)
 pen.fillStyle='#fffae5';pen.fillRect(0,0,240,189)
 pen.fillStyle='#094839';pen.fillRect(0,0,240,47)
 pen.fillStyle='#fff5cf';pen.font='bold 34px sans-serif';pen.fillText('CADEAUX',28,36)
 pen.font='bold 42px sans-serif'
 for(let i=0;i<3;i++){
  const name=names[i],shown=i<row?name:i===row?name.slice(0,letters):'',Y=86+i*45
  pen.fillStyle='#e2d6ba';pen.fillRect(14,Y+5,211,2)
  pen.fillStyle='#163830';pen.fillText(shown,56,Y)
  if(shown===name){
   pen.strokeStyle='#bd1535';pen.lineWidth=9;pen.lineCap='round'
   pen.beginPath();pen.moveTo(15,Y-15);pen.lineTo(24,Y-5);pen.lineTo(42,Y-30);pen.stroke()
  }else if(i===row&&sin(t*10)>-.35){
   pen.fillStyle='#c01c31';pen.fillRect(59+pen.measureText(shown).width,Y-32,6,34)
  }
 }
 pen.restore()
}
function present(lid,yaw,t){
 const beat=t%7.5
 const ease=x=>.5-.5*cos(PI*min(1,max(0,x)))
 const lift=ease((beat-.7)/1.85)*(1-ease((beat-4.45)/1.95))
 const power=sqrt(lift)*(.95+.05*sin(5*t))
 function gleam(x,y,w,h,alpha){
  pen.save();pen.translate(x,y);pen.scale(w,h);pen.globalAlpha=alpha
  let g=pen.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,'#ffffe8');g.addColorStop(.24,'#ffe381');g.addColorStop(.59,'#ffb22285');g.addColorStop(1,'#ff980000')
  pen.fillStyle=g;pen.fillRect(-1,-1,2,2);pen.restore()
 }
 if(power){
  gleam(0,-.17,.82,.6,power*.76)
  gleam(0,-.135,.51,.133,power)
 }
 pen.save()
 pen.translate(lift*(.046+.015*sin(t*3)),-lift*(.395+.012*sin(t*4)))
 pen.rotate(lift*(-.104+.028*sin(2*t)))
 pen.drawImage(lid(yaw+.053*lift),-1,-1,2,2);pen.restore()
 if(!power)return
 gleam(0,-.11-lift*.27,.49,.135,power*.4)
 for(let i=0;i<34;i++){
  const age=(t*(.45+.12*cos(3*i))+i*.618)%1
  const side=i%2?1:-1
  let x=side*(.21*sin(i*7)+age*(.49+.15*cos(i*13)))+.055*sin(i+t*4)
  let y=-.12-age*(.42+.32*cos(i*11))+.046*sin(i+6*age)
  let a=power*sin(PI*age)*(.74+.26*sin(t*8+i))
  let r=.012+.01*(1+sin(i*53))*.5
  gleam(x,y,3*r,3*r,a*.72)
  pen.save();pen.globalAlpha=a;pen.fillStyle='#fffcde'
  pen.beginPath();pen.arc(x,y,r,0,T);pen.fill()
  if(i%5===0){pen.fillRect(x-.006,y-.046,.012,.092);pen.fillRect(x-.035,y-.006,.07,.012)}
  pen.restore()
 }
}
let time=0,lastTick=-1
const typing=[]
const globes=[0,1,2,3].map(id=>({vel:0,angle:0}))
const loaded=Promise.all(globes.map(async(ball,id)=>{
 let [raw,im]=await Promise.all([fetch('atelier/'+id+'.bin').then(r=>r.arrayBuffer()),loadPhoto(id)])
 if(id===0){
  const [mesh,wrap]=await Promise.all([fetch('atelier/5.bin').then(r=>r.arrayBuffer()),loadPhoto(5)])
  ball.sack=scene(mesh,wrap,id)
 }
 if(id===2){
  const [lid,wrap]=await Promise.all([fetch('atelier/lid.bin').then(r=>r.arrayBuffer()),loadPhoto('lid')])
  ball.lid=scene(lid,wrap,id)
 }
 ball.render=scene(raw,im,id)
 if(id===0){
  typing[0]=ball.render
  ;(async()=>{
   for(let j=1;j<10;j++){
    const [mesh,img]=await Promise.all([fetch('atelier/type'+j+'.bin').then(r=>r.arrayBuffer()),loadPhoto('type'+j)])
    typing[j]=scene(mesh,img,0)
   }
  })().catch(console.warn)
 }
}).concat(loadPhoto('studio').then(im=>{
 let a=buffer(384).getContext('2d');a.drawImage(im,0,0);environment=a.getImageData(0,0,384,384).data
}))).then(()=>{dirty=true;paint(previous,0,true)})
let previous=0,dirty=true
function paint(p,dt,paused){
 let w=canvas.width,h=canvas.height,mobile=w/h<1.17
 let approach=min(1,max(0,(p-.15)/.246),max(0,(.875-p)/.13))
 approach=approach*approach*(3-2*approach)
 let delta=p-previous;previous=p
 if(!paused)time+=dt
 const tick=Math.floor(time*30)
 if(approach===1&&!dirty&&canvas.dataset.empty)return
 if(delta||approach<1&&tick!==lastTick)dirty=true
 lastTick=tick
 if(!dirty||!environment||globes.some(g=>!g.render))return
 dirty=false
 if(approach===1){if(!canvas.dataset.empty)pen.clearRect(0,0,w,h);canvas.dataset.empty="1";return}
 delete canvas.dataset.empty
 pen.clearRect(0,0,w,h)
 for(let i=0;i<4;i++){
 let ball=globes[i],side=i%2?1:-1,big=i<2
 let step=min(.06,dt),frequency=big?3.7+.35*i:5.2+.22*i
 ball.vel+=paused?0:delta*(big?2.1:2.55)*(i===0||i===3?1:-1)
 ball.vel-=step*frequency**2*ball.angle
 ball.vel=min(.32,max(-.32,ball.vel*Math.exp(-2.04*step)))
 ball.angle=min(.057,max(-.057,ball.angle+ball.vel*step))
 if(abs(ball.angle)+abs(ball.vel)>.0005)dirty=true
 let q=1+approach*.24
 let r=mobile?min(w*(big?.098:.058),h*(big?.098:.055)):min(h*(big?.159:.087),w*(big?.111:.061))
 let y=(mobile?(big?.218:.098):(big?.522:.237))*h
 let x=w/2+side*((mobile?(big?.375:.227):(big?.322:.419))*w+approach*(.35*w))
 if(x+r*q+h*.03<0||x-r*q-h*.03>w)continue
 // Each ribbon has a slow independent drift in addition to the scroll impulse.
 const drift=(big?.022:.032)*(sin(time*(.82+.061*i)+i*2.15)+.15*sin(time*.41+i))
 const swing=ball.angle+(paused?0:drift)
 pen.save();pen.translate(x,-.045*h);pen.rotate(swing)
 pen.translate(0,y+.045*h);pen.scale(r*q,r*q)
 let satin=pen.createLinearGradient(-.101,0,.101,0)
 ;['#062f23','#197358','#074734','#023726','#126348'].forEach((col,j)=>satin.addColorStop(j*.25,col))
 pen.fillStyle=satin;pen.fillRect(-.097,-15,.194,13.78)
 pen.beginPath();pen.arc(0,-1.22,.097,0,PI);pen.fill()
 pen.strokeStyle='#a67629';pen.lineWidth=.016;pen.beginPath();pen.ellipse(0,-1.13,.052,.082,0,0,T);pen.stroke()
 let brass=pen.createLinearGradient(-.15,0,.15,0)
 ;['#8d531b','#f4be5c','#fff0b8','#a36522','#edb555','#7e4914'].forEach((c,j)=>brass.addColorStop(j*.2,c))
 pen.fillStyle=brass;pen.fillRect(-.143,-1.075,.286,.114)
 for(let j=-5;j<=5;j++){pen.fillStyle='#77420988';pen.fillRect(j*.024,-1.066,.007,.102)}
 pen.save();pen.beginPath();pen.arc(0,0,1,0,T);pen.clip()
 let back=pen.createRadialGradient(-.18,-.21,.2,0,0,1)
 back.addColorStop(0,'#ffffff25');back.addColorStop(.85,'#bcc6cc55');back.addColorStop(1,'#65544699')
 pen.fillStyle=back;pen.fillRect(-1,-1,2,2)
 let yaw=sin(p*3.14)*side*.081+swing*1.22
 let render=ball.render
 if(i===0&&typing.length===10){
  const {pose}=typingBeat(time)
  render=typing[pose]
 }
 pen.drawImage(render(yaw),-1,-1,2,2)
 if(i===0)wishlist(yaw,time)
 if(i===0)pen.drawImage(ball.sack(yaw),-1,-1,2,2)
 if(i===2)present(ball.lid,yaw,time)
 if(i===1||i===3)display(i,yaw,time)
 pen.drawImage(reflection(side*.105+swing*2.25+side*approach*.13),-1,-1,2,2)
 pen.restore();pen.restore()
 }
}
window.orbs={impulse(amount){
 for(let i=0;i<4;i++)globes[i].vel+=min(.085,max(-.085,amount*1.65))*(i===0||i===3?1:-1)
 dirty=true
},resize(w,h){canvas.width=w;canvas.height=h;dirty=true},paint}
})()
