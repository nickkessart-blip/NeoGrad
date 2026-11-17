// Read-only asset inspection plus frame-origin metadata; image pixels are preserved.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
let sharp;try{sharp=require('sharp');}catch(e){sharp=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/sharp');}
const root=path.resolve(__dirname,'../..');
(async()=>{
 const records=[],layouts={};
 for(const folder of ['sprites','backgrounds','ui','fx'])for(const file of fs.readdirSync(path.join(root,'assets',folder)).filter(f=>f.endsWith('.png'))){
  const relative='assets/'+folder+'/'+file,p=path.join(root,relative),m=await sharp(p).metadata();
  records.push({file:relative,width:m.width,height:m.height,alpha:m.hasAlpha,bytes:fs.statSync(p).size,sha256:crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')});
  if(folder==='sprites'){
   const {data,info}=await sharp(p).ensureAlpha().raw().toBuffer({resolveWithObject:true}),frames=[];
   for(let row=0;row<4;row++)for(let col=0;col<4;col++){
    const x=Math.round(col*m.width/4),y=Math.round(row*m.height/4),w=Math.round((col+1)*m.width/4)-x,h=Math.round((row+1)*m.height/4)-y;let bottom=0,count=0;
    for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++)if(data[((y+yy)*info.width+x+xx)*4+3]>90){bottom=Math.max(bottom,yy);count++;}
    if(count<100)throw new Error('Empty actor frame '+file+' '+(row*4+col));
    frames.push({index:row*4+col,x,y,w,h,pivotX:.5,pivotY:(bottom+1)/h,opaquePixels:count});
   }layouts[file.replace('.png','')]={file:relative,width:m.width,height:m.height,frames};
  }
 }
 const music=[];for(const key of ['hub','combat','boss']){const p=path.join(root,'assets/audio/music_'+key+'.ogg');const metadata=JSON.parse(cp.execFileSync('ffprobe',['-v','quiet','-show_format','-show_streams','-of','json',p]));music.push({file:'assets/audio/music_'+key+'.ogg',seconds:Number(metadata.format.duration),sampleRate:metadata.streams[0].sample_rate,channels:metadata.streams[0].channels});}
 fs.writeFileSync(path.join(root,'assets/sprites/layouts.json'),JSON.stringify(layouts,null,2));
 fs.writeFileSync(path.join(root,'assets/manifest.json'),JSON.stringify({version:'2.0.0',pngCount:records.length,actorSheets:Object.keys(layouts).length,actorFrames:Object.keys(layouts).length*16,icons:16,vfxFrames:16,music,soundEffects:12,images:records},null,2));
 console.log(JSON.stringify({pngs:records.length,actorFrames:Object.keys(layouts).length*16,music}));
})().catch(e=>{console.error(e);process.exit(1);});
