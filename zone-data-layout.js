// Fit a transparent data readout wholly inside a convex planning unit.
// Three-variable linear program: maximize rectangle scale, subject to every edge.
function solve3(rows){
 const a=rows.map(r=>[...r]);
 for(let c=0;c<3;c++){
  let pivot=c;for(let i=c+1;i<3;i++)if(Math.abs(a[i][c])>Math.abs(a[pivot][c]))pivot=i;
  if(Math.abs(a[pivot][c])<1e-9)return null;[a[c],a[pivot]]=[a[pivot],a[c]];
  const d=a[c][c];for(let j=c;j<4;j++)a[c][j]/=d;
  for(let i=0;i<3;i++)if(i!==c){const f=a[i][c];for(let j=c;j<4;j++)a[i][j]-=f*a[c][j];}
 }
 return a.map(r=>r[3]);
}
function centroid(p){
 let area=0,x=0,y=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],d=a[0]*b[1]-b[0]*a[1];area+=d;x+=(a[0]+b[0])*d;y+=(a[1]+b[1])*d;}
 return [x/(3*area),y/(3*area)];
}
export function zoneDataLayout(polygon,speciesCount,{showCosts=true,maxScale=1.5,padding=6,columns=null,entryWidth=50,rowHeight=25}={}){
 if(!columns){
  const candidates=(speciesCount>2?[2,1,4]:speciesCount?[2,1]:[1]).map(c=>zoneDataLayout(polygon,speciesCount,{showCosts,maxScale,padding,columns:c,entryWidth,rowHeight}));
  return candidates.reduce((best,c)=>c.scale>best.scale+1e-6?c:best);
 }
 const width=columns===1?Math.max(60,entryWidth):columns*entryWidth,height=(showCosts?24:0)+Math.ceil(speciesCount/columns)*rowHeight,center=centroid(polygon);
 if(!speciesCount)center[1]-=60; // In the optional fauna view, put cost above inhabitants.
 const edges=polygon.map((a,i)=>{const b=polygon[(i+1)%polygon.length],dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy),nx=-dy/length,ny=dx/length;return [nx,ny,-(Math.abs(nx)*width/2+Math.abs(ny)*height/2),nx*a[0]+ny*a[1]+padding];});
 const constraints=[...edges,[0,0,-1,-maxScale],[0,0,1,0]];
 let scale=0;
 for(let i=0;i<constraints.length;i++)for(let j=i+1;j<constraints.length;j++)for(let k=j+1;k<constraints.length;k++){
  const v=solve3([constraints[i],constraints[j],constraints[k]]);
  if(v&&v[2]>scale&&constraints.every(r=>r[0]*v[0]+r[1]*v[1]+r[2]*v[2]>=r[3]-1e-6))scale=v[2];
 }
 scale*=.985;
 // Project the unit centroid into the feasible region for that rectangle size.
 let feasible=polygon.map(p=>[...p]);
 for(const [nx,ny,extent,b] of edges){
  const next=[],distance=p=>nx*p[0]+ny*p[1]+extent*scale-b;
  for(let i=0;i<feasible.length;i++){
   const a=feasible[i],c=feasible[(i+1)%feasible.length],da=distance(a),dc=distance(c);
   if(da>=0)next.push(a);
   if((da>=0)!==(dc>=0)){const t=da/(da-dc);next.push([a[0]+t*(c[0]-a[0]),a[1]+t*(c[1]-a[1])]);}
  }
  feasible=next;
 }
 let [x,y]=center;
 if(!edges.every(r=>r[0]*x+r[1]*y+r[2]*scale>=r[3]-1e-6)){
  let best=Infinity;
  for(let i=0;i<feasible.length;i++){
   const a=feasible[i],b=feasible[(i+1)%feasible.length],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((center[0]-a[0])*dx+(center[1]-a[1])*dy)/(dx*dx+dy*dy||1))),px=a[0]+t*dx,py=a[1]+t*dy,d=(px-center[0])**2+(py-center[1])**2;
   if(d<best){best=d;x=px;y=py;}
  }
 }
 return {x,y,scale,width,height,columns};
}
