// Swept cloth, rolled cuff and trailing pompon. Local Y is up.
function santaMesh(){
 const verts=[],tris=[],tau=Math.PI*2,{sin,cos}=Math
 let state=17
 const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 function surface(n,m,sample,fur=false){
  const first=verts.length
  for(let i=0;i<=m;i++)for(let j=0;j<n;j++){
   let u=tau*j/n,v=i/m
   const [x,y,z,nx,ny,nz,w]=sample(u,v)
   let len=Math.hypot(nx,ny,nz)||1
   let light=Math.max(0,(-.58*nx+.72*ny+.38*nz)/len)
   const rim=(1-Math.abs(nz/len))**3
   const k=fur?.76+.26*light+.07*rim+rand()*.082:.53+.59*light+.2*rim+.055*sin(u*9+v*5)
   const colour=fur?[k,k*.953,k*.874]:[k*.92,.018+k*k*.08+rim*.09,.046+k*k*.092+rim*.06]
   let idx=verts.length
   verts.push([x,y,z,w,...colour])
   if(i){
    const next=first+i*n+(j+1)%n
    tris.push(idx-n,idx,next,next,next-n,idx-n)
   }
  }
  if(fur)for(let i=0;i<1400;i++){
   let u=rand()*tau,v=rand()
   const [x,y,z,nx,ny,nz,w]=sample(u,v)
   let l=rand()*2.2+.8,k=.8+rand()*.2+.11*ny
   const a=verts.length
   for(let p of [[x-.48,y,z],[x+.48,y+.4,z+.2],[x+nx*l+rand()-.5,y+ny*l+.8,z+nz*l]])verts.push([...p,w,k,k*.95,k*.89])
   tris.push(a,a+1,a+2)
  }
 }
 const knots=[[0,0,0,55],[0,16,0,54],[2,32,1,47],[6,47,2,38],[14,60,4,27],[26,68,6,20],[40,70,8,15],[53,63,12,11],[61,49,17,7],[64,37,21,3]]
 function path(v){
  let s=Math.max(0,Math.min(.999999,v))*(knots.length-1),i=Math.floor(s),t=s-i
  return knots[i].map((b,j)=>{
   let a=knots[Math.max(0,i-1)][j],c=knots[i+1][j],d=knots[Math.min(knots.length-1,i+2)][j]
   return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*b-a-3*c+d)))
  })
 }
 function cloth(u,v){
  let [x,y,z,r]=path(v),a=path(v-.002),b=path(v+.002),theta=Math.atan2(b[0]-a[0],b[1]-a[1])
  r*=1+.04*cos(7*u+v*6)+.025*sin(4*u-8*v)+.035*sin(26*v+3*sin(u*2))
  return [x+r*cos(u)*cos(theta),y-r*cos(u)*sin(theta),z+.9*r*sin(u)]
 }
 surface(68,44,(u,v)=>{
  let p=cloth(u,v),a=cloth(u+.004,v).map((x,i)=>x-p[i]),b=cloth(u,v+.0007).map((x,i)=>x-p[i])
  return [...p,b[1]*a[2]-b[2]*a[1],b[2]*a[0]-b[0]*a[2],b[0]*a[1]-b[1]*a[0],v**5]
 })
 surface(87,19,(u,v)=>{
  let a=v*tau,r=53+9*cos(a)+rand()*1.25
  return [r*cos(u),3+14*sin(a)+1.2*sin(5*u)+rand(),r*.9*sin(u),cos(u)*cos(a),sin(a),sin(u)*cos(a),0]
 },true)
 surface(36,20,(u,v)=>{
  let a=3.141593*(v-.5),r=15+rand()*1.6,x=cos(u)*cos(a),y=sin(a),z=sin(u)*cos(a)
  return [64+r*x,33+r*y,22+r*z,x,y,z,1]
 },true)
 return {verts,tris}
}
const bonnet=santaMesh()
function drawBonnet(emit,drop,tilt,dist,yaw,camY){
 if(drop<=0)return
 let flight=Math.min(1,drop/.68),t=Math.max(0,drop-.68)*5.5
 let spring=Math.exp(-3.45*t)*Math.sin(10*t)
 let swing=Math.exp(-2.2*t)*Math.sin(8*t)
 let h=128*(1-flight*flight*(2.68-1.68*flight))-7*spring
 let roll=.08+.27*(1-flight)+.09*swing
 let angle=yaw-1.57+.72*(1-flight)+.11*swing
 let {cos,sin}=Math
 const vertices=bonnet.verts.map(([a,b,c,w,r,g,blue])=>{
  a+=w*(swing*7+6*(1-flight));b+=w*(9*sin(Math.PI*flight)-11*swing)
  b*=1-.16*spring
  let X=a*cos(angle)-c*sin(angle),Z=c*cos(angle)+a*sin(angle)
  let x=X*cos(roll)-b*sin(roll)+21*(1-flight)
  let y=232+h+X*sin(roll)+b*cos(roll)-camY
  return [x,y*cos(tilt)-Z*sin(tilt),dist-Z*cos(tilt)-y*sin(tilt),-r,g,blue]
 })
 for(let j=0;j<bonnet.tris.length;j+=3){
  let a=vertices[bonnet.tris[j]],b=vertices[bonnet.tris[j+1]],c=vertices[bonnet.tris[j+2]]
  emit([a,b,c],8,1)
 }
}
