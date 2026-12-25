/* Pembaca angka No. SJB di bawah barcode DO. Jalan di HP sendiri (tidak ada foto yang dikirim ke luar), di jalur terpisah supaya layar tetap lancar.
   Model: PaddleOCR PP-OCRv4 (Apache-2.0), mesin: onnxruntime-web 1.17.3 (MIT). Barcodenya sendiri tidak dibaca. */
importScripts('ort.wasm.min.js');
ort.env.wasm.numThreads=1; ort.env.wasm.wasmPaths=new URL('.',location.href).href;
var KC={"0":26,"1":93,"2":25,"3":94,"4":632,"5":631,"6":933,"7":29,"8":27,"9":1109,"A":1221,"B":3588,"C":4244,"D":1220,"E":4381,"F":1219,"G":5128,"H":425,"I":3587,"J":2697,"K":5193,"L":3506,"M":3639,"N":3589,"O":4741,"P":1310,"Q":4731,"R":5127,"S":1217,"T":1381,"U":4497,"V":5405,"W":5033,"X":5200,"Y":1218,"Z":4136,".":466,",":34}, HURUF=Object.keys(KC), IDX=HURUF.map(function(c){return KC[c];}), siap=null;
function muat(){ return siap||(siap=Promise.all(['cari.onnx','baca.onnx'].map(function(f){ return fetch(f).then(function(r){ if(!r.ok) throw new Error('unduh'); return r.arrayBuffer(); }).then(function(b){ return ort.InferenceSession.create(b,{executionProviders:['wasm'],graphOptimizationLevel:'all'}); }); })).catch(function(x){ siap=null; throw x; })); }
/* ambil satu titik warna (bilinear) dari foto g ke t[o..], sudah dinormalkan */
function titik(g,x,y,t,o,L,m,s){ var W=g.width,H=g.height,d=g.data; x=x<0?0:x>W-1.001?W-1.001:x; y=y<0?0:y>H-1.001?H-1.001:y; var x0=x|0,y0=y|0,a=x-x0,b=y-y0,i=(y0*W+x0)*4,j=i+(x0<W-1?4:0),k=i+(y0<H-1?W*4:0),l=k+(j-i); for(var c=0;c<3;c++){ var q=2-c; /* BGR */ t[o+c*L]=((d[i+q]*(1-a)+d[j+q]*a)*(1-b)+(d[k+q]*(1-a)+d[l+q]*a)*b)/255*s[c]-m[c]; } }
var M1=[.485/.229,.456/.224,.406/.225],S1=[1/.229,1/.224,1/.225],M2=[1,1,1],S2=[2,2,2];
/* cari baris tulisan: peta peluang -> gumpalan -> sumbu panjangnya + garis tengah yang mengikuti lengkungan kertas */
async function cariBaris(g,sisi){
  var r=Math.min(1,sisi/Math.max(g.width,g.height)), w=Math.max(32,Math.round(g.width*r/32)*32), h=Math.max(32,Math.round(g.height*r/32)*32), L=w*h, t=new Float32Array(L*3), kx=g.width/w, ky=g.height/h, n=r<.6?2:1;
  for(var y=0;y<h;y++) for(var x=0;x<w;x++){ if(n===1) titik(g,(x+.5)*kx-.5,(y+.5)*ky-.5,t,y*w+x,L,M1,S1); else { var o=y*w+x, u=titikRata(g,x*kx,y*ky,kx,ky); for(var c=0;c<3;c++) t[o+c*L]=u[c]/255*S1[c]-M1[c]; } }
  var s=(await muat())[0], f={}; f[s.inputNames[0]]=new ort.Tensor('float32',t,[1,3,h,w]); var P=(await s.run(f))[s.outputNames[0]].data, lihat=new Uint8Array(L), B=[], T=[];
  for(var i=0;i<L;i++){ if(lihat[i]||P[i]<.25) continue; var A=[],jum=0; T.push(i); lihat[i]=1; while(T.length){ var p=T.pop(); A.push(p); jum+=P[p]; var px=p%w; for(var dy=-1;dy<2;dy++) for(var dx=-1;dx<2;dx++){ var q=p+dy*w+dx, qx=px+dx; if(q<0||q>=L||qx<0||qx>=w||lihat[q]||P[q]<.25) continue; lihat[q]=1; T.push(q); } }
    if(A.length<30||jum/A.length<.4) continue; var b=sumbu(A,w,kx,ky); if(b&&b.p/b.t>=4) B.push(b); }
  return B;
}
function titikRata(g,x,y,kx,ky){ var W=g.width,H=g.height,d=g.data,a=[0,0,0],n=0,x1=Math.min(W,Math.ceil(x+kx)),y1=Math.min(H,Math.ceil(y+ky)); for(var j=y|0;j<y1;j++) for(var i=x|0;i<x1;i++){ var o=(j*W+i)*4; a[0]+=d[o+2]; a[1]+=d[o+1]; a[2]+=d[o]; n++; } return [a[0]/n,a[1]/n,a[2]/n]; }
function sumbu(A,w,kx,ky){ var n=A.length,mx=0,my=0,i; for(i=0;i<n;i++){ mx+=A[i]%w; my+=(A[i]/w|0); } mx/=n; my/=n; var a=0,b=0,c=0; for(i=0;i<n;i++){ var x=(A[i]%w-mx)*kx,y=((A[i]/w|0)-my)*ky; a+=x*x; b+=x*y; c+=y*y; } var s=.5*Math.atan2(2*b,a-c), cs=Math.cos(s), sn=Math.sin(s), u0=1e9,u1=-1e9,v0=1e9,v1=-1e9,U=new Float32Array(n),V=new Float32Array(n);
  for(i=0;i<n;i++){ var X=(A[i]%w+.5-mx-.5)*kx,Y=((A[i]/w|0)-my)*ky,u=X*cs+Y*sn,v=-X*sn+Y*cs; U[i]=u; V[i]=v; if(u<u0)u0=u; if(u>u1)u1=u; if(v<v0)v0=v; if(v>v1)v1=v; }
  var K=9, lo=[],hi=[],z=(u1-u0)/K||1; for(i=0;i<K;i++){ lo.push(1e9); hi.push(-1e9); } for(i=0;i<n;i++){ var k=Math.min(K-1,((U[i]-u0)/z)|0); if(V[i]<lo[k])lo[k]=V[i]; if(V[i]>hi[k])hi[k]=V[i]; }
  var tg=[],tb=[]; for(i=0;i<K;i++){ if(hi[i]<lo[i]){ lo[i]=i?lo[i-1]:0; hi[i]=i?hi[i-1]:0; } tg.push((lo[i]+hi[i])/2); tb.push(hi[i]-lo[i]+ky); } var ur=tb.slice().sort(function(p,q){return p-q;}), t=ur[K>>1];
  return {x:(mx+.5)*kx,y:(my+.5)*ky,cs:cs,sn:sn,u0:u0,u1:u1,v:(v0+v1)/2,p:u1-u0+kx,t:t,tg:tg}; }
/* potong satu baris jadi gambar tinggi 48; lengkung=1 mengikuti garis tengah; balik=1 dibaca dari arah sebaliknya */
async function bacaBaris(g,b,lengkung,balik,lebar){
  var d=b.t*(lebar||.62), t=b.t+2*d, p=b.p+2*d*1.1, H=48, W=Math.max(64,Math.min(1600,Math.round(p/t*H/8)*8)), L=W*H, a=new Float32Array(L*3), K=b.tg.length, kasar=t/H>2.2;
  for(var i=0;i<W;i++){ var u=b.u0-d*1.1+(i+.5)/W*p, f=Math.max(0,Math.min(K-1,(u-b.u0)/(b.u1-b.u0||1)*K-.5)), k=f|0, m=lengkung?b.tg[k]*(1-(f-k))+b.tg[Math.min(K-1,k+1)]*(f-k):b.v;
    for(var j=0;j<H;j++){ var v=m+((j+.5)/H-.5)*t, x=b.x+u*b.cs-v*b.sn, y=b.y+u*b.sn+v*b.cs, o=balik?(H-1-j)*W+(W-1-i):j*W+i; if(!kasar) titik(g,x,y,a,o,L,M2,S2); else { var z=t/H/2, q=titikRata(g,Math.max(0,x-z),Math.max(0,y-z),2*z,2*z); for(var c=0;c<3;c++) a[o+c*L]=q[c]/127.5-1; } } }
  var s=(await muat())[1], F={}; F[s.inputNames[0]]=new ort.Tensor('float32',a,[1,3,H,W]); var O=(await s.run(F))[s.outputNames[0]], N=O.dims[1], C=O.dims[2], D=O.data, h='', pr=[], lalu=-1;
  for(var n=0;n<N;n++){ var mx=D[n*C],mi=-1; for(var e=0;e<IDX.length;e++){ var w=D[n*C+IDX[e]]; if(w>mx||(mi<0&&w>.2)){ mx=w; mi=e; } } if(mi>=0&&mi!==lalu){ h+=HURUF[mi]; pr.push(mx); } else if(mi>=0&&mi===lalu&&mx>pr[pr.length-1]) pr[pr.length-1]=mx; lalu=mi; }
  return {h:h,p:pr}; }
/* No. SJB = 2 huruf/angka + YYMMDDHHMMSS, lalu 5 angka transportir + berat. Tanggalnya harus masuk akal: salah baca langsung ketahuan. */
var GANTI={O:'0',D:'0',Q:'0',U:'0',I:'1',L:'1',J:'1',Z:'2',S:'5',B:'8',G:'6',A:'4',T:'7'};
function angka(s){ return s.replace(/[A-Z]/g,function(c){ return GANTI[c]||c; }); }
function cocok(r,kini){ var s=r.h.replace(/,/g,'.'), hasil=null; for(var i=0;i+14<=s.length;i++){ if(!/[A-Z]/.test(s[i])) continue; var w=angka(s.substr(i+2,12)); if(!/^\d{12}$/.test(w)) continue; var j='20'+w.slice(0,2)+'-'+w.slice(2,4)+'-'+w.slice(4,6)+'T'+w.slice(6,8)+':'+w.slice(8,10), z=Date.parse(j+':00Z'); if(isNaN(z)||new Date(z).toISOString().slice(0,16)!==j||Number(w.slice(10))>59||z>kini+864e5||z<kini-400*864e5) continue;
    var sisa=angka(s.slice(i+14)), m=sisa.match(/^\d{4,5}(\d{2}\.\d{1,3})(?!\d)/), ton=m?Number(m[1]):null, ak=i+14+(m?m[0].length:0), y=Math.min.apply(null,r.p.slice(i,ak)), h2=s[i+1]; if(ton!=null&&(ton<1||ton>100)) ton=null; if(/[OQ]/.test(h2)) h2='0';
    var c={no:s[i]+h2+w,jam:j,ton:ton,teksTon:m?m[1]:'',yakin:y}; if(!hasil||(c.ton!=null)>(hasil.ton!=null)||((c.ton!=null)===(hasil.ton!=null)&&c.yakin>hasil.yakin)) hasil=c; } return hasil; }
/* perjelas: kontras setempat, untuk foto gelap, bayangan lipatan, atau tinta pudar */
function perjelas(g){ var W=g.width,H=g.height,d=g.data,n=W*H,a=new Float32Array(n),R=Math.max(12,Math.round(Math.max(W,H)/50)),i,x,y; for(i=0;i<n;i++) a[i]=d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11; var k=function(s){ var t=new Float32Array(n),j; for(y=0;y<H;y++){ var q=0,c=0; for(x=-R;x<W;x++){ if(x+R<W){ q+=s[y*W+x+R]; c++; } if(x-R-1>=0){ q-=s[y*W+x-R-1]; c--; } if(x>=0) t[y*W+x]=q/c; } } var u=new Float32Array(n); for(x=0;x<W;x++){ q=0;c=0; for(y=-R;y<H;y++){ if(y+R<H){ q+=t[(y+R)*W+x]; c++; } if(y-R-1>=0){ q-=t[(y-R-1)*W+x]; c--; } if(y>=0) u[y*W+x]=q/c; } } return u; };
  var m=k(a), b=new Float32Array(n); for(i=0;i<n;i++) b[i]=Math.abs(a[i]-m[i]); var v=k(b), o=new Uint8ClampedArray(n*4); for(i=0;i<n;i++){ var z=190+(a[i]-m[i])/(v[i]+4)*55; o[i*4]=o[i*4+1]=o[i*4+2]=z; o[i*4+3]=255; } return {data:o,width:W,height:H}; }
async function baca(g,kini,kabar){
  var suara={}, terbaik=function(){ var L=Object.keys(suara).map(function(k){return suara[k];}); L.sort(function(a,b){ return b.n-a.n||b.yakin-a.yakin; }); return L; }, mulai=Date.now(), dicoba=0;
  var masuk=function(c){ if(!c) return null; var s=suara[c.no]||(suara[c.no]={no:c.no,jam:c.jam,ton:null,teksTon:'',tT:{},yakin:0,n:0}); s.n+=c.yakin; if(c.yakin>s.yakin) s.yakin=c.yakin; if(c.ton!=null){ var t=s.tT[c.teksTon]=(s.tT[c.teksTon]||0)+c.yakin; if(s.ton==null||t>=(s.tT[s.teksTon]||0)){ s.ton=c.ton; s.teksTon=c.teksTon; } } return c.ton!=null&&c.yakin>.9?s:null; };
  var tahap=[[g,1280],[g,1920],[null,1280],[g,800],[null,1920]], jelas=null;
  for(var q=0;q<tahap.length;q++){ if(Date.now()-mulai>40000) break; var F=tahap[q][0]||(jelas=jelas||perjelas(g)); if(kabar) kabar(q); var B=(await cariBaris(F,tahap[q][1])).filter(function(b){return b.p/b.t>=(q<2?6:4.5);}).sort(function(a,b){ return Math.abs(Math.log(a.p/a.t/13))-Math.abs(Math.log(b.p/b.t/13)); }).slice(0,q<2?26:34);
    for(var i=0;i<B.length;i++){ var b=B[i], tegak=Math.abs(b.sn)>.75, ada=0, C=[[0,0],[1,0],[0,1],[1,1]]; for(var c=0;c<C.length;c++){ if(c>=2&&!tegak&&q!==1&&q!==3&&!ada){ /* terbalik: dicoba di putaran kedua saja */ break; } var r=await bacaBaris(F,b,C[c][0],C[c][1],q%2?.5:.62); dicoba++; var k=cocok(r,kini), y=masuk(k); if(k) ada=1; if(y) return hasil(y,terbaik()); if(!k&&c===0&&r.h.length<9&&!tegak&&q!==1) break; if(k&&c%2===1) break; if(!k&&c===0&&angka(r.h).replace(/\D/g,'').length<9&&!(tegak||q===1||q===3)) break; } }
    var t=terbaik(); if(t.length&&t[0].n>1.5&&t[0].ton!=null) return hasil(t[0],t); }
  t=terbaik(); return t.length?hasil(t[0],t):null;
}
function hasil(s,L){ return {no:s.no,jam:s.jam,ton:s.ton,teksTon:s.teksTon,ragu:s.yakin<.75||(L.length>1&&L[1].n>s.n*.6)}; }
onmessage=async function(ev){ var d=ev.data; try{ await muat(); if(d.pemanasan){ postMessage({no:d.no,r:1}); return; } postMessage({no:d.no,tahap:-1}); var r=await baca({data:new Uint8ClampedArray(d.g),width:d.w,height:d.h},d.kini,function(q){ postMessage({no:d.no,tahap:q}); }); postMessage({no:d.no,r:r}); }catch(x){ postMessage({no:d.no,galat:String(x&&x.message||x)}); } };
