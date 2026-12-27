(function () {
  'use strict';

  var HEADER_SIZE = 4096;
  var SAVE_FILE = /^PLAY\d*\.INF$/;

  function isBpb(view, at) {
    if (at + 64 > view.byteLength) return false;
    var ss = view.getUint16(at + 11, true);
    var spc = view.getUint8(at + 13);
    var fats = view.getUint8(at + 16);
    return [256, 512, 1024, 2048].indexOf(ss) >= 0 &&
      spc > 0 && (spc & (spc - 1)) === 0 &&
      view.getUint16(at + 14, true) > 0 &&
      (fats === 1 || fats === 2) &&
      view.getUint16(at + 17, true) > 0 &&
      view.getUint16(at + 22, true) > 0;
  }

  function findVolume(view) {
    var hasHeader = view.getUint32(8, true) === HEADER_SIZE &&
      [128, 256, 512, 1024].indexOf(view.getUint32(16, true)) >= 0;
    var base = hasHeader ? HEADER_SIZE : 0;
    if (isBpb(view, base)) return base;
    if (!hasHeader) return -1;

    var ss = view.getUint32(16, true);
    var spt = view.getUint32(20, true);
    var heads = view.getUint32(24, true);
    if (ss < 256 || view.getUint16(base + ss - 2, true) !== 0xAA55) return -1;
    for (var i = 0; i < 16; i++) {
      var entry = base + ss + i * 32;
      if (view.getUint8(entry) === 0) continue;
      var lba = (view.getUint16(entry + 10, true) * heads + view.getUint8(entry + 9)) * spt +
        view.getUint8(entry + 8);
      if (isBpb(view, base + lba * ss)) return base + lba * ss;
    }
    return -1;
  }

  function openVolume(bytes) {
    var view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    var base = findVolume(view);
    if (base < 0) return null;

    var ss = view.getUint16(base + 11, true);
    var spc = view.getUint8(base + 13);
    var reserved = view.getUint16(base + 14, true);
    var fats = view.getUint8(base + 16);
    var rootEntries = view.getUint16(base + 17, true);
    var spf = view.getUint16(base + 22, true);
    var total = view.getUint16(base + 19, true) || Math.floor((bytes.length - base) / ss);
    var rootSectors = Math.ceil(rootEntries * 32 / ss);
    var clusters = Math.floor((total - reserved - fats * spf - rootSectors) / spc);
    var fat = base + reserved * ss;
    var root = fat + fats * spf * ss;
    var data = root + rootSectors * ss;
    var fat12 = clusters < 4085;
    var clusterSize = spc * ss;

    function next(c) {
      if (!fat12) return view.getUint16(fat + c * 2, true);
      var pair = view.getUint16(fat + (c * 3 >> 1), true);
      return c & 1 ? pair >> 4 : pair & 0xFFF;
    }

    var files = {};
    for (var i = 0; i < rootEntries; i++) {
      var at = root + i * 32;
      var first = bytes[at];
      if (first === 0) break;
      if (first === 0xE5 || bytes[at + 11] & 0x18) continue;
      var raw = String.fromCharCode.apply(null, bytes.subarray(at, at + 11));
      var name = raw.slice(0, 8).trim() + '.' + raw.slice(8).trim();
      if (!SAVE_FILE.test(name)) continue;

      var size = view.getUint32(at + 28, true);
      var cluster = view.getUint16(at + 26, true);
      var spans = [];
      for (var left = size; left > 0; left -= clusterSize) {
        if (cluster < 2 || cluster >= clusters + 2) throw new Error(name + ': 클러스터 체인 손상');
        var start = data + (cluster - 2) * clusterSize;
        var end = start + Math.min(left, clusterSize);
        if (end > bytes.length) throw new Error(name + ': 디스크 범위 초과');
        spans.push([start, end]);
        cluster = next(cluster);
      }
      files[name] = { size: size, spans: spans };
    }
    return files;
  }

  function read(bytes, file) {
    var out = new Uint8Array(file.size);
    var pos = 0;
    file.spans.forEach(function (s) {
      out.set(bytes.subarray(s[0], s[1]), pos);
      pos += s[1] - s[0];
    });
    return out;
  }

  function writeSpans(bytes, file, content) {
    var pos = 0;
    file.spans.forEach(function (s) {
      bytes.set(content.subarray(pos, pos + s[1] - s[0]), s[0]);
      pos += s[1] - s[0];
    });
  }

  function isDebug() {
    return new URLSearchParams(location.search).has('debug');
  }

  function restore(bundled, savedBuffer, log) {
    var saved = new Uint8Array(savedBuffer);
    if (!saved.length) {
      log('[save] 저장된 디스크가 비어 있어 번들 디스크로 시작');
      return bundled;
    }
    if (isDebug()) return saved;
    try {
      var to = openVolume(bundled);
      if (!to) return bundled;
      var from = openVolume(saved);
      if (!from) throw new Error('저장된 디스크를 읽을 수 없음');
      var names = Object.keys(to);
      if (!names.length) throw new Error('세이브 파일 없음');

      var merged = bundled.slice();
      names.forEach(function (name) {
        if (!from[name] || from[name].size !== to[name].size) throw new Error(name + ': 세이브 형식 불일치');
        writeSpans(merged, to[name], read(saved, from[name]));
      });
      log('[save] 세이브 파일 ' + names.length + '개를 새 디스크로 옮김');
      return merged;
    } catch (e) {
      log('[save] 옮기기 실패, 저장된 디스크로 시작: ' + e);
      return saved;
    }
  }

  var IDB_NAME = 'gensei-saves';
  var IDB_STORE = 'disks';
  var BACKUP_PREFIX = 'backup-';
  var POLL_MS = 10000;
  var SETUP_RETRY_MS = 10;
  var SETUP_MAX_RETRIES = 200;

  var MSG = {
    NOT_LOADED: '세이브를 불러오지 못했습니다. 지금은 저장되지 않으니 새로고침해 주세요.',
    NOT_SAVED: '세이브가 저장되지 않았습니다. 새로고침한 뒤 다시 시작해 주세요.',
    SAVE_FAILED: '세이브 저장에 실패했습니다. 저장 공간을 확인해 주세요.',
    SAVED: '세이브 데이터가 저장되었습니다.',
  };

  var stopped = false;

  function openDB() {
    return new Promise(function (resolve, reject) {
      var req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = function () { req.result.createObjectStore(IDB_STORE); };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }

  function get(db, key) {
    return new Promise(function (resolve, reject) {
      var req = db.transaction(IDB_STORE).objectStore(IDB_STORE).get(key);
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }

  function write(db, action) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(IDB_STORE, 'readwrite');
      tx.oncomplete = function () { resolve(); };
      tx.onabort = tx.onerror = function () { reject(tx.error); };
      action(tx.objectStore(IDB_STORE));
    });
  }

  function put(db, key, value) {
    return write(db, function (store) { store.put(value, key); });
  }

  function backupOnce(db, key, value) {
    return write(db, function (store) {
      var req = store.get(BACKUP_PREFIX + key);
      req.onsuccess = function () {
        if (req.result !== undefined) return;
        try {
          store.put(value, BACKUP_PREFIX + key);
        } catch (e) {
          store.transaction.abort();
        }
      };
    });
  }

  function same(a, b) {
    if (a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }

  function diskKey(path) { return path.split('/').pop(); }

  function create(opt) {
    var disks = opt.disks.slice();
    var log = opt.log;
    var toast = opt.toast;
    var db = null;
    var saved = {};
    var keepWhole = {};
    var last = {};
    var blocked = false;
    var failureShown = false;
    var savedOnce = false;

    async function load() {
      stopped = false;
      try {
        db = await openDB();
        for (var path of disks) {
          var disk = await get(db, diskKey(path));
          if (!disk) continue;
          saved[path] = disk;
          log('[save] ' + diskKey(path) + ' 세이브 발견');
        }
      } catch (e) {
        blocked = true;
        log('[save] 읽기 실패, 이번에는 기록하지 않음: ' + e);
      }
      if (blocked || isDebug()) return;
      for (var p in saved) {
        if (!saved[p].byteLength) continue;
        try {
          await backupOnce(db, diskKey(p), saved[p]);
        } catch (e) {
          keepWhole[p] = true;
          log('[save] ' + diskKey(p) + ' 백업 실패, 옮기지 않고 저장된 디스크로 시작: ' + e);
        }
      }
    }

    function prepare(afterMount) {
      var retries = 0;
      var pending = 0;
      var monitor = Module.monitorRunDependencies;
      Module.monitorRunDependencies = function (left) {
        pending = left;
        if (monitor) monitor.call(Module, left);
      };
      Module.addRunDependency('disk-setup');

      function setup() {
        try {
          var FS = Module.FS;
          disks.forEach(function (path) {
            FS.stat(path);
            FS.chmod(path, 0o666);
            if (!saved[path]) return;
            FS.writeFile(path, keepWhole[path]
              ? new Uint8Array(saved[path])
              : restore(FS.readFile(path), saved[path], log));
          });
          if (afterMount) afterMount();
        } catch (e) {
          if (pending > 1 || ++retries < SETUP_MAX_RETRIES) {
            setTimeout(setup, SETUP_RETRY_MS);
            return;
          }
          blocked = true;
          log('[save] 디스크 준비 실패, 이번에는 기록하지 않음: ' + e);
        }
        Module.removeRunDependency('disk-setup');
      }
      setTimeout(setup, 0);
    }

    async function sync() {
      if (stopped) return;
      var changed = false;
      for (var path of disks) {
        try {
          var data = Module.FS.readFile(path);
          if (last[path] && same(data, last[path])) continue;
          if (blocked) {
            last[path] = data;
            toast(MSG.NOT_SAVED, 6000);
            continue;
          }
          await put(db, diskKey(path),
            data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength));
          last[path] = data;
          changed = true;
          failureShown = false;
          log('[save] ' + diskKey(path) + ' 동기화');
          if (!savedOnce) {
            savedOnce = true;
            opt.onFirstSave();
            if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
          }
        } catch (e) {
          log('[save] 오류(' + diskKey(path) + '): ' + e);
          if (!failureShown) toast(MSG.SAVE_FAILED, 6000);
          failureShown = true;
        }
      }
      if (changed) toast(MSG.SAVED);
    }

    function start() {
      disks.forEach(function (path) {
        try { last[path] = Module.FS.readFile(path); } catch (e) { blocked = true; }
      });
      setInterval(sync, POLL_MS);
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'hidden') sync();
      });
      window.addEventListener('pagehide', sync);
      if (blocked) {
        toast(MSG.NOT_LOADED, 8000);
        return 'blocked';
      }
      return Object.keys(saved).length ? 'restored' : 'new';
    }

    return { load: load, prepare: prepare, start: start };
  }

  window.SaveMigrate = {
    restore: restore,
    create: create,
    backupKey: function (key) { return BACKUP_PREFIX + key; },
    stop: function () { stopped = true; },
  };
})();
