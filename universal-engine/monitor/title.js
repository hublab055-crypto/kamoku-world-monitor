(() => {
  const newButton = document.getElementById("new");
  const loadButton = document.getElementById("load");
  const message = document.getElementById("message");
  const game = "../planet-explorer/?edition=monitor&start=";
  let store, session;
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
      store.clear();
      session.clear();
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
