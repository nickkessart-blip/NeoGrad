/* Reproducible atlas packing. Does not paint or synthesize characters. Originals remain unchanged. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
let sharp;try{sharp=require('sharp');}catch{sharp=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/sharp');}
const root=path.resolve(__dirname,'..'),source=path.join(root,'assets/source/3.0'),target=path.join(root,'assets/v3');
for(const p of ['sprites','portraits','backgrounds','low/sprites','low/backgrounds','ui'])fs.mkdirSync(path.join(target,p),{recursive:true});
const anchors=JSON.parse(fs.readFileSync(path.join(root,'docs/art/source_anchors_3.0.json')));
const keys=['geralt','guts','ezio','gangster','guard','boss','dog','drone'],layouts={},measurements={};
function components(raw,w,h){
 const n=w*h,labels=new Int32Array(n),queue=new Int32Array(n),out=[];let id=0;
 for(let i=0;i<n;i++){
  if(labels[i]||raw[i*4+3]<=16)continue;id++;let a=0,b=1;queue[0]=i;labels[i]=id;let minx=w,miny=h,maxx=0,maxy=0,sumx=0,sumy=0;
  while(a<b){const p=queue[a++],x=p%w,y=Math.floor(p/w);minx=Math.min(minx,x);miny=Math.min(miny,y);maxx=Math.max(maxx,x);maxy=Math.max(maxy,y);sumx+=x;sumy+=y;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=w||ny>=h)continue;const q=ny*w+nx;if(!labels[q]&&raw[q*4+3]>16){labels[q]=id;queue[b++]=q;}}}
  out.push({id,count:b,minx,miny,maxx,maxy,cx:sumx/b,cy:sumy/b});
 }
 return {labels,all:out};
}
function bounds(raw,w,h){let minx=w,miny=h,maxx=-1,maxy=-1,edge=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(raw[(y*w+x)*4+3]>32){minx=Math.min(minx,x);miny=Math.min(miny,y);maxx=Math.max(maxx,x);maxy=Math.max(maxy,y);if(!x||!y||x===w-1||y===h-1)edge++;}return {minx,miny,maxx,maxy,edge};}
(async()=>{
 for(const key of keys){
  const file=path.join(source,key+'.png'),{data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true}),w=info.width,h=info.height,{labels,all}=components(data,w,h);
  const main=[...all].sort((a,b)=>b.count-a.count).slice(0,4);if(main.length!==4||main.some(c=>c.count<2000))throw Error(key+': four full alpha islands required');
  main.sort((a,b)=>a.cy-b.cy);const top=main.slice(0,2).sort((a,b)=>a.cx-b.cx),bottom=main.slice(2).sort((a,b)=>a.cx-b.cx),ordered=[...top,...bottom];
  const mainIndex=new Int32Array(all.length+1).fill(-1);ordered.forEach((m,i)=>mainIndex[m.id]=i);
  // Distance to the actual opaque island, not its bounding-box centre: long blades keep their glow.
  const nearest=new Int8Array(w*h).fill(-1),q=new Int32Array(w*h);let qa=0,qb=0;
  for(let i=0;i<w*h;i++)if(mainIndex[labels[i]]>=0){nearest[i]=mainIndex[labels[i]];q[qb++]=i;}
  while(qa<qb){const i=q[qa++],x=i%w,y=Math.floor(i/w);for(const j of [x>0?i-1:-1,x<w-1?i+1:-1,y>0?i-w:-1,y<h-1?i+w:-1])if(j>=0&&nearest[j]<0){nearest[j]=nearest[i];q[qb++]=j;}}
  const full=ordered.map(()=>Buffer.alloc(w*h*4));for(let i=0;i<w*h;i++)if(data[i*4+3]>0)data.copy(full[nearest[i]],i*4,i*4,i*4+4);
  const frames=[];for(let i=0;i<4;i++){const b=bounds(full[i],w,h);if(b.edge)throw Error(key+' frame '+i+': source cut on canvas edge');const cw=b.maxx-b.minx+1,ch=b.maxy-b.miny+1,raw=Buffer.alloc(cw*ch*4);for(let y=0;y<ch;y++)full[i].copy(raw,y*cw*4,((b.miny+y)*w+b.minx)*4,((b.miny+y)*w+b.minx+cw)*4);let ax=0,total=0;for(let y=Math.max(0,ch-7);y<ch;y++)for(let x=0;x<cw;x++){const a=raw[(y*cw+x)*4+3];if(a>128){ax+=x*a;total+=a;}}frames.push({raw,w:cw,h:ch,anchor:anchors[key][i]-b.minx,sourceBounds:b});}
  const cell=384,base=360,pad=24,anchor=192,scale=Math.min(...frames.flatMap(f=>[(anchor-pad)/Math.max(1,f.anchor),(cell-pad-anchor)/Math.max(1,f.w-f.anchor),(base-pad)/f.h]));
  const composites=[],meta=[];for(let i=0;i<4;i++){const f=frames[i],fw=Math.round(f.w*scale),fh=Math.round(f.h*scale),left=Math.round(anchor-f.anchor*scale),top=base-fh;const png=await sharp(f.raw,{raw:{width:f.w,height:f.h,channels:4}}).resize(fw,fh).png().toBuffer();composites.push({input:png,left:i%2*cell+left,top:Math.floor(i/2)*cell+top});meta.push({frame:i,x:i%2*cell,y:Math.floor(i/2)*cell,w:cell,h:cell,pivotX:.5,pivotY:base/cell,bodyHeight:Math.round(frames[0].h*scale),content:{x:left,y:top,w:fw,h:fh}});}
  const atlas=await sharp({create:{width:cell*2,height:cell*2,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(composites).png().toBuffer();fs.writeFileSync(path.join(target,'sprites',key+'.png'),atlas);await sharp(atlas).resize(512,512).png().toFile(path.join(target,'low/sprites',key+'.png'));
  const f=frames[0];await sharp(f.raw,{raw:{width:f.w,height:f.h,channels:4}}).resize({width:300,height:320,fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).png().toFile(path.join(target,'portraits',key+'.png'));
  layouts[key]={grid:2,cell,frames:meta,sourceScale:scale,referenceHeight:meta[0].bodyHeight};
  const {data:packed,info:pi}=await sharp(atlas).raw().toBuffer({resolveWithObject:true});let edge=0;for(let y=0;y<pi.height;y++)for(let x=0;x<pi.width;x++)if((x%cell===0||y%cell===0||x%cell===cell-1||y%cell===cell-1)&&packed[(y*pi.width+x)*4+3]>128)edge++;
  if(edge)throw Error(key+': unsafe packed edge');measurements[key]={source:[w,h],sourceComponents:all.length,frames:4,cell,referenceHeight:meta[0].bodyHeight,opaqueCellEdgePixels:edge,sourceSHA256:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')};
 }
 for(const key of ['city_far','city_mid','city_road','hub_bg','industrial_mid','perimeter_mid']){const file=path.join(root,'assets/backgrounds',key+'.png');await sharp(file).resize(1280,720,{fit:'cover'}).webp({quality:88}).toFile(path.join(target,'backgrounds',key+'.webp'));await sharp(file).resize(960,540,{fit:'cover'}).webp({quality:78}).toFile(path.join(target,'low/backgrounds',key+'.webp'));}
 await sharp(path.join(source,'menu.png')).resize(1672,941,{fit:'inside'}).webp({quality:91}).toFile(path.join(target,'backgrounds/menu.webp'));
 fs.writeFileSync(path.join(target,'layouts.json'),JSON.stringify(layouts,null,2));fs.writeFileSync(path.join(root,'test-results/art-packing.json'),JSON.stringify({frames:32,opaqueCellEdgePixels:0,method:'Alpha connected-component packing, fixed model scale, shared foot pivot, originals retained.',actors:measurements},null,2));console.log(JSON.stringify(measurements,null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
