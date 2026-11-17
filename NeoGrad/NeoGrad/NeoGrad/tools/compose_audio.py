"""Original 120 BPM synthwave score and game SFX. Run with NumPy, SciPy and ffmpeg."""
from pathlib import Path
import json,subprocess
import numpy as np
from scipy.signal import butter,sosfilt
from scipy.io.wavfile import write

OUT=Path(__file__).resolve().parents[1]/'assets/audio'
SR=22050; BPM=120; BEAT=60/BPM; BARS=32; LENGTH=BARS*4*BEAT; N=int(LENGTH*SR)
rng=np.random.default_rng(2184)
def hz(m):return 440*2**((m-69)/12)
def env(t,d,a=.008,r=.08):return np.minimum(1,t/a)*np.minimum(1,np.maximum(0,(d-t)/r))
def osc(note,d,kind='sine',detune=0):
 t=np.arange(int(SR*d))/SR;f=hz(note)*2**(detune/1200);phase=2*np.pi*f*t
 if kind=='saw': x=sum(np.sin(phase*k)/k for k in range(1,9))*.42
 elif kind=='pulse':x=sum(np.sin(phase*k)/k for k in [1,3,5,7])*.65
 elif kind=='bell':x=np.sin(phase+1.5*np.sin(phase*2)*np.exp(-t*5))*np.exp(-t*3)
 else:x=np.sin(phase)
 return (x*env(t,d)).astype(np.float32)
def add(buf,x,at,gain=1,pan=0):
 start=int(at*SR)%len(buf);x=x*gain;v=np.column_stack((x*np.sqrt((1-pan)/2),x*np.sqrt((1+pan)/2)))
 first=min(len(v),len(buf)-start);buf[start:start+first]+=v[:first]
 if first<len(v):buf[:len(v)-first]+=v[first:]
def kick():
 t=np.arange(int(SR*.3))/SR;phase=2*np.pi*(42*t+(150-42)*.035*(1-np.exp(-t/.035)))
 return (np.sin(phase)*np.exp(-t*19)+rng.normal(0,.08,len(t))*np.exp(-t*130)).astype(np.float32)
def noise(d,cut,decay):
 t=np.arange(int(SR*d))/SR;x=rng.normal(0,1,len(t));x=sosfilt(butter(2,cut,fs=SR,btype='highpass',output='sos'),x)
 return (x*np.exp(-t*decay)*env(t,d,.001,.01)).astype(np.float32)
KICK=kick();HAT=noise(.09,6500,60);SNARE=noise(.22,1200,19)
SNARE+=osc(50,.22)*np.exp(-np.arange(len(SNARE))/SR*20)*.35
chords=[[50,53,57,60],[46,50,53,57],[53,57,60,64],[48,52,55,58]]
melody=[74,77,81,79,77,74,72,69,70,74,77,81,79,77,74,72]
def score(mode):
 drums=np.zeros((N,2),np.float32);music=np.zeros_like(drums)
 for bar in range(BARS):
  at=bar*2;section=bar//8;ch=chords[(bar//4)%4]
  if mode=='boss':ch=[[50,53,57,60],[51,55,58,62],[46,50,53,57],[45,49,52,55]][(bar//4)%4]
  for j,n in enumerate(ch):
   pad=(osc(n,2.35,'saw',-5)+osc(n,2.35,'saw',5))*.5
   t=np.arange(len(pad))/SR;pad*=np.minimum(1,t/.28)
   add(music,pad,at,.038 if mode=='hub' else .032,(j-1.5)/2)
  for step in range(16):
   pos=at+step*.125
   if mode=='hub':
    if step%4==0:add(music,osc(ch[0]-24,.4,'sine'),pos,.23)
    if step%2==0:add(music,osc(ch[(step//2)%4]+12,.32,'bell'),pos,.095,(-1)**step*.4)
    if bar>=8 and step in [0,8]:add(drums,KICK,pos,.24)
    if bar>=8 and step in [4,12]:add(drums,SNARE,pos,.06)
    if step%4==2:add(drums,HAT,pos,.035,.4)
   else:
    if step%4==0:add(drums,KICK,pos,.72 if mode=='boss' else .58)
    if step in [4,12]:add(drums,SNARE,pos,.25)
    if step%2==0:add(drums,HAT,pos,.07,(-1)**(step//2)*.4)
    elif mode=='boss' or section%2:add(drums,HAT,pos,.026,-.2)
    if step in [0,3,6,8,10,14]:
     bass=osc(ch[0]-24+(12 if step in [6,14] else 0),.22,'pulse' if mode=='boss' else 'saw')
     bass=sosfilt(butter(2,1400 if mode=='boss' else 750,fs=SR,output='sos'),bass)
     add(music,np.tanh(bass*2) if mode=='boss' else bass,pos,.15 if mode=='boss' else .19)
    if section in [1,2,3] and step%2==1:add(music,osc(ch[(step//2)%4]+12,.19,'pulse'),pos,.042,(-1)**(step//2)*.55)
    if bar%8==7 and step in [13,14,15]:add(drums,SNARE,pos,.11)
  if mode=='hub' and bar%2==0:add(music,osc(melody[(bar//2)%len(melody)],1.2,'bell'),at+.5,.10,-.25)
  if mode!='hub' and 8<=bar<28:
   for j in range(2):
    n=melody[(bar*2+j)%len(melody)]+(-12 if mode=='boss' else 0)
    lead=osc(n,.62,'pulse');add(music,lead,at+j+.25,.075 if mode=='combat' else .09,(j-.5)*.3)
 t=np.arange(N)/SR;sidechain=1-(.12 if mode=='hub' else .4)*np.exp(-((t%BEAT)/.055))
 music*=sidechain[:,None]
 wet=np.roll(music,int(SR*.375),axis=0)[:,::-1]*.23+np.roll(music,int(SR*.75),axis=0)*.13+np.roll(music,int(SR*1.25),axis=0)[:,::-1]*.065
 mixed=music+wet+drums
 mixed=sosfilt(butter(2,30,fs=SR,btype='highpass',output='sos'),mixed,axis=0)
 mixed=np.tanh(mixed*1.35);mixed*=.88/max(np.max(np.abs(mixed)),1e-6)
 fade=int(SR*.008);mixed[:fade]*=np.linspace(0,1,fade)[:,None];mixed[-fade:]*=np.linspace(1,0,fade)[:,None]
 export('music_'+mode,mixed)
def export(name,a):
 OUT.mkdir(parents=True,exist_ok=True);wav=OUT/(name+'.wav');write(wav,SR,(np.clip(a,-1,1)*32767).astype(np.int16))
 if name.startswith('music_'):
  for ext,opts in [('ogg',['-c:a','libvorbis','-q:a','5']),('mp3',['-c:a','libmp3lame','-b:a','128k'])]:
   subprocess.run(['ffmpeg','-v','error','-y','-i',str(wav),*opts,str(OUT/(name+'.'+ext))],check=True)
  wav.unlink()
 print(name,round(len(a)/SR,3),'sec',flush=True)
def sfx():
 for name in ['hit','parry','death','skill','ui','crit','ult','card','heal','laser','rocket','victory']:
  d={'parry':.5,'death':.65,'ult':1.2,'victory':1.7,'card':.55}.get(name,.35);t=np.arange(int(SR*d))/SR
  if name=='hit':x=noise(d,400,30)*.4+np.sin(2*np.pi*(100*t-40*t*t))*np.exp(-t*23)
  elif name=='parry':x=sum(np.sin(2*np.pi*f*t)*np.exp(-t*(8+i*2)) for i,f in enumerate([1550,2137,3021,4733]))*.25+noise(d,7000,50)*.13
  elif name=='death':x=np.sin(2*np.pi*(230*t-120*t*t))*np.exp(-t*6)+noise(d,1500,15)*.25
  elif name=='ult':x=np.sin(2*np.pi*(42*t+12*t*t))*np.exp(-t*3)+np.sin(2*np.pi*84*t)*np.exp(-t*6)*.4+noise(d,1800,8)*.16
  elif name=='laser':x=np.sin(2*np.pi*(1600*t-1400*t*t))*np.exp(-t*15)*.7
  elif name=='rocket':x=noise(d,500,10)*.7+np.sin(2*np.pi*65*t)*np.exp(-t*10)
  elif name=='crit':x=noise(d,1800,30)*.8+np.sin(2*np.pi*410*t)*np.exp(-t*25)
  else:
   seq={'victory':[62,65,69,74],'card':[74,81,86],'heal':[69,74,77],'ui':[81,86],'skill':[62,69,74]}.get(name,[74,81]);x=np.zeros(len(t))
   for i,n in enumerate(seq):
    offset=int(i*d/(len(seq)+1)*SR);note=osc(n,(len(t)-offset)/SR,'bell');x[offset:offset+len(note)]+=note*.45
  x=x*env(t,d,.002,.03);x=np.tanh(x);x*=.8/max(np.max(np.abs(x)),1e-6);export('sfx_'+name,np.column_stack((x,x)))
if __name__=='__main__':
 for mode in ['hub','combat','boss']:score(mode)
 sfx()
 (OUT/'score.json').write_text(json.dumps({'title':'Neograd: Mirage Signals','composer':'Original procedural score for Riftblade: Zero','bpm':BPM,'sample_rate':SR,'bars_per_loop':BARS,'loop_seconds':LENGTH,'tracks':['music_hub','music_combat','music_boss'],'sfx_count':12},indent=2))
