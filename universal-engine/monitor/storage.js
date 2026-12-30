/* Dedicated local/session storage namespace for the New Year monitor edition.
 * The launcher uses the helper without installing it. The game installs before modules.
 */
(function (root) {
  "use strict";
  const PREFIX = "ue-monitor:v1:";
  const SAVE_KEY = "universal-engine:explorer:v0.7i";
  function keys(store) {
    const found = [];
    for (let i = 0; i < store.length; i++) {
      const key = store.key(i);
      if (key && key.startsWith(PREFIX)) found.push(key.slice(PREFIX.length));
    }
    return found;
  }
  function scope(store) {
    const methods = {
      getItem: key => store.getItem(PREFIX + String(key)),
      setItem: (key, value) => store.setItem(PREFIX + String(key), String(value)),
      removeItem: key => store.removeItem(PREFIX + String(key)),
      key: index => keys(store)[Number(index)] ?? null,
      clear: () => keys(store).forEach(key => store.removeItem(PREFIX + key))
    };
    const target = Object.create(null);
    return new Proxy(target, {
      get(_target, key) {
        if (key === "length") return keys(store).length;
        if (Object.hasOwn(methods, key)) return methods[key];
        if (typeof key === "symbol") return undefined;
        return methods.getItem(key) ?? undefined;
      },
      set(_target, key, value) { methods.setItem(key, value); return true; },
      deleteProperty(_target, key) { methods.removeItem(key); return true; },
      ownKeys() { return keys(store); },
      getOwnPropertyDescriptor(_target, key) {
        const value = methods.getItem(key);
        return value === null ? undefined : {configurable:true, enumerable:true, writable:true, value};
      }
    });
  }
  function readSave(store) {
    try {
      const data = JSON.parse(store.getItem(SAVE_KEY) || "null");
      return data?.format === "ue/explorer-demo" && data.version === 1 &&
        data.planet && data.explorer && data.universe ? data : null;
    } catch (_) { return null; }
  }
  const api = {PREFIX, SAVE_KEY, scope, readSave, active:false, ready:false};
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (!root?.location) return;
  root.ueMonitor = api;
  if (new URLSearchParams(root.location.search).get("edition") !== "monitor") return;
  root.document.documentElement.dataset.ueEdition = "monitor";
  api.active = true;
  try {
    const local = scope(root.localStorage), session = scope(root.sessionStorage);
    local.setItem("__probe", "1"); local.removeItem("__probe");
    Object.defineProperty(root, "localStorage", {configurable:true, value:local});
    Object.defineProperty(root, "sessionStorage", {configurable:true, value:session});
    if (root.localStorage !== local || root.sessionStorage !== session) throw Error("storage override failed");
    api.ready = true;
  } catch (error) {
    console.error("Monitor storage unavailable", error);
    root.location.replace("../monitor/?error=storage");
  }
})(typeof window === "undefined" ? null : window);
