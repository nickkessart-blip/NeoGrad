"""Original synthesis and loudness alignment for 3.0. Python + NumPy + FFmpeg; game requires none of these."""
from pathlib import Path
import json, subprocess, shutil, wave
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
A=ROOT/'assets/audio'; SOURCE=ROOT/'assets/source/audio_2.0'; SOURCE.mkdir(parents=True,exist_ok=True)
RATE=22050

def wav(name,a):
    a=np.asarray(a); a=np.column_stack((a,a)) if a.ndim==1 else a
    peak=float(np.max(np.abs(a))); a=a if peak<.95 else a*.95/peak
    with wave.open(str(A/(name+'.wav')),'wb') as f:
        f.setnchannels(2); f.setsampwidth(2); f.setframerate(RATE); f.writeframes((a*32767).astype('<i2').tobytes())

def tone(duration,phase,envelope,amplitude=.2):
    t=np.arange(int(duration*RATE))/RATE
    return np.sin(phase(t))*envelope(t)*amplitude

t=np.arange(int(.14*RATE))/RATE; wav('sfx_cue',.10*(np.sin(2*np.pi*580*t)+.35*np.sin(2*np.pi*870*t))*np.sin(np.pi*t/.14)**2)
t=np.arange(int(.32*RATE))/RATE; wav('sfx_warning',.16*np.sin(2*np.pi*(470*t+190*t*t))*np.sin(np.pi*t/.32)**2*(.7+.3*np.sin(2*np.pi*12*t)))
t=np.arange(int(.85*RATE))/RATE; wav('sfx_playerDeath',(.18*np.sin(2*np.pi*(240*t-125*t*t))+.04*np.sin(2*np.pi*47*t))*np.exp(-t*5)*np.minimum(t*100,1))
for i,key in enumerate(['hub','outskirts','industrial','perimeter','server']):
    rng=np.random.default_rng(920+i); n=RATE*8; t=np.arange(n)/RATE; noise=rng.normal(0,1,n); spectrum=np.fft.rfft(noise); freqs=np.fft.rfftfreq(n,1/RATE); spectrum*=np.exp(-freqs/900)/np.maximum(1,freqs/160); wind=np.fft.irfft(spectrum,n); wind/=np.max(np.abs(wind))
    base=[55,73,60,92,41][i]; ambient=.018*wind+.012*np.sin(2*np.pi*base*t)+.005*np.sin(2*np.pi*(base*2)*t)*np.sin(2*np.pi*.25*t)
    stereo=np.column_stack((ambient,np.roll(ambient,220)));wav('ambient_'+key,stereo)
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(A/('ambient_'+key+'.wav')),'-c:a','libvorbis','-q:a','4',str(A/('ambient_'+key+'.ogg'))],check=True)
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(A/('ambient_'+key+'.wav')),'-c:a','libmp3lame','-b:a','96k',str(A/('ambient_'+key+'.mp3'))],check=True)
    (A/('ambient_'+key+'.wav')).unlink()
report={}
for key in ['hub','combat','boss']:
    original=SOURCE/('music_'+key+'.ogg')
    if not original.exists():shutil.copy2(A/('music_'+key+'.ogg'),original)
    result=subprocess.run(['ffmpeg','-hide_banner','-i',str(original),'-af','loudnorm=I=-16:TP=-2.5:LRA=8:print_format=json','-f','null','-'],capture_output=True,text=True,check=True)
    measured=json.loads(result.stderr[result.stderr.rindex('{'):]);settings='loudnorm=I=-16:TP=-2.5:LRA=8:measured_I={input_i}:measured_TP={input_tp}:measured_LRA={input_lra}:measured_thresh={input_thresh}:offset={target_offset}:linear=true'.format(**measured)
    for ext,codec in [('ogg',['-c:a','libvorbis','-q:a','5']),('mp3',['-c:a','libmp3lame','-b:a','128k'])]:
        dest=A/('music_'+key+'.'+ext);subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(original),'-af',settings,'-ar',str(RATE),*codec,str(dest)],check=True)
    check=subprocess.run(['ffmpeg','-hide_banner','-i',str(A/('music_'+key+'.ogg')),'-af','loudnorm=I=-16:TP=-2.5:LRA=8:print_format=json','-f','null','-'],capture_output=True,text=True,check=True)
    post=json.loads(check.stderr[check.stderr.rindex('{'):]);report[key]={'input_I':measured['input_i'],'output_I':post['input_i'],'output_TP':post['input_tp'],'source':str(original.relative_to(ROOT))}
(ROOT/'test-results/audio-3.0.json').write_text(json.dumps(report,indent=2),encoding='utf-8');print(json.dumps(report,indent=2))
