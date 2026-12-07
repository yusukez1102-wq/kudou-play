import {LIMITS} from './experience-core.js';
// Canvas-only recordings: never call getDisplayMedia or getUserMedia.
export class HighlightLibrary{
 #startFailure='';

 constructor(canvas,{onChange=()=>{}}={}){this.lastError='';this.canvas=canvas;this.onChange=onChange;this.clips=[];this._message='自動ハイライトは設定で有効にできます（ゲーム画面のみ・無音）';this.enabled=false;this.recorder=null;this.urls=new Set();this.busy=false;this.nextAt=0;this.saveAfter=0;this.markedScore=0;this.closed=false;this.ready=this.open();}
 get message(){
  if(this.#startFailure||this.lastError)return this.#startFailure||this.lastError;
  if(this.recorder?.state==='recording')return '8秒の有界バッファでゲーム画面を記録中。良い場面のある区間だけ保存します（無音）';
  return this._message;
 }
 async open(){
  if(typeof indexedDB==='undefined'){
   this.lastError='動画の永続保存を利用できません';
   return;
  }
  let db;
  try{
   db=await new Promise((resolve,reject)=>{
    const request=indexedDB.open('kudou.highlights',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('clips',{keyPath:'id'});
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
   });
   if(this.closed){db.close();return;}
   const clips=await this.request('readonly',store=>store.getAll(null,32),db);
   if(this.closed){db.close();return;}
   const bounded=clips.filter(c=>c.blob instanceof Blob&&c.blob.size<=LIMITS.clipBytes&&
    Number.isFinite(c.id)&&Number.isFinite(c.duration)&&c.duration>0&&c.duration<=9&&
    Number.isFinite(c.score)&&c.score>=0&&c.blob.type.startsWith('video/webm')).sort((a,b)=>a.id-b.id);
   while(bounded.length>LIMITS.clips||bounded.reduce((n,c)=>n+c.blob.size,0)>LIMITS.clipBytes)bounded.shift();
   if(bounded.length!==clips.length){
    await new Promise((resolve,reject)=>{
     const tx=db.transaction('clips','readwrite'),store=tx.objectStore('clips');
     store.clear();
     for(const c of bounded)store.put(c);
     tx.oncomplete=resolve;
     tx.onerror=()=>reject(tx.error);
     tx.onabort=()=>reject(tx.error);
    });
   }
   if(this.closed){db.close();return;}
   this.clips=bounded;
   // Only a connection with a successfully loaded clip list may replace or delete clips.
   this.db=db;
   this._message='ゲーム画面のみを保存・最大3本／合計12MB';
  }catch{
   db?.close();
   if(this.closed)return;
   this.lastError='動画保存を開けません。容量やブラウザ設定を確認してください。';
  }
  this.onChange();
 }
 request(mode,fn,db=this.db){
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('clips',mode);
   const req=fn(tx.objectStore('clips'));
   let value;
   req.onsuccess=()=>value=req.result;
   req.onerror=()=>reject(req.error);
   tx.oncomplete=()=>resolve(value);
   tx.onerror=()=>reject(tx.error);
   tx.onabort=()=>reject(tx.error);
  });
 }
 configure(enabled){
  if(enabled&&!this.enabled)this.#startFailure='';
  this.enabled=enabled;
  if(!enabled)this.stop(false);
 }
 async trigger(score,now=performance.now()){this.markedScore=Math.max(this.markedScore,score);if(this.recorder?.state==='recording'&&now>=this.saveAfter){this.keep=true;return true;}return this.begin(score,now,true);}
 async tick(active){if(!active||!this.enabled||this.closed||this.#startFailure)return;if(!this.busy&&performance.now()>=this.nextAt)await this.begin(0,performance.now(),false);}
 async begin(score,now=performance.now(),marked=false){
  await this.ready;
  if(!this.enabled||this.busy||this.closed||this.#startFailure||now<this.nextAt)return false;
  if(typeof this.canvas.captureStream!=='function'||typeof MediaRecorder==='undefined'){
   return this.#blockStart('このブラウザはキャンバス録画に対応していません');
  }
  this.busy=true;
  this.keep=marked&&now>=this.saveAfter;
  this.startedAt=performance.now();
  this.markedScore=score;
  this.chunks=[];
  this.bytes=0;
  let stream;
  try{
   const mime=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(x=>MediaRecorder.isTypeSupported(x));
   if(!mime)throw Error();
   stream=this.canvas.captureStream(24);
   this.recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:900000});
   this.recorder.ondataavailable=e=>{
    this.bytes+=e.data.size;
    if(this.bytes>LIMITS.clipBytes/2){
     this.keep=false;
     this.stop(false);
     this.lastError='録画が上限に達したため破棄しました';
    }else if(e.data.size)this.chunks.push(e.data);
   };
   this.recorder.onerror=()=>{
    this.lastError='録画できませんでした';
    this.stop(false);
   };
   this.recorder.onstop=async()=>{
    const elapsedMs=performance.now()-this.startedAt;
    if(elapsedMs>9000){
     this.keep=false;
     this.lastError='録画処理が遅れたため、この区間は破棄しました';
    }
    clearTimeout(this.timer);
    stream.getTracks().forEach(t=>t.stop());
    const chunks=this.chunks;
    this.chunks=[];
    this.recorder=null;
    try{
     if(this.keep&&chunks.length&&this.db){
      const blob=new Blob(chunks,{type:mime});
      const clip={id:Date.now(),blob,score:this.markedScore,duration:elapsedMs/1000,type:mime};
      const existing=[...this.clips,clip];
      while(existing.length>LIMITS.clips||existing.reduce((n,c)=>n+c.blob.size,0)>LIMITS.clipBytes)existing.shift();
      await new Promise((resolve,reject)=>{
       const tx=this.db.transaction('clips','readwrite'),store=tx.objectStore('clips');
       store.clear();
       for(const c of existing)store.put(c);
       tx.oncomplete=resolve;
       tx.onerror=()=>reject(tx.error);
       tx.onabort=()=>reject(tx.error);
      });
      this.clips=existing;
      this.lastError='';
      this.saveAfter=performance.now()+45000;
      this._message='移動の良い場面を含む短いハイライトを保存しました（ゲーム画面・無音）';
     }
    }catch{
     this.lastError='動画を保存できませんでした。容量を確認してください。';
    }finally{
     this.busy=false;
     this.onChange();
    }
   };
   this.recorder.start(500);
  }catch{
   return this.#blockStart('録画開始に失敗しました。現在のブラウザでは利用できません。',stream);
  }
  this.timer=setTimeout(()=>this.stop(true),8000);
  this.nextAt=now+8000;
  this.onChange();
  return true;
 }
 #blockStart(message,stream){
  this.#startFailure=message;
  this.busy=false;
  this.recorder=null;
  stream?.getTracks().forEach(t=>t.stop());
  this.onChange();
  return false;
 }
 stop(keep=false){if(!keep)this.keep=false;clearTimeout(this.timer);if(this.recorder?.state==='recording')this.recorder.stop();}
 url(clip){const url=URL.createObjectURL(clip.blob);this.urls.add(url);return url;}
 release(url){URL.revokeObjectURL(url);this.urls.delete(url);}
 async remove(id){if(!this.db||this.closed)return false;try{await this.request('readwrite',s=>s.delete(id));this.clips=this.clips.filter(c=>c.id!==id);this.onChange();return true;}catch{this.lastError='削除できませんでした';this.onChange();return false;}}
 dispose(){this.closed=true;this.stop(false);for(const url of this.urls)URL.revokeObjectURL(url);this.urls.clear();this.db?.close();}
 snapshot(){return {recording:this.busy,enabled:this.enabled,count:this.clips.length,bytes:this.clips.reduce((n,c)=>n+c.blob.size,0),message:this.message,clips:this.clips.map(({id,score,duration,blob})=>({id,score,duration,bytes:blob.size}))};}
}
