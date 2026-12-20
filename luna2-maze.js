(function(root){
 'use strict';
 const CELL=16, TILE_COLS=210, TILE_ROWS=262;
 const EXPLORATION_SCALE=3;
 const ROOM_W=TILE_COLS*CELL, ROOM_H=TILE_ROWS*CELL, cols=TILE_COLS*2, rows=TILE_ROWS*2;
 const width=cols*CELL,height=rows*CELL;
 // The background team's open PNGs share centered 144px ports.
 const definitions=[
  {id:'grid',name:'多層区画',color:'#91b9c8',ends:[170,965,1220,180]},
  {id:'ring',name:'環状回廊',color:'#83cbd0',ends:[155,970,1260,155]},
  {id:'towers',name:'左右の双塔',color:'#a5acda',ends:[315,955,1195,158]},
  {id:'hangars',name:'段違い格納庫',color:'#d1aa7e',ends:[170,970,1230,155]}
 ];
 const tileIds=definitions.map(tile=>tile.id), tiles=new Map();
 const connections=[[0,1],[0,2],[1,3],[2,3]];
 function shuffle(values,random){
  const copy=values.slice();
  for(let i=copy.length-1;i>0;i--){
   const j=Math.floor(random()*(i+1));
   [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
 }
 function prepareTile(id,pixels){
  const definition=definitions.find(tile=>tile.id===id);
  if(!definition||pixels.length!==TILE_COLS*TILE_ROWS*4)throw Error('Invalid Luna2 tile '+id);
  const raw=new Uint8Array(TILE_COLS*TILE_ROWS);
  for(let i=0;i<raw.length;i++){
   const offset=i*4,r=pixels[offset],g=pixels[offset+1],b=pixels[offset+2];
   raw[i]=r>37&&(r+g+b)/3>65?1:0;
  }
  // Close small gaps from railings and dark furniture in the painted floors.
  const expanded=raw.slice(), mask=raw.slice();
  for(let y=1;y<TILE_ROWS-1;y++)for(let x=1;x<TILE_COLS-1;x++){
   const i=y*TILE_COLS+x;
   if(raw[i-1]||raw[i+1]||raw[i-TILE_COLS]||raw[i+TILE_COLS])expanded[i]=1;
  }
  for(let y=1;y<TILE_ROWS-1;y++)for(let x=1;x<TILE_COLS-1;x++){
   const i=y*TILE_COLS+x;
   mask[i]=expanded[i]&&expanded[i-1]&&expanded[i+1]&&expanded[i-TILE_COLS]&&expanded[i+TILE_COLS]?1:0;
  }
  const [north,east,south,west]=definition.ends;
  for(let y=0;y<TILE_ROWS;y++)for(let x=0;x<TILE_COLS;x++){
   const artX=(x+.5)*1122/TILE_COLS,artY=(y+.5)*1402/TILE_ROWS;
   const vertical=Math.abs(artX-561)<72&&(artY<north+18||artY>south-18);
   const horizontal=Math.abs(artY-701)<72&&(artX<west+18||artX>east-18);
   const i=y*TILE_COLS+x;
   if(vertical||horizontal)mask[i]=1;
   else if(x<2||x>=TILE_COLS-2||y<2||y>=TILE_ROWS-2)mask[i]=0;
  }
  tiles.set(id,mask);
 }
 function walkable(shots,gridCols=cols,gridRows=rows){
  const free=new Uint8Array(shots.length);
  for(let y=2;y<gridRows-2;y++)for(let x=2;x<gridCols-2;x++){
   const i=y*gridCols+x;
   if(!shots[i])continue;
   let open=true;
   for(let dy=-2;open&&dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
    if(!shots[i+dy*gridCols+dx]){open=false;break;}
   }
   if(open)free[i]=1;
  }
  return free;
 }
 const point=i=>[(i%cols+.5)*CELL,(Math.floor(i/cols)+.5)*CELL];
 function flood(free,first){
  const parents=new Int32Array(free.length).fill(-1),queue=new Int32Array(free.length);
  let count=1;
  queue[0]=first;parents[first]=first;
  for(let i=0;i<count;i++){
   const current=queue[i];
   for(const next of [current-1,current+1,current-cols,current+cols]){
    if(free[next]&&parents[next]<0){parents[next]=current;queue[count++]=next;}
   }
  }
  return parents;
 }
 function closestCell(free,x,y){
  let best=-1,dist=Infinity;
  for(let i=0;i<free.length;i++){
   if(!free[i])continue;
   const [cx,cy]=point(i),d=(x-cx)**2+(y-cy)**2;
   if(d<dist){best=i;dist=d;}
  }
  if(best<0)throw Error('ルナ2の出入口を配置できませんでした。');
  return best;
 }
 function placeSupplies(free,rooms,start,goal,route,random){
  const result=[],lifeCandidates=[];
  const routeSamples=route.filter((_,i)=>i%8===0);
  for(const room of rooms){
   const positions=[];
   for(let y=8;y<TILE_ROWS-8;y+=5)for(let x=8;x<TILE_COLS-8;x+=5){
    const gx=room.x/CELL+x,gy=room.y/CELL+y;
    if(!free[gy*cols+gx])continue;
    const [px,py]=point(gy*cols+gx);
    if(Math.hypot(px-start[0],py-start[1])<200||Math.hypot(px-goal[0],py-goal[1])<200)continue;
    positions.push({x:px,y:py});
   }
   const chosen=[];
   for(const p of shuffle(positions,random)){
    if(chosen.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<370))continue;
    chosen.push({...p,value:chosen.length<3?3:chosen.length<8?2:1});
    if(chosen.length===14)break;
   }
   result.push(...chosen);
   let best=null,bestScore=-Infinity;
   for(const p of positions){
    if(chosen.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<100))continue;
    const distance=routeSamples.reduce((min,[x,y])=>Math.min(min,Math.hypot(x-p.x,y-p.y)),Infinity);
    if(distance<150)continue;
    const col=Math.floor(p.x/CELL),row=Math.floor(p.y/CELL);
    let walls=0;
    for(const [dx,dy] of [[-6,0],[6,0],[0,-6],[0,6],[-4,-4],[4,-4],[-4,4],[4,4]]){
     if(!free[(row+dy)*cols+col+dx])walls++;
    }
    const score=walls*250+Math.min(distance,900);
    if(score>bestScore){best={...p,kind:'life'};bestScore=score;}
   }
   if(best)lifeCandidates.push({item:best,score:bestScore});
  }
  lifeCandidates.sort((a,b)=>b.score-a.score);
  result.push(...lifeCandidates.slice(0,2).map(({item})=>item));
  return result;
 }
 function create(random=Math.random,previous=''){
  if(tiles.size!==definitions.length)throw Error('ルナ2の背景がまだ読み込まれていません。');
  const order=shuffle(definitions,random);
  const signatureOf=()=>order.map(tile=>tile.id).join(',');
  if(signatureOf()===previous)order.push(order.shift());
  const rooms=order.map((theme,id)=>({id,x:id%2*ROOM_W,y:Math.floor(id/2)*ROOM_H,theme}));
  const shots=new Uint8Array(cols*rows);
  for(const room of rooms){
   const mask=tiles.get(room.theme.id),originX=room.x/CELL,originY=room.y/CELL;
   for(let y=0;y<TILE_ROWS;y++)shots.set(mask.subarray(y*TILE_COLS,(y+1)*TILE_COLS),(originY+y)*cols+originX);
  }
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   if(x<3||x>=cols-3||y<3||y>=rows-3)shots[y*cols+x]=0;
  }
  const free=walkable(shots);
  const first=closestCell(free,ROOM_W*.26,ROOM_H*.10);
  const last=closestCell(free,ROOM_W*1.65,ROOM_H*1.91);
  const parents=flood(free,first);
  if(parents[last]<0)throw Error('ルナ2の最深部へつながる経路がありません。');
  const portCells=[
   Math.floor(TILE_ROWS/2)*cols+TILE_COLS,
   (TILE_ROWS+Math.floor(TILE_ROWS/2))*cols+TILE_COLS,
   TILE_ROWS*cols+Math.floor(TILE_COLS/2),
   TILE_ROWS*cols+TILE_COLS+Math.floor(TILE_COLS/2)
  ];
  if(portCells.some(i=>parents[i]<0))throw Error('ルナ2の区画間通路が接続されていません。');
  for(let i=0;i<free.length;i++)if(parents[i]<0)free[i]=0;
  const route=[];
  for(let i=last;;i=parents[i]){
   route.push(point(i));
   if(i===first)break;
  }
  route.reverse();
  const start=point(first),goal=point(last);
  const supplies=placeSupplies(free,rooms,start,goal,route,random);
  const expandedCols=cols*EXPLORATION_SCALE;
  const expandedRows=rows*EXPLORATION_SCALE;
  const expandedShots=new Uint8Array(expandedCols*expandedRows);
  const expandedRow=new Uint8Array(expandedCols);
  for(let y=0;y<rows;y++){
   for(let x=0;x<cols;x++){
    expandedRow.fill(shots[y*cols+x],x*EXPLORATION_SCALE,(x+1)*EXPLORATION_SCALE);
   }
   for(let repeat=0;repeat<EXPLORATION_SCALE;repeat++){
    expandedShots.set(expandedRow,(y*EXPLORATION_SCALE+repeat)*expandedCols);
   }
  }
  const expandedFree=walkable(expandedShots,expandedCols,expandedRows);
  const expandPoint=([x,y])=>[x*EXPLORATION_SCALE,y*EXPLORATION_SCALE];
  return {
   nav:{cell:CELL,cols:expandedCols,width:width*EXPLORATION_SCALE,
    height:height*EXPLORATION_SCALE,start:expandPoint(start),goal:expandPoint(goal),
    route:route.map(expandPoint),free:expandedFree,shots:expandedShots},
   rooms:rooms.map(room=>({...room,x:room.x*EXPLORATION_SCALE,y:room.y*EXPLORATION_SCALE})),
   connections,signature:signatureOf(),
   supplies:supplies.map(supply=>({...supply,x:supply.x*EXPLORATION_SCALE,y:supply.y*EXPLORATION_SCALE}))
  };
 }
 function createSideScroll(random=Math.random,previous=''){
  const roomWidth=2400,roomHeight=768,columns=6,lanes=3;
  const w=roomWidth*columns,h=roomHeight*lanes,nc=w/CELL,nr=h/CELL;
  const shots=new Uint8Array(nc*nr),solids=[];
  const shafts=[];
  for(let x=1056;x<w-1400;x+=1600)shafts.push({x,w:512});
  shafts.push({x:w-1440,w:1344});
  const inShaft=x=>shafts.some(s=>x>=s.x&&x<s.x+s.w);
  for(let y=0;y<nr;y++)for(let x=0;x<nc;x++){
   const px=(x+.5)*CELL,py=(y+.5)*CELL,local=py%roomHeight;
   shots[y*nc+x]=px>=48&&px<w-48&&py>=64&&py<h-64&&
    (local>=64&&local<704||inShaft(px))?1:0;
  }
  // These slabs are the actual collision surfaces, matching the visible deck edges.
  solids.push({x:0,y:0,w,h:64},{x:0,y:h-64,w,h:64});
  for(let lane=0;lane<lanes-1;lane++){
   let x=0;for(const shaft of shafts){if(shaft.x>x)solids.push({x,y:lane*roomHeight+704,w:shaft.x-x,h:128});x=shaft.x+shaft.w;}
   if(x<w)solids.push({x,y:lane*roomHeight+704,w:w-x,h:128});
  }
  const free=walkable(shots,nc,nr),order=shuffle(definitions,random);
  if(order.map(t=>t.id).join(',')===previous)order.push(order.shift());
  const rooms=[];
  for(let row=0;row<lanes;row++)for(let col=0;col<columns;col++)rooms.push({id:rooms.length,
   x:col*roomWidth,y:row*roomHeight,theme:order[(col+row)%order.length]});
  const containers=[],supplies=[];
  for(let lane=0;lane<lanes;lane++)for(let col=0;col<columns;col++){
   for(let i=0;i<3;i++){
    const x=col*roomWidth+480+i*640,y=lane*roomHeight+664;
    if(!inShaft(x))containers.push({x,y,floor:lane*roomHeight+704});
    if(i===1)containers.push({x:x+160,y:lane*roomHeight+340,floor:lane*roomHeight+380,air:true});
    supplies.push({x:x+150,y:lane*roomHeight+(i===1?340:640),value:lane===1?2:3});
   }
  }
  for(const lane of [0,2])supplies.push({x:roomWidth*(lane===0?2:4)+880,y:lane*roomHeight+144,kind:'life'});
  const start=[280,roomHeight+600],goal=[w-480,roomHeight+600],route=[];
  for(let x=start[0];x<=goal[0];x+=CELL)route.push([x,start[1]]);
  route.push(goal);
  return {sideScroll:true,scrollSpeed:68,roomWidth,roomHeight,columns,lanes,solids,shafts,containers,
   nav:{cell:CELL,cols:nc,width:w,height:h,start,goal,route,free,shots},rooms,
   connections:[],signature:order.map(t=>t.id).join(','),supplies};
 }
 function drawSideScroll(ctx,map,camera,W,H,art){
  ctx.fillStyle='#102333';ctx.fillRect(0,0,W,H);
  for(const room of map.rooms){
   const x=room.x-camera.x,y=room.y-camera.y;
   if(x>W||x+map.roomWidth<0||y>H||y+map.roomHeight<0)continue;
   const im=art?.[room.theme.id];
   if(im){ctx.save();ctx.globalAlpha=.48;ctx.drawImage(im,x,y,map.roomWidth,map.roomHeight);ctx.restore();}
   ctx.fillStyle='#0a192b70';ctx.fillRect(x,y,map.roomWidth,map.roomHeight);
   // Narrow ribs and maintenance lights keep the large distant wall readable.
   for(let local=0;local<map.roomWidth;local+=400){
    ctx.fillStyle='#9cb8c41d';ctx.fillRect(x+local,y,9,map.roomHeight);
    ctx.fillStyle='#a3d7de70';ctx.fillRect(x+local+42,y+120,140,5);
   }
  }
  for(const slab of map.solids){
   const x=slab.x-camera.x,y=slab.y-camera.y;
   if(x>W||x+slab.w<0||y>H||y+slab.h<0)continue;
   ctx.fillStyle='#0b121c';ctx.fillRect(x,y,slab.w,slab.h);
   ctx.fillStyle='#334956';ctx.fillRect(x,y+8,slab.w,slab.h-16);
   ctx.fillStyle='#9db3b9';ctx.fillRect(x,y,slab.w,4);ctx.fillRect(x,y+slab.h-4,slab.w,4);
   ctx.fillStyle='#e7b95f';
   for(let bx=Math.max(0,Math.floor(camera.x/160)*160);bx<camera.x+W;bx+=160){if(bx<slab.x||bx+30>slab.x+slab.w)continue;ctx.fillRect(bx-camera.x,y+9,30,5);}
  }
 }
 function draw(ctx,map,camera,W,H,art){
  if(map.sideScroll)return drawSideScroll(ctx,map,camera,W,H,art);
  const roomWidth=ROOM_W*EXPLORATION_SCALE,roomHeight=ROOM_H*EXPLORATION_SCALE;
  ctx.fillStyle='#111c29';ctx.fillRect(0,0,W,H);
  for(const room of map.rooms){
   const x=room.x-camera.x,y=room.y-camera.y;
   if(x>W||x+roomWidth<0||y>H||y+roomHeight<0)continue;
   const image=art?.[room.theme.id];
   if(image)ctx.drawImage(image,x,y,roomWidth,roomHeight);
  }
  // Close only the mouths that face outside the 2×2 block.
  const horizontal=roomWidth*144/1122,vertical=roomHeight*144/1402;
  ctx.fillStyle='#263746';
  for(const y of [roomHeight/2,roomHeight*1.5]){
   ctx.fillRect(-camera.x,y-vertical/2-camera.y,48,vertical);
   ctx.fillRect(map.nav.width-48-camera.x,y-vertical/2-camera.y,48,vertical);
  }
  for(const x of [roomWidth/2,roomWidth*1.5]){
   ctx.fillRect(x-horizontal/2-camera.x,-camera.y,horizontal,48);
   ctx.fillRect(x-horizontal/2-camera.x,map.nav.height-48-camera.y,horizontal,48);
  }
 }
 root.Luna2Maze={create,createSideScroll,draw,prepareTile,tileIds,tileCols:TILE_COLS,tileRows:TILE_ROWS,
  roomWidth:ROOM_W*EXPLORATION_SCALE,roomHeight:ROOM_H*EXPLORATION_SCALE};
})(typeof window==='undefined'?module.exports:window);
