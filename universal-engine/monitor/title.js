(() => {
  const newButton = document.getElementById("new");
  const loadButton = document.getElementById("load");
  const message = document.getElementById("message");
  const game = "../planet-explorer/?edition=monitor&start=";
  let store, session;
  const musicButton=document.getElementById("title-music");
  let musicContext=null,musicSource=null,musicGain=null,musicBuffer=null,musicLoading=false,musicWanted=false;
  function stopTitleMusic(){
    musicWanted=false;
    if(musicSource){try{musicSource.stop();}catch(_){}musicSource=null;}
    if(musicButton){musicButton.textContent="♫ テーマ曲を聴く";musicButton.setAttribute("aria-pressed","false");}
  }
  musicButton?.addEventListener("click",async()=>{
    if(musicWanted){stopTitleMusic();return;}
    musicWanted=true;musicButton.textContent="♫ 停止";musicButton.setAttribute("aria-pressed","true");
    try{
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio)throw Error("Audio unavailable");
      musicContext??=new Audio();
      await musicContext.resume();
      if(!musicBuffer){
        if(musicLoading)return;
        musicLoading=true;
        try{
          const response=await fetch("../planet-explorer/ue-bright-opening.b64?v=20270101-family");
          if(!response.ok)throw Error("Theme unavailable");
          const bytes=Uint8Array.from(atob((await response.text()).trim()),c=>c.charCodeAt(0));
          musicBuffer=await musicContext.decodeAudioData(bytes.buffer);
        }finally{musicLoading=false;}
      }
      if(!musicWanted||musicSource)return;
      const source=musicContext.createBufferSource();source.buffer=musicBuffer;
      const gain=musicContext.createGain();musicGain=gain;gain.gain.value=0;source.connect(gain);gain.connect(musicContext.destination);
      musicSource=source;source.onended=()=>{if(musicSource===source)stopTitleMusic();};
      const t=musicContext.currentTime;gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.32,t+1.4);source.start();
    }catch(_){stopTitleMusic();message.textContent="テーマ曲を再生できませんでした。";}
  });
  window.addEventListener("pagehide",stopTitleMusic);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stopTitleMusic();});
  function refresh(event) {
    try {
      store = ueMonitor.scope(window.localStorage);
      session = ueMonitor.scope(window.sessionStorage);
      if (event?.type !== "storage") { store.setItem("__probe", "1"); store.removeItem("__probe"); }
      newButton.disabled = false;
      loadButton.disabled = !ueMonitor.readSave(store);
    } catch (_) {
      newButton.disabled = loadButton.disabled = true;
      message.textContent = "保存領域を使用できません。ブラウザの設定を確認してください。";
    }
  }
  newButton.addEventListener("click", () => {
    if (ueMonitor.readSave(store) && !confirm("新しく開始すると、体験版の前回のセーブが消去されます。よろしいですか？")) return;
    try {
      const audioSettings=store.getItem("ue-adaptive-audio-v1");
      store.clear();
      if(audioSettings!==null)store.setItem("ue-adaptive-audio-v1",audioSettings);
      session.clear();
      stopTitleMusic();
      location.assign(game + "new");
    } catch (_) { message.textContent = "新しいゲームを開始できません。"; }
  });
  loadButton.addEventListener("click", () => {
    if (ueMonitor.readSave(store)) location.assign(game + "load");
    else { refresh(); message.textContent = "読み込めるセーブデータがありません。"; }
  });
  if (new URLSearchParams(location.search).get("error") === "storage") message.textContent = "保存領域を準備できませんでした。";
  window.addEventListener("pageshow", refresh);
  window.addEventListener("storage", event => {
    if (event.key === null || event.key === ueMonitor.PREFIX + ueMonitor.SAVE_KEY) refresh(event);
  });
  refresh();
})();
