const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'..'),dir=path.join(root,'assets/v3/ui');fs.mkdirSync(dir,{recursive:true});
const icons={
 parry:'<path d="M32 5 53 14v17c0 13-21 27-21 27S11 44 11 31V14Z"/><path d="m20 31 9 9 16-19"/>',
 geralt_q:'<path d="M35 5c4 14-7 16-4 26 7-2 10-6 12-11 15 20 9 37-12 39C9 59 5 40 19 24c-1 11 5 13 8 13-6-17 9-20 8-32Z"/>',
 geralt_w:'<path d="m32 5 22 13v28L32 59 10 46V18Z"/><path d="M32 14v35M19 25l26 14M45 25 19 39"/>',
 geralt_ult:'<path d="M52 23C47 4 14 7 11 28s26 33 40 17C66 26 43 16 30 22s-13 21 1 23"/><path d="m45 16 9 7-3-12"/>',
 guts_q:'<path d="m8 25 39-8 7 10-39 14ZM15 40l5 15 13-4-2-15M46 18l7-9M52 27l8 2"/>',
 guts_w:'<path d="m16 56-5-24 7-7 4 10-1-23 8-2 4 21 3-24 8 2-2 24 9-16 7 5-10 29-17 8Z"/>',
 guts_ult:'<path d="M8 54 48 8l8 7-37 44M14 38l14 12M42 6l16 17M7 13l19 2-5 11Z"/>',
 ezio_q:'<path d="m12 8 7 28-3 9-6-9ZM32 5l5 28-5 10-5-10ZM52 8l2 28-6 9-3-9ZM13 47v10M32 45v14M49 47v10"/>',
 ezio_w:'<path d="M8 50 16 19 32 6l16 13 8 31-24 9Z"/><path d="m18 30 14-13 14 13-5 14-9 5-9-5Z"/>',
 ezio_ult:'<path d="m6 49 39-39 12 2-2 12-39 34ZM15 37l13 13M38 18l9 9"/><path d="m7 8 10 3-3 10"/>',
 inject:'<path d="m17 41 24-24 9 9-24 24ZM11 57l9-13M36 13l17 17M43 7l14 14M22 36l8 8M29 29l8 8"/>',
 attack:'<path d="m12 52 34-44 12-2-3 13-35 39ZM13 37l17 13M9 57l8-11"/>',
 hp:'<path d="M32 55 9 32C-3 15 19 1 32 19 45 1 67 15 55 32Z"/><path d="M32 27v18M23 36h18"/>',
 defense:'<path d="M32 6 54 15v17c0 12-22 26-22 26S10 44 10 32V15Z"/><path d="M22 24h20v16H22Z"/>',
 crit:'<circle cx="32" cy="32" r="21"/><circle cx="32" cy="32" r="8"/><path d="M32 3v12M32 49v12M3 32h12M49 32h12"/>',
 credits:'<path d="M12 12h40v40H12Z"/><path d="M39 22H25v20h14M20 7v50M45 7v50"/>',
 build:'<path d="m8 10 22 4v17L8 27ZM35 14l21-4v17l-21 4ZM8 34l22 4v18L8 52ZM35 38l21-4v18l-21 4Z"/>'
};
for(const [key,content]of Object.entries(icons)){const color=key.startsWith('guts')?'#ff8b9d':key.startsWith('ezio')?'#c7b9f2':key==='inject'?'#86e4b6':'#8ae4ed';fs.writeFileSync(path.join(dir,key+'.svg'),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${content}</svg>`);}
console.log(Object.keys(icons).length+' SVG icons');
