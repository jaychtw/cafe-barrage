// All playback comes from prerecorded clips. The mixer reads the same manifest
// for the standalone build and for the repository, without a network fallback.
const sound = (() => {
  const clips = Object.create(null), buffers = Object.create(null);
  const loaded = Object.create(null), last = Object.create(null);
  const active = new Set();
  let ac, bus, compressor, theme = 'off', track, speech, paused = false;
  let levels = [.64, .74, .85], musicRequest = 0, voiceRequest = 0;
  for (const [key, src] of Object.entries(typeof ASSETS !== 'undefined' ? ASSETS : {})) {
    const match = /^audio\/([\w-]+)\.(?:mp3|wav|m4a|ogg)$/.exec(key);
    if (match) clips[match[1]] = src;
  }
  const bundled = {...clips};
  const imported = new Set();
  let available, hasMusic, hasVoices, hasEffects;
  function inspectClips() {
    hasMusic = !!(clips.menu || clips.stage || clips.boss || clips.clear || clips.rush);
    hasVoices = Object.keys(clips).some(id => /^voice/.test(id));
    hasEffects = Object.keys(clips).some(id => !/^(?:menu|stage|boss|rush|clear|voice\w+)$/.test(id));
    available = hasMusic || hasVoices || hasEffects;
  }
  inspectClips();
  const effects = {
    // Sample, gain, playback speed, cooldown seconds. Keep the most frequent
    // sounds unobtrusive so damage, bomb and shield cues always carry.
    move:['button',.26,1.3,.045], select:['select',.24,1,.08],
    back:['button',.32,.86,.09], pause:['button',.34,.92,.12],
    resume:['button',.36,1.2,.12], launch:['power',.42,1,.25],
    unlock:['bonus',.5,1,.4], clear:['bell',.42,1.05,.4],
    over:['warning',.52,.72,.5], danger:['warning',.56,1,.4],
    hurt:['break',.52,.83,.18], pop:['pop',.22,1,.075],
    explosion:['break',.38,1,.15], laser:['zap',.13,.82,.13],
    fire0:['pew',.078,1.14,.09], fire1:['zap',.046,1.16,.132],
    fire2:['thud',.205,.86,.14], fire3:['pew',.086,1.38,.116],
    fire4:['thud',.177,1.18,.13], hit:['clink',.090,1,.09],
    bell:['bell',.54,1.48,.45], phase:['bell',.48,1.21,.4],
    rescue:['bonus',.44,1.09,.27], squeak:['squeak',.33,1,.14],
    power:['power',.36,1,.16], coin:['coin',.235,1.13,.067],
    graze:['whoosh',.155,1.28,.13], bomb:['boom',.63,1,.25],
    jumbo:['bonus',.57,.86,.32],
  };
  const bankKeys = ['pew','zap','thud','clink','pop','squeak','bell','coin','power',
    'break','button','boom','warning','whoosh','bonus'];
  const fileKeys = new Set(['menu','stage','boss','rush','clear','fx','voice0',
    'voice1','voice2','voice3','voice4','select',...bankKeys]);
  const decode = bytes => new Promise((ok, fail) => ac.decodeAudioData(bytes, ok, fail));
  function splitBank(bank) {
    // The original arcade-effects reel contains 15 one-second windows.
    // Copy the recorded samples as-is, with short de-click fades on the cuts.
    for (let index=0; index<bankKeys.length; index++) {
      const key=bankKeys[index];
      if (imported.has(key)) continue;
      const start=index*bank.sampleRate;
      const frames=Math.min(bank.sampleRate,bank.length-start);
      if (frames < 1024) continue;
      let first=frames, end=0;
      for(let c=0;c<bank.numberOfChannels;c++){
        const src=bank.getChannelData(c);
        for(let i=0;i<frames;i++) if(Math.abs(src[start+i])>.009){
          first=Math.min(i,first); end=Math.max(i+1,end);
        }
      }
      first=Math.max(0,first-96); end=Math.min(frames,end+960);
      if(end-first<1024){ first=0; end=frames; }
      const slice=ac.createBuffer(bank.numberOfChannels,end-first,bank.sampleRate);
      for (let channel=0; channel<bank.numberOfChannels; channel++) {
        const src=bank.getChannelData(channel);
        const dst=slice.getChannelData(channel);
        dst.set(src.subarray(start+first,start+end));
        for(let i=0;i<64;i++) dst[i]*=i/64;
        for(let i=0;i<400;i++) dst[dst.length-i-1]*=i/400;
      }
      buffers[key]=slice;
    }
  }
  function loadClip(id) {
    if (!ac || !clips[id]) return Promise.resolve(null);
    if (!loaded[id]) loaded[id] = (async () => {
      const source = clips[id];
      const bytes = source instanceof ArrayBuffer ? source.slice(0) : source.startsWith('data:')
        ? Uint8Array.from(atob(source.slice(source.indexOf(',') + 1)), c => c.charCodeAt(0)).buffer
        : await (await fetch(source)).arrayBuffer();
      const decoded = await decode(bytes);
      if (source !== clips[id]) return null;
      if (clips.fx && bankKeys.includes(id) && !imported.has(id) && buffers[id]) return buffers[id];
      if (id==='fx') splitBank(decoded);
      return buffers[id] = decoded;
    })().catch(() => null);
    return loaded[id];
  }
  // Local add-on audio never leaves the device. IndexedDB is optional, so
  // sandboxed previews and private windows can still use a session-only mix.
  const storage = new Promise(resolve => {
    if (typeof indexedDB === 'undefined') return resolve(null);
    try {
      const open = indexedDB.open('cafe-barrage-audio-v1', 1);
      open.onupgradeneeded = () => open.result.createObjectStore('clips', {keyPath:'id'});
      open.onerror = open.onblocked = () => resolve(null);
      open.onsuccess = () => {
        open.result.onversionchange = () => open.result.close();
        resolve(open.result);
      };
    } catch (_) { resolve(null); }
  });
  async function cache(mode, data) {
    const db = await storage;
    if (!db) return null;
    return new Promise(resolve => {
      try {
        const tx = db.transaction('clips', mode === 'read' ? 'readonly' : 'readwrite');
        const store = tx.objectStore('clips');
        let read;
        if (mode === 'read') read = store.getAll();
        else if (mode === 'clear') store.clear();
        else for (const item of data) store.put(item);
        tx.oncomplete = () => resolve(read ? read.result : true);
        tx.onabort = tx.onerror = () => resolve(null);
      } catch (_) { resolve(null); }
    });
  }
  let savedLocally = false;
  const ready = cache('read').then(items => {
    for (const row of items || []) {
      if (!fileKeys.has(row.id) || !(row.bytes instanceof ArrayBuffer)) continue;
      clips[row.id] = row.bytes;
      imported.add(row.id);
    }
    savedLocally = imported.size > 0;
    inspectClips();
    if (ac && imported.size) {
      for (const id of imported) if (id==='fx') loadClip(id);
      changeMusic();
    }
    return imported.size;
  });
  function assetName(file) {
    const stem = file.name.toLowerCase().replace(/\.(?:wav|mp3|ogg|m4a)$/,'');
    if (fileKeys.has(stem)) return stem;
    const timed = /^(?:music|sound)-(24|48|32|5\.5|15)s-[0-9a-f]{12}/.exec(stem);
    if (timed) return ({24:'menu',48:'stage',32:'boss','5.5':'clear',15:'fx'})[timed[1]];
    return 'stage';
  }
  function resetMix() {
    ++musicRequest; ++voiceRequest;
    stop(track, .09); track=null;
    stop(speech); speech=null;
    for (const h of active) stop(h);
    for (const source of [buffers,loaded,last]) for (const id of Object.keys(source)) delete source[id];
    inspectClips(); applyLevels();
  }
  async function importFiles(files) {
    const picked = Array.from(files || []).filter(file =>
      /\.(?:wav|mp3|m4a|ogg)$/i.test(file.name) && file.size > 0 && file.size <= 32*1024*1024);
    if (!picked.length) return 0;
    start(true);
    if (!ac) return 0;
    await ready;
    const rows = new Map();
    let size = 0;
    for (const file of picked) {
      const id = assetName(file);
      if (rows.has(id) || size+file.size > 64*1024*1024) continue;
      try {
        const bytes = await file.arrayBuffer(), decoded = await decode(bytes.slice(0));
        if (decoded.duration < .025 || decoded.duration > 360 ||
            (id === 'fx' && Math.abs(decoded.duration - 15) > .2)) continue;
        size += bytes.byteLength;
        rows.set(id,{id,bytes,decoded});
      } catch (_) { /* A bad clip should not block other imports. */ }
    }
    if (!rows.size) return 0;
    for (const {id,bytes} of rows.values()) { clips[id] = bytes; imported.add(id); }
    resetMix();
    for (const {id,decoded} of rows.values()) {
      buffers[id]=decoded; loaded[id]=Promise.resolve(decoded);
      if (id==='fx') splitBank(decoded);
    }
    if (clips.fx && !buffers.fx) loadClip('fx');
    changeMusic();
    savedLocally = !!(await cache('write',Array.from(rows.values(), ({id,bytes}) => ({id,bytes}))));
    return rows.size;
  }
  async function clearImports() {
    await ready;
    for (const id of imported) {
      if (bundled[id]) clips[id]=bundled[id];
      else delete clips[id];
    }
    imported.clear();
    resetMix();
    if (clips.fx) loadClip('fx');
    changeMusic();
    savedLocally=false;
    return !!(await cache('clear'));
  }
  function gainTo(node, value, t = .035) {
    const p = node.gain;
    if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(ac.currentTime);
    else {
      p.cancelScheduledValues(ac.currentTime);
      p.setValueAtTime(p.value, ac.currentTime);
    }
    p.linearRampToValueAtTime(value, ac.currentTime + t);
  }
  function applyLevels() {
    if (!bus) return;
    gainTo(bus[0], levels[0] * (paused ? .12 : speech && levels[2] > 0 ? .37 : .63), .11);
    gainTo(bus[1], levels[1]);
    gainTo(bus[2], levels[2]);
  }
  function set(...settings) {
    levels = levels.map((v, i) => Number.isFinite(settings[i]) ? Math.min(1, Math.max(0, settings[i])) : v);
    applyLevels();
    if (!levels[2] && speech) stop(speech, .05);
  }
  function start(force=false) {
    if (!available && force !== true) return;
    try {
      if (!ac) {
        const Context = window.AudioContext || window.webkitAudioContext;
        if (!Context) return;
        ac = new Context({latencyHint:'interactive'});
        compressor = ac.createDynamicsCompressor();
        compressor.threshold.value = -9;
        compressor.ratio.value = 6;
        compressor.knee.value = 8;
        compressor.attack.value = .004;
        compressor.release.value = .17;
        compressor.connect(ac.destination);
        bus = [0,1,2].map(() => {
          const b = ac.createGain();
          b.gain.value = 0;
          b.connect(compressor);
          return b;
        });
        applyLevels();
        if (theme !== 'off') changeMusic();
        for (const id of Object.keys(clips)) if (!/^(?:menu|stage|boss|rush|clear)$/.test(id)) loadClip(id);
      }
      if (ac.state !== 'running') ac.resume().catch(() => {});
    } catch (_) { /* Audio is optional when a browser blocks the device. */ }
  }
  function play(buffer, channel, level = 1, speed = 1, loop = false) {
    if (!buffer || !ac || !bus) return null;
    const source = ac.createBufferSource(), gain = ac.createGain();
    source.buffer = buffer;
    source.loop = loop;
    source.playbackRate.value = speed;
    gain.gain.value = level;
    source.connect(gain);
    gain.connect(bus[channel]);
    const handle = {source, gain, channel};
    source.onended = () => {
      active.delete(handle);
      if (speech === handle) { speech = null; applyLevels(); }
      if (track === handle) track = null;
      source.disconnect(); gain.disconnect();
    };
    if (channel === 1) active.add(handle);
    source.start();
    return handle;
  }
  function stop(handle, duration = .025) {
    if (!handle || handle.stopping) return;
    handle.stopping = true;
    gainTo(handle.gain, 0, duration);
    handle.source.stop(ac.currentTime + duration + .008);
  }
  async function changeMusic() {
    const serial = ++musicRequest;
    if (!ac || !hasMusic) return;
    const base = ['stage','boss','menu','rush'].find(key => clips[key]) || 'off';
    const rush = theme === 'rush';
    const key = rush && !clips.rush ? (track?.key || base)
      : theme === 'off' || clips[theme] ? theme : base;
    const speed = rush && !clips.rush ? 1.19 : 1;
    if (key === 'off') { stop(track, .15); track = null; return; }
    if (track && track.key === key) {
      track.source.playbackRate.setTargetAtTime(speed, ac.currentTime, .12);
      return;
    }
    const buffer = await loadClip(key);
    if (!buffer || serial !== musicRequest) return;
    stop(track, .16);
    track = play(buffer, 0, 0, speed, key !== 'clear');
    if (track) {
      track.key = key;
      gainTo(track.gain, 1, key === 'clear' ? .025 : .20);
    }
  }
  function music(name) {
    if (theme === name || !/^(menu|stage|boss|rush|clear|off)$/.test(name)) return;
    theme = name;
    changeMusic();
  }
  function sfx(id) {
    if (!hasEffects || !ac || !levels[1]) return;
    const [key, gain, speed, wait] = effects[id] || [id,.35,1,.12];
    if (paused && !/^(move|select|back|pause|resume|launch)$/.test(id)) return;
    if (ac.currentTime - (last[id] ?? -Infinity) < wait) return;
    if (active.size > 10 && gain < .3) return;
    if (active.size > 17) stop(active.values().next().value);
    last[id] = ac.currentTime;
    const variation = /^(hit|pop|coin|explosion|fire\d)$/.test(id) ? .978 + Math.random() * .044 : 1;
    const playClip = buffer => play(buffer, 1, gain, speed * variation);
    const sample = (clips[key] || buffers[key]) ? key : id==='select' ? 'button' : id==='clear' ? key : id;
    if (buffers[sample]) playClip(buffers[sample]);
    else {
      const stamp = last[id];
      loadClip(sample).then(buffer => {
        if (buffer && ac.currentTime - stamp < .20 && stamp === last[id]) playClip(buffer);
      });
    }
  }
  async function voice(index) {
    if (!hasVoices || !ac || paused || !levels[2]) return;
    const serial = ++voiceRequest;
    const buffer = await loadClip('voice' + index);
    if (!buffer) return;
    if (serial !== voiceRequest || !buffer || !levels[2] || paused) return;
    stop(speech, .075);
    speech = play(buffer, 2);
    applyLevels();
  }
  function pause(value) {
    paused = !!value;
    if (paused) {
      ++voiceRequest;
      stop(speech);
      for (const h of active) stop(h);
    }
    applyLevels();
  }
  return Object.freeze({
    get available(){return available}, get hasMusic(){return hasMusic},
    get hasEffects(){return hasEffects}, get hasVoices(){return hasVoices},
    get hasImports(){return imported.size>0}, get savedLocally(){return savedLocally},
    ready, importFiles, clearImports, start, music, sfx, set, voice, pause
  });
})();
