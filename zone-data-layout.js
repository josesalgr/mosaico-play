// Place readable labels across the map surface, keeping them close to their units.
// Rectangular minimum-cost assignment makes the same labels stable across renders.
function assign(cost){
 const n=cost.length,m=cost[0]?.length??0,u=Array(n+1).fill(0),v=Array(m+1).fill(0),p=Array(m+1).fill(0),way=Array(m+1).fill(0);
 for(let i=1;i<=n;i++){
  p[0]=i;let j0=0;const min=Array(m+1).fill(Infinity),used=Array(m+1).fill(false);
  do{used[j0]=true;const i0=p[j0];let delta=Infinity,j1=0;
   for(let j=1;j<=m;j++)if(!used[j]){const value=cost[i0-1][j-1]-u[i0]-v[j];if(value<min[j]){min[j]=value;way[j]=j0;}if(min[j]<delta){delta=min[j];j1=j;}}
   for(let j=0;j<=m;j++)if(used[j]){u[p[j]]+=delta;v[j]-=delta;}else min[j]-=delta;j0=j1;
  }while(p[j0]!==0);
  do{const j1=way[j0];p[j0]=p[j1];j0=j1;}while(j0!==0);
 }
 const result=Array(n);for(let j=1;j<=m;j++)if(p[j])result[p[j]-1]=j-1;return result;
}
export function zoneDataLayout(anchors,width,height,speciesCount){
 if(!anchors.length||width<1||height<1)return {cards:[],width:0,height:0,scale:1};
 const padding=5,baseW=speciesCount>2?90:112,baseH=speciesCount>2?64:50;
 let scale=1,cols=0,rows=0,w,h,gap;
 for(let attempt=0;attempt<80;attempt++){
  w=baseW*scale;h=baseH*scale;gap=6*scale;
  cols=Math.max(0,Math.floor((width-2*padding+gap)/(w+gap)));rows=Math.max(0,Math.floor((height-2*padding+gap)/(h+gap)));
  if(cols*rows>=anchors.length)break;scale*=.94;
 }
 if(!cols||!rows)return {cards:[],width:0,height:0,scale};
 const slots=[],left=(width-cols*w-(cols-1)*gap)/2,top=(height-rows*h-(rows-1)*gap)/2;
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)slots.push({x:left+x*(w+gap),y:top+y*(h+gap)});
 const assignment=assign(anchors.map(a=>slots.map(s=>(a.x-s.x-w/2)**2+(a.y-s.y-h/2)**2)));
 const cards=anchors.map((a,i)=>({...a,...slots[assignment[i]],anchorX:a.x,anchorY:a.y}));
 // Let labels approach their geographic anchors without creating overlaps.
 for(let iteration=0;iteration<36;iteration++)for(let i=0;i<cards.length;i++){
  const c=cards[i],dx=(c.anchorX-w/2-c.x)*.35,dy=(c.anchorY-h/2-c.y)*.35;
  for(const [mx,my] of [[dx,dy],[dx,0],[0,dy]]){
   const x=c.x+mx,y=c.y+my;if(x<padding||y<padding||x+w>width-padding||y+h>height-padding)continue;
   if(cards.some((b,j)=>j!==i&&x<b.x+w+2&&x+w+2>b.x&&y<b.y+h+2&&y+h+2>b.y))continue;
   c.x=x;c.y=y;break;
  }
 }
 return {scale,width:w,height:h,cards};
}
