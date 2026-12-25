/* Adegan muat PT SUN di Beranda: exca menuang batu ke truk. Siang, senja, malam, awan, hujan, kabut, dan petir ikut cuaca lokasi (Open-Meteo). Gambar & suara: tema/adegan/ */
(function(){
'use strict';
var DIR='adegan/', W=1254, H=706, S=.75, LOK={lat:-3.67,lng:103.68}, URL_='https:/'+'/api.open-meteo.com/v1/forecast?latitude='+LOK.lat+'&longitude='+LOK.lng+'&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,visibility&hourly=precipitation_probability&daily=sunrise,sunset&forecast_days=2&timezone=Asia%2FJakarta';
var K=null, node, cv, c, G={}, A={}, jalan=false, tampak=true, lalu=0, t0=0, dasar, truk, lengan, bucket, muatan, kunciDasar='', P=[], debu=[], tetes=[], cip=[], asap=[], bintang=[], kilat=0, ayun=0, vAyun=0, sudahBunyi={}, putaran=0, sisaBunyi=0, tenang=matchMedia('(prefers-reduced-motion: reduce)').matches;
var acak=function(a,b){ return a+Math.random()*(b-a); }, jepit=function(v,a,b){ return v<a?a:v>b?b:v; }, halus=function(x){ x=jepit(x,0,1); return x*x*(3-2*x); };
var kanvas=function(w,h){ var k=document.createElement('canvas'); k.width=w; k.height=h; return k; };
try{ K=JSON.parse(localStorage.getItem('sunCuaca')||'null'); }catch(e){}

/* ---- waktu & cuaca ---- */
function menit(){ var d=new Date(Date.now()+252e5); return window.sunUji&&sunUji.menit!=null?sunUji.menit:d.getUTCHours()*60+d.getUTCMinutes(); }
function jm(s,d){ var m=/T(\d\d):(\d\d)/.exec(s||''); return m?m[1]*60+ +m[2]:d; }
function keadaan(){
  var q=window.sunUji||K||{}, kode=q.kode==null?1:q.kode, m=menit(), tb=jm(q.terbit,350), tn=jm(q.terbenam,1090);
  var terang=Math.min(halus((m-(tb-35))/45),halus((tn+35-m)/45)), siang=Math.min(halus((m-(tb+25))/50),halus((tn-25-m)/50));
  var hujan=kode>=95?1:kode===65||kode===67||kode===82?1:kode===63||kode===66||kode===81?.65:kode===61||kode===80?.4:kode>=51&&kode<=57?.22:0; hujan=Math.max(hujan,jepit((q.hujan||0)/4,0,1));
  var awan=jepit(((q.awan==null?25:q.awan)-45)/45,0,1); if(hujan) awan=Math.max(awan,.85); if(kode===45||kode===48) awan=1;
  return {malam:1-terang,siang:siang,awan:awan,hujan:hujan,kabut:kode===45||kode===48?.75:(q.pandang!=null&&q.pandang<2500?.4:0),petir:kode>=95,angin:jepit((q.angin||5)/30,.05,1),arah:Math.sin((q.arah==null?270:q.arah)*Math.PI/180)>0?-1:1};
}
var NAMA=function(k){ return k===0?'Cerah':k===1?'Cerah berawan':k===2?'Berawan sebagian':k===3?'Mendung':k===45||k===48?'Berkabut':k>=51&&k<=57?'Gerimis':k===61||k===80?'Hujan ringan':k===63||k===81?'Hujan sedang':k===65||k===82?'Hujan lebat':k>=95?'Hujan petir':k>=66?'Hujan':'Cuaca'; };
function ambil(){
  if(window.sunUji||!navigator.onLine) return; if(K&&Date.now()-K.t<9e5) return; if(ambil.jalan) return; ambil.jalan=1;
  fetch(URL_).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(j){ var x=j.current, h=j.hourly, i=h.time.indexOf(x.time.slice(0,13)+':00'), p=h.precipitation_probability.slice(Math.max(0,i),Math.max(0,i)+4).filter(function(v){ return v!=null; });
    K={t:Date.now(),kode:x.weather_code,suhu:x.temperature_2m,lembap:x.relative_humidity_2m,hujan:x.precipitation,awan:x.cloud_cover,angin:x.wind_speed_10m,arah:x.wind_direction_10m,pandang:x.visibility,peluang:p.length?Math.max.apply(null,p):null,terbit:j.daily.sunrise[0],terbenam:j.daily.sunset[0]};
    try{ localStorage.setItem('sunCuaca',JSON.stringify(K)); }catch(e){} panel(); }).catch(function(){ panel(); }).then(function(){ ambil.jalan=0; });
}
function panel(){
  if(!node) return; var q=window.sunUji||K, w=node.querySelector('.adC'), f=function(v,d){ return Number(v).toLocaleString('id-ID',{maximumFractionDigits:d||0}); }, jam=function(s){ return (s||'').slice(11,16).replace(':','.'); };
  if(!q||(q.t&&Date.now()-q.t>216e5)){ w.innerHTML='<p class="cat">Cuaca lokasi belum bisa dimuat. Siang dan malam tetap ikut jam.</p>'; return; }
  var d=function(a,b){ return '<div><dt>'+a+'</dt><dd>'+b+'</dd></div>'; };
  w.innerHTML='<div class="adU"><b>'+NAMA(q.kode)+'</b><span>'+f(q.suhu)+'°C</span></div><dl>'+d('Hujan',f(q.hujan||0,1)+' mm')+d('Peluang hujan',q.peluang==null?'-':f(q.peluang)+'%')+d('Angin',f(q.angin)+' km/jam')+d('Jarak pandang',q.pandang==null?'-':q.pandang>=1000?f(q.pandang/1000)+' km':f(q.pandang)+' m')+d('Kelembapan',f(q.lembap)+'%')+d('Terbit, terbenam',jam(q.terbit)+', '+jam(q.terbenam))+'</dl><p class="adS">Cuaca sekitar 107 dari Open-Meteo'+(q.t?', '+new Date(q.t+252e5).toISOString().slice(11,16).replace(':','.')+' WIB':'')+'</p>';
}

/* ---- gambar ---- */
function muat(n){ if(G[n]) return G[n]; var i=new Image(); G[n]=i; i.onload=function(){ i.siap=1; kunciDasar=''; }; i.onerror=function(){ setTimeout(function(){ if(!i.siap) delete G[n]; },8000); }; i.src=DIR+n+'?v=36'; return i; }
function warnai(sumber,k){ /* tempel warna suasana ke lapisan exca */
  var o=kanvas(sumber.width,sumber.height), x=o.getContext('2d'); x.drawImage(sumber,0,0); x.globalCompositeOperation='multiply';
  var isi=function(w,a){ if(a>.01){ x.globalAlpha=a; x.fillStyle=w; x.fillRect(0,0,o.width,o.height); } };
  isi('#c9ced4',k.awan*(1-k.malam)); isi('#8f8273',k.malam); x.globalAlpha=1; x.globalCompositeOperation='destination-in'; x.drawImage(sumber,0,0); return o; }
function susun(k){
  var r=function(v){ return Math.round(v*25)/25; }, kc=[r(k.malam),r(k.siang),r(k.awan)].join(), g; if(kc===kunciDasar) return true;
  var L=[]; if(k.malam<1){ L.push(['senja.jpg',1]); if(k.siang>0) L.push(['siang.jpg',k.siang]); if(k.awan>0) L.push(['mendung.jpg',k.awan]); } if(k.malam>0) L.push(['malam.jpg',k.malam]);
  var mulai=0; L.forEach(function(x,i){ if(x[1]>=1) mulai=i; }); L=L.slice(mulai);
  var perlu=L.map(function(x){ return muat(x[0]); }).concat(muat('lengan.webp'),muat('bucket.webp'),muat('muatan.webp'),muat('truk.webp')); if(!perlu.every(function(i){ return i.siap; })) return !!dasar;
  dasar=dasar||kanvas(W,H); g=dasar.getContext('2d'); L.forEach(function(x,i){ g.globalAlpha=i?x[1]:1; g.drawImage(G[x[0]],0,0,W,H); }); g.globalAlpha=1;
  truk=kanvas(995,518); g=truk.getContext('2d'); g.drawImage(G['truk.webp'],0,0); g.globalCompositeOperation='source-in'; g.drawImage(dasar,-147,-174);
  lengan=warnai(G['lengan.webp'],k); bucket=warnai(G['bucket.webp'],k); muatan=warnai(G['muatan.webp'],k); kunciDasar=kc; return true;
}
var GD={}; function awanDebu(w){ if(GD[w]) return GD[w]; var o=kanvas(96,96), x=o.getContext('2d'), q=x.createRadialGradient(48,48,0,48,48,48); q.addColorStop(0,'rgba('+w+',1)'); q.addColorStop(.5,'rgba('+w+',.45)'); q.addColorStop(1,'rgba('+w+',0)'); x.fillStyle=q; x.fillRect(0,0,96,96); return GD[w]=o; }
function sinar(x,y,r,w,a){ if(a<=.01) return; var q=c.createRadialGradient(x,y,0,x,y,r); q.addColorStop(0,'rgba('+w+','+a+')'); q.addColorStop(.25,'rgba('+w+','+a*.45+')'); q.addColorStop(1,'rgba('+w+',0)'); c.fillStyle=q; c.fillRect(x-r,y-r,r*2,r*2); }
/* tinggi permukaan timbunan batu di bak */
function atas(x){ return x<450?134+(450-x)*.72:134+(x-450)*.41; }

/* ---- satu putaran muat: 9,5 detik ---- */
var PUTAR=9.5, NAIK=-.66, KUMPUL=-.42, TUANG=-.15, BUKA=.3;
/* titik di mulut bucket pada pose tertentu */
function mulut(q,u){ var x=520+92*u, y=200+8*u, f=function(px,py,r){ var a=x-px, b=y-py, s=Math.sin(r), o=Math.cos(r); x=px+a*o-b*s; y=py+a*s+b*o; }; f(477,84,q[1]); f(88.5,247.5,q[0]); return [x,y]; }
function pose(t){
  var a=t<1.9?NAIK+(TUANG-NAIK)*halus(t/1.9):t<5?TUANG:t<6.8?TUANG+(NAIK-TUANG)*halus((t-5)/1.8):NAIK, b=t<2.1?KUMPUL:t<3.4?KUMPUL+(BUKA-KUMPUL)*halus((t-2.1)/1.3):t<5?BUKA:BUKA+(KUMPUL-BUKA)*halus((t-5)/1.6);
  if(t>1.9&&t<2.4) a+=Math.sin((t-1.9)*22)*.006*(2.4-t)/.5; if(t>3.3&&t<4.6) b+=Math.sin((t-3.3)*19)*.045*(4.6-t)/1.3; return [a,b];
}
function langkah(dt,t,k){
  var i, p, tuang=t>2.35&&t<4.2;
  if(tuang){ var n=dt*(t<3.3?120:50); for(i=n;i>0;i--) if(Math.random()<i){ var mu=mulut(pose(t),Math.random()); P.push({x:mu[0],y:mu[1]-acak(0,14),vx:acak(-50,16),vy:acak(10,70),r:Math.pow(Math.random(),2.2)*8+1.8,a:acak(0,6),va:acak(-7,7),s:Math.floor(acak(5,8)),n:0,g:acak(.5,1)}); } if(P.length>190) P.splice(0,P.length-190); }
  for(i=P.length;i--;){ p=P[i]; p.vy+=620*dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.a+=p.va*dt; var y=atas(p.x)+p.r*.2+6;
    if(p.y>y&&p.vy>0){ if(!p.n&&p.r>6&&vAyun<30) vAyun+=p.r*1.3; if(p.n++>2||Math.abs(p.vy)<60){ p.lahir=(p.lahir||0)+dt*3; p.vx*=.8; p.vy=0; p.y=y; if(p.lahir>1) P.splice(i,1); } else { p.y=y; p.vy*=-acak(.16,.34); p.vx+=(p.x<450?-1:1)*acak(20,85); if(Math.random()<.12&&k.hujan<.3) debu.push({x:p.x,y:p.y,r:acak(8,18),v:acak(14,34),u:0,h:acak(1.6,3)}); } }
    else if(p.x<225||p.x>640) P.splice(i,1); }
  if(tuang&&k.hujan<.3&&Math.random()<dt*7) debu.push({x:acak(450,600),y:acak(150,200),r:acak(14,30),v:acak(20,46),u:0,h:acak(2,3.6)});
  for(i=debu.length;i--;){ p=debu[i]; p.u+=dt; p.r+=p.v*dt; p.x+=k.arah*(10+k.angin*60)*dt; p.y-=9*dt; if(p.u>p.h) debu.splice(i,1); }
  if(Math.random()<dt*9) asap.push({x:686,y:340,r:4,u:0,h:acak(1.2,2.2)}); if((t<1.9||t>5&&t<6.8)&&Math.random()<dt*16) asap.push({x:24,y:200,r:5,u:0,h:acak(1.2,2.2)});
  for(i=asap.length;i--;){ p=asap[i]; p.u+=dt; p.r+=15*dt; p.y-=34*dt; p.x+=k.arah*(6+k.angin*50)*dt; if(p.u>p.h) asap.splice(i,1); }
  vAyun+=(-ayun*260-vAyun*9)*dt; ayun+=vAyun*dt;
  if(k.petir&&kilat<=0&&Math.random()<dt*.11){ kilat=1; setTimeout(function(){ bunyi('guntur.mp3',.8); },acak(350,1400)); } if(kilat>0) kilat-=dt*1.7;
}
function gambar(t,k,dt){
  if(!susun(k)||!dasar) return; var z=cv.width/W, m=k.malam, gt=performance.now()/1000, i, p, q=pose(t);
  c.setTransform(z,0,0,z,0,0); c.globalAlpha=1; c.globalCompositeOperation='source-over'; c.drawImage(dasar,0,0);
  if(m>.4&&k.awan<.9){ if(!bintang.length) for(i=0;i<80;i++){ var bx=acak(0,W), by=acak(0,190); if(by<(bx<390?20+bx*.16:bx>1120?170:125)) bintang.push([bx,by,acak(.5,1.5),acak(0,6)]); } c.fillStyle='#fff'; bintang.forEach(function(b){ c.globalAlpha=(m-.4)/.6*(1-k.awan)*(.45+.4*Math.sin(gt*1.6+b[3])); c.beginPath(); c.arc(b[0],b[1],b[2],0,7); c.fill(); });
    c.globalAlpha=1; c.globalCompositeOperation='lighter'; sinar(930,66,90,'150,175,235',.3*m*(1-k.awan)); c.globalCompositeOperation='source-over'; c.globalAlpha=m*(1-k.awan); c.fillStyle='#f3efdd'; c.beginPath(); c.arc(930,66,17,-1.9,1.9); c.quadraticCurveTo(938,66,924.5,50); c.fill(); }
  c.globalAlpha=1;
  /* truk ikut bergetar dan turun sedikit saat batu masuk */
  var gy=jepit(ayun,-1,3.2)+(tenang?0:Math.sin(gt*52)*.22);
  asap.forEach(function(s){ c.globalAlpha=.16*(1-s.u/s.h); c.fillStyle=m>.5?'#59606e':'#6d6a68'; c.beginPath(); c.arc(s.x,s.y,s.r,0,7); c.fill(); });
  c.globalAlpha=1; c.drawImage(truk,147,174+gy);
  /* bucket + lengan berputar di kaki lengan */
  var kx=118*S, ky=330*S, bx0=636*S, by0=112*S;
  c.save(); c.translate(kx,ky); c.rotate(q[0]); c.translate(-kx,-ky);
  c.save(); c.translate(bx0,by0); c.rotate(q[1]); c.translate(-bx0,-by0); var isi=t<2.5?1:t<3.3?1-(t-2.5)/.8:0; if(isi>0){ c.globalAlpha=Math.min(1,isi*2); c.drawImage(muatan,513-(1-isi)*6,178+(1-isi)*8); c.globalAlpha=1; } c.drawImage(bucket,451,64); c.restore(); c.drawImage(lengan,64,0); c.restore();
  P.forEach(function(p){ var l=(1-m*.5)*(1-k.awan*.2); c.save(); c.translate(p.x,p.y); c.rotate(p.a); c.globalAlpha=1-jepit(p.lahir||0,0,1); c.beginPath(); for(var j=0;j<p.s;j++){ var a=j/p.s*6.283, r=p.r*(.75+.25*Math.sin(j*2.7+p.g*9)); c.lineTo(Math.cos(a)*r,Math.sin(a)*r*.82); } c.closePath(); c.fillStyle='rgb('+[34,33,36].map(function(v){ return Math.round(v*l*(.7+p.g*.5)); })+')'; c.fill(); if(p.r>3){ c.beginPath(); c.moveTo(-p.r*.5,-p.r*.3); c.lineTo(p.r*.2,-p.r*.62); c.lineTo(p.r*.42,-p.r*.05); c.closePath(); c.fillStyle='rgba(176,176,190,'+(.34*l)+')'; c.fill(); } c.restore(); });
  debu.forEach(function(d){ c.globalAlpha=Math.sin(Math.min(1,d.u/d.h)*Math.PI)*.085; c.drawImage(awanDebu(m>.5?'92,82,74':k.awan>.6?'170,167,162':'214,186,158'),d.x-d.r,d.y-d.r,d.r*2,d.r*2); });
  c.globalAlpha=1; c.globalCompositeOperation='lighter';
  var gelap=Math.max(m,k.hujan*.45,k.kabut*.6), kd=Math.pow(Math.max(0,Math.sin(gt*5.2)),3); sinar(777,235+gy,26+gelap*70,'255,150,30',(.35+.5*gelap)*kd);
  sinar(973,568+gy,40+gelap*95,'255,240,205',gelap*.95); sinar(1131,562+gy,34+gelap*80,'255,240,205',gelap*.9); [[937,217],[1001,229],[1020,234],[1042,240]].forEach(function(l){ sinar(l[0],l[1]+gy,15,'255,165,60',gelap*.8); });
  if(gelap>.05){ c.save(); c.translate(1120,668); c.scale(1,.3); sinar(0,0,250,'255,232,190',gelap*.5); c.restore(); }
  if(m>.5&&Math.floor(gt)%9<4) for(i=0;i<5;i++){ var h=Math.random(); sinar(1147+acak(-1,1)*h*h*50,20+h*280,5,'255,250,225',(m-.5)*1.7); }
  c.globalCompositeOperation='source-over';
  if(k.kabut){ for(i=0;i<3;i++){ var fx=((gt*(9+i*5)*k.arah+i*430)%1700+1700)%1700-250, f=c.createRadialGradient(fx,330+i*70,0,fx,330+i*70,420); f.addColorStop(0,'rgba(205,210,216,'+k.kabut*.42*(1-m*.6)+')'); f.addColorStop(1,'rgba(205,210,216,0)'); c.fillStyle=f; c.fillRect(0,0,W,H); } c.fillStyle='rgba(200,206,212,'+k.kabut*.26*(1-m*.7)+')'; c.fillRect(0,0,W,H); }
  if(k.hujan){ var jml=Math.round(70+k.hujan*330), mr=k.arah*(.08+k.angin*.55); while(tetes.length<jml) tetes.push({x:acak(-200,W+200),y:acak(-H,H),d:acak(.35,1)}); tetes.length=jml;
    [[.35,.6,.8,.2],[.6,.8,1.1,.3],[.8,1,1.6,.42]].forEach(function(l){ c.beginPath(); tetes.forEach(function(r){ if(r.d<l[0]||r.d>=l[1]) return; r.y+=1150*r.d*dt; r.x+=1150*r.d*mr*dt; if(r.y>H*(.62+r.d*.4)){ if(r.d>.6&&cip.length<70) cip.push([r.x,Math.min(H-3,r.y),0]); r.y=acak(-160,-10); r.x=acak(-250,W+250); } var p=26*r.d+k.hujan*12; c.moveTo(r.x,r.y); c.lineTo(r.x-p*mr,r.y-p); }); c.lineWidth=l[2]; c.strokeStyle='rgba(214,226,240,'+l[3]*(1-m*.25)+')'; c.stroke(); });
    c.strokeStyle='rgba(220,230,240,.4)'; c.lineWidth=1; for(i=cip.length;i--;){ p=cip[i]; p[2]+=dt*4; if(p[2]>1){ cip.splice(i,1); continue; } c.globalAlpha=1-p[2]; c.beginPath(); c.ellipse(p[0],p[1],2+p[2]*8,1+p[2]*2.6,0,0,7); c.stroke(); } c.globalAlpha=1; }
  if(kilat>0){ c.fillStyle='rgba(225,232,255,'+Math.max(0,Math.sin(kilat*13))*kilat*.5+')'; c.fillRect(0,0,W,H); }
}

/* ---- suara: mesin (berulang), hidrolik, batu, hujan, guntur ---- */
var AC=null, induk, M={}, buf={}, loopM=null, loopH=null;
function nyala(){ try{ return localStorage.getItem('sunSuaraMuat')!=='0'&&(!window.sunSuaraNyala||window.sunSuaraNyala()); }catch(e){ return true; } }
function siapAudio(){ if(AC) return AC.resume(); var X=window.AudioContext||window.webkitAudioContext; if(!X) return; AC=new X(); induk=AC.createGain(); induk.gain.value=0; induk.connect(AC.destination);
  ['mesin.mp3','hidrolik.mp3','batu1.mp3','batu2.mp3','batu3.mp3','guntur.mp3'].forEach(function(n){ fetch(DIR+n).then(function(r){ return r.arrayBuffer(); }).then(function(b){ return new Promise(function(o,g){ AC.decodeAudioData(b,o,g); }); }).then(function(b){ buf[n]=b; }).catch(function(){}); });
  var n=AC.sampleRate*2, h=AC.createBuffer(1,n,AC.sampleRate), d=h.getChannelData(0), y=0; for(var i=0;i<n;i++){ var w=Math.random()*2-1; y+=.35*(w-y); d[i]=y*.6; } buf.hujan=h; return AC.resume(); }
function putar(n,v,ulang){ if(!AC||!buf[n]) return null; var s=AC.createBufferSource(), g=AC.createGain(); s.buffer=buf[n]; g.gain.value=v; if(ulang){ s.loop=true; if(n==='mesin.mp3'){ var p=buf[n].duration; s.loopStart=.08; s.loopEnd=.08+Math.floor((p-.12)/(6/34.5))*(6/34.5); } } s.connect(g); g.connect(induk); s.start(0,ulang?.08:0); s.g=g; return s; }
function bunyi(n,v){ if(sisaBunyi>0&&nyala()&&AC&&AC.state==='running') putar(n,v); }
function volume(k){ if(!AC) return; var on=jalan&&tampak&&!document.hidden&&sisaBunyi>0&&nyala(); induk.gain.setTargetAtTime(on?.55:0,AC.currentTime,on?.25:.4);
  if(on){ if(!loopM) loopM=putar('mesin.mp3',.5,true); if(!loopH&&buf.hujan) loopH=putar('hujan',0,true); if(loopH) loopH.g.gain.setTargetAtTime(k.hujan*.5,AC.currentTime,.6); }
  else if(loopM&&(!volume.mati)){ volume.mati=setTimeout(function(){ volume.mati=0; if(induk.gain.value<.02){ [loopM,loopH].forEach(function(s){ try{ s&&s.stop(); }catch(e){} }); loopM=loopH=null; AC.suspend(); } },2500); } }
function tombol(){ var b=node.querySelector('.adB'), on=nyala()&&sisaBunyi>0; b.setAttribute('aria-pressed',on); b.setAttribute('aria-label',on?'Matikan suara muat':'Nyalakan suara muat'); b.classList.toggle('mati',!on); }
/* suara baru boleh keluar setelah layar disentuh (aturan iPad, iPhone, Android) */
document.addEventListener('pointerup',function(ev){ if(!ev.isTrusted||!node||!node.isConnected||!nyala()) return; if(!AC&&jalan&&tampak){ siapAudio(); sisaBunyi=3; tombol(); } },true);

/* ---- putaran layar ---- */
function lihat(){ return node&&node.isConnected&&node.offsetParent!==null; }
function detak(ts){
  if(!jalan) return; if(!lihat()||document.hidden||!tampak){ jalan=false; volume(keadaan()); return; } requestAnimationFrame(detak);
  if(ts-lalu<30) return; var dt=Math.min(.06,(ts-lalu)/1000||.033), k=keadaan(); lalu=ts; t0+=dt; if(t0>=PUTAR){ t0-=PUTAR; sudahBunyi={}; putaran++; if(sisaBunyi>0){ sisaBunyi--; tombol(); } }
  var e=function(n,s,f){ if(t0>=s&&!sudahBunyi[n]){ sudahBunyi[n]=1; f(); } }; e('h1',.05,function(){ bunyi('hidrolik.mp3',.5); }); e('b',2.4,function(){ bunyi('batu'+(putaran%3+1)+'.mp3',1); }); e('h2',4.95,function(){ bunyi('hidrolik.mp3',.42); });
  langkah(dt,t0,k); gambar(t0,k,dt); if(putaran!==detak.p||Math.floor(ts/500)!==detak.v){ detak.v=Math.floor(ts/500); detak.p=putaran; volume(k); } if(Math.floor(ts/60000)!==detak.m){ detak.m=Math.floor(ts/60000); ambil(); }
}
function ukur(){ if(!node||!node.clientWidth) return; var w=Math.min(W,Math.round(node.clientWidth*Math.min(2,window.devicePixelRatio||1))); if(Math.abs(cv.width-w)>2){ cv.width=w; cv.height=Math.round(w*H/W); } }
function mulai(){ if(!node||!lihat()) return; ukur(); ambil(); if(tenang){ var u=0, g=function(){ if(susun(keadaan())) gambar(3.2,keadaan(),0); if(!kunciDasar&&u++<40) setTimeout(g,250); }; g(); return; } if(jalan||document.hidden||!tampak) return; jalan=true; lalu=performance.now(); requestAnimationFrame(detak); }
function buat(){
  node=document.createElement('section'); node.className='panel adegan'; node.setAttribute('aria-label','Pemuatan batu dan cuaca lokasi');
  node.innerHTML='<div class="adG"><canvas width="780" height="439" role="img" aria-label="Excavator memuat batu ke truk PT SUN"></canvas><button type="button" class="adB" aria-pressed="false"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="currentColor"/><path class="n" d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/><path class="x" d="M16 9.500l5 5M21 9.500l-5 5"/></svg></button></div><div class="adC"></div>';
  cv=node.querySelector('canvas'); c=cv.getContext('2d'); panel(); tombol();
  node.querySelector('.adB').onclick=function(){ var on=nyala()&&sisaBunyi>0; try{ localStorage.setItem('sunSuaraMuat',on?'0':'1'); }catch(e){} if(on) sisaBunyi=0; else { if(window.sunSuaraNyala&&!window.sunSuaraNyala()) window.sunSuaraNyala(true); siapAudio(); sisaBunyi=6; } tombol(); volume(keadaan()); };
  if(window.IntersectionObserver) new IntersectionObserver(function(e){ tampak=e[e.length-1].isIntersecting; if(tampak) mulai(); }).observe(node); window.addEventListener('resize',function(){ ukur(); if(tenang) mulai(); });
  document.addEventListener('visibilitychange',function(){ if(!document.hidden) mulai(); else if(AC) induk.gain.value=0; }); setInterval(function(){ if(!jalan) mulai(); },1500);
}
/** Dipanggil Beranda setiap digambar ulang. Kanvasnya satu dan dipindah, jadi geraknya tidak mulai dari awal. */
window.sunAdegan=function(w){ if(!w) return; if(!node) buat(); if(w.firstChild!==node) w.insertBefore(node,w.firstChild); mulai(); };
window.sunAdegan.uji=function(t){ t0=t; };
window.sunAdegan.status=function(){ return {jalan:jalan,t:t0,batu:P.length,suara:AC&&AC.state,sisa:sisaBunyi,buf:Object.keys(buf),gain:induk&&induk.gain.value,k:keadaan()}; };
})();
