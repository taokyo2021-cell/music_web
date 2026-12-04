// BandChord Maker - app.js (Preset + Tone + Chop + Copy/Save/Load + Drums + Bass + Dist)
// optional chaining (?.) は使いません

let audioCtx = null;
let playing = false;
let stopFlag = false;

function $(id){ return document.getElementById(id); }

function ensureAudio(){
  if(!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
}
function midiToFreq(m){ return 440 * Math.pow(2, (m - 69) / 12); }

function setStatus(isPlaying){
  const dot = $("dot");
  const st = $("statusText");
  const meter = $("meter");
  if(isPlaying){
    dot.classList.add("playing");
    st.textContent = "PLAYING";
    meter.classList.add("playing");
  }else{
    dot.classList.remove("playing");
    st.textContent = "IDLE";
    meter.classList.remove("playing");
  }
}

function toast(msg){
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(function(){ t.classList.remove("show"); }, 900);
}

/* ===== Music theory (major) ===== */
const keyRootMidi = { C:60, G:67, D:62, A:69, E:64, F:65 };
const majorSteps = [0,2,4,5,7,9,11];
const qualities  = ["maj","min","min","maj","maj","min","dim"];

function buildDiatonic(keyName){
  const root = keyRootMidi[keyName];
  const scale = majorSteps.map(function(s){ return root + s; });
  const chords = [];
  for(let deg=0; deg<7; deg++){
    const r = scale[deg];
    const third = scale[(deg+2)%7] + ((deg+2>=7)?12:0);
    const fifth = scale[(deg+4)%7] + ((deg+4>=7)?12:0);
    chords.push({ degree:deg+1, quality:qualities[deg], midi:[r,third,fifth] });
  }
  return chords;
}

function chordNameHTML(keyName, degree, quality){
  const roman = ["I","II","III","IV","V","VI","VII"][degree-1];
  const r = (quality==="min") ? roman.toLowerCase()
          : (quality==="dim") ? roman.toLowerCase()+"°"
          : roman;

  const names = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];
  const rootMidi = keyRootMidi[keyName] + majorSteps[degree-1];
  const rootName = names[rootMidi % 12];
  const suffix = (quality==="maj") ? "" : ((quality==="min") ? "m" : "dim");

  return rootName + suffix + " <span class='mono' style='opacity:.62;'>(" + r + ")</span>";
}

function chordNameText(keyName, degree, quality){
  const names = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];
  const rootMidi = keyRootMidi[keyName] + majorSteps[degree-1];
  const rootName = names[rootMidi % 12];
  const suffix = (quality==="maj") ? "" : ((quality==="min") ? "m" : "dim");
  return rootName + suffix;
}

/* ===== Templates ===== */
const templates = {
  bright: {
    a: [[1,5,6,4],[1,4,5,5],[6,4,1,5]],
    b: [[2,5,1,6],[4,5,3,6],[2,4,5,5]],
    c: [[4,5,1,6],[1,5,6,4],[4,5,1,1]]
  },
  sad: {
    a: [[6,4,1,5],[6,5,4,4],[1,5,6,3]],
    b: [[4,5,6,6],[2,5,1,1],[3,6,4,5]],
    c: [[6,4,1,5],[4,5,3,6],[6,5,4,5]]
  },
  rock: {
    a: [[1,7,4,4],[1,4,1,5],[1,5,4,4]],
    b: [[4,4,1,1],[2,4,5,5],[6,7,1,5]],
    c: [[4,5,1,1],[1,7,4,5],[4,5,6,5]]
  }
};
function pick(arr){ return arr[Math.floor(Math.random() * arr.length)]; }

/* ===== Presets ===== */
const presets = {
  youth:    { mood:"bright", bpm:175, tone:"distGtr",  chop:"16", drive:55 },
  melocore: { mood:"bright", bpm:195, tone:"distGtr",  chop:"16", drive:65 },
  emo:      { mood:"sad",    bpm:165, tone:"cleanGtr", chop:"8",  drive:20 },
  ballad:   { mood:"sad",    bpm:78,  tone:"piano",    chop:"off",drive:0  }
};

let current = null;

/* ===== Generate + Render ===== */
function generate(){
  const key = $("key").value;
  const mood = $("mood").value;
  const diatonic = buildDiatonic(key);

  const t = templates[mood];
  const prog = { a: pick(t.a), b: pick(t.b), c: pick(t.c) };

  function toHTML(seq){
    return seq.map(function(deg){
      const ch = diatonic[deg-1];
      return chordNameHTML(key, ch.degree, ch.quality);
    }).join("  <span style='opacity:.35'>–</span>  ");
  }

  $("a").innerHTML = toHTML(prog.a);
  $("b").innerHTML = toHTML(prog.b);
  $("c").innerHTML = toHTML(prog.c);

  $("lenA").textContent = prog.a.length + " chords";
  $("lenB").textContent = prog.b.length + " chords";
  $("lenC").textContent = prog.c.length + " chords";
  $("meta").textContent = "Key: " + key + " / Mood: " + mood;

  current = { key:key, mood:mood, diatonic:diatonic, prog:prog };
}

function progressionToText(){
  if(!current) return "";
  const key = current.key;
  const diatonic = current.diatonic;
  const prog = current.prog;

  function secLine(name, id){
    const seq = prog[id].map(function(deg){
      const ch = diatonic[deg-1];
      return chordNameText(key, ch.degree, ch.quality);
    }).join(" - ");
    return name + ": " + seq;
  }

  return [
    "BandChord Maker",
    "Key: " + key + ", Mood: " + current.mood + ", BPM: " + $("bpm").value,
    "Tone: " + ($("tone") ? $("tone").value : "-") + ", Chop: " + ($("chop") ? $("chop").value : "-"),
    secLine("Aメロ","a"),
    secLine("Bメロ","b"),
    secLine("サビ","c")
  ].join("\n");
}

/* ===== Save / Load ===== */
function saveState(){
  if(!current) generate();
  const state = {
    v: 2,
    key: $("key").value,
    mood: $("mood").value,
    preset: $("preset") ? $("preset").value : "",
    bpm: $("bpm").value,
    drive: $("drive").value,
    drumVol: $("drumVol").value,
    musicVol: $("musicVol").value,
    tone: $("tone") ? $("tone").value : "distGtr",
    chop: $("chop") ? $("chop").value : "off",
    prog: current.prog
  };
  localStorage.setItem("bandchord_state", JSON.stringify(state));
  toast("saved!");
}

function loadState(){
  const raw = localStorage.getItem("bandchord_state");
  if(!raw){ toast("no save data"); return; }
  const s = JSON.parse(raw);

  $("key").value = s.key || "C";
  $("mood").value = s.mood || "bright";
  if($("preset")) $("preset").value = s.preset || "";
  $("bpm").value = s.bpm || 160;
  $("drive").value = (s.drive !== undefined) ? s.drive : 35;
  $("drumVol").value = (s.drumVol !== undefined) ? s.drumVol : 0.8;
  $("musicVol").value = (s.musicVol !== undefined) ? s.musicVol : 0.7;
  if($("tone")) $("tone").value = s.tone || "distGtr";
  if($("chop")) $("chop").value = s.chop || "off";

  const key = $("key").value;
  const mood = $("mood").value;
  const diatonic = buildDiatonic(key);
  const prog = s.prog;

  current = { key:key, mood:mood, diatonic:diatonic, prog:prog };

  function toHTML(seq){
    return seq.map(function(deg){
      const ch = diatonic[deg-1];
      return chordNameHTML(key, ch.degree, ch.quality);
    }).join("  <span style='opacity:.35'>–</span>  ");
  }

  $("a").innerHTML = toHTML(prog.a);
  $("b").innerHTML = toHTML(prog.b);
  $("c").innerHTML = toHTML(prog.c);

  $("lenA").textContent = prog.a.length + " chords";
  $("lenB").textContent = prog.b.length + " chords";
  $("lenC").textContent = prog.c.length + " chords";
  $("meta").textContent = "Key: " + key + " / Mood: " + mood;

  toast("loaded!");
}

/* ===== Tone + Instruments ===== */
function chordToneSettings(){
  const toneEl = $("tone");
  const tone = toneEl ? toneEl.value : "distGtr";
  if(tone === "distGtr") return { osc:"sawtooth", lp:2200, driveMul:1.0 };
  if(tone === "cleanGtr") return { osc:"triangle", lp:2800, driveMul:0.25 };
  if(tone === "synth") return { osc:"square", lp:1600, driveMul:0.35 };
  if(tone === "piano") return { osc:"triangle", lp:1200, driveMul:0.10 };
  return { osc:"sawtooth", lp:2200, driveMul:1.0 };
}

function makeDistortionCurve(amount){
  const n = 44100;
  const curve = new Float32Array(n);
  const k = (typeof amount === "number") ? amount : 50;
  const deg = Math.PI / 180;
  for(let i=0;i<n;i++){
    const x = i * 2 / n - 1;
    curve[i] = (3 + k) * x * 20 * deg / (Math.PI + k * Math.abs(x));
  }
  return curve;
}

function createNoiseBuffer(ctx, durationSec){
  const dur = durationSec || 0.08;
  const sampleRate = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, Math.floor(sampleRate * dur), sampleRate);
  const data = buffer.getChannelData(0);
  for(let i=0;i<data.length;i++) data[i] = (Math.random()*2-1);
  return buffer;
}

function scheduleChord(ctx, time, midiNotes, lengthSec, dest, drive){
  const tone = chordToneSettings();
  const driveAmt = Math.max(0, drive * tone.driveMul);

  const pre = ctx.createGain();
  pre.gain.setValueAtTime(0.0001, time);
  pre.gain.exponentialRampToValueAtTime(0.22, time + 0.02);
  pre.gain.exponentialRampToValueAtTime(0.0001, time + Math.max(0.05, lengthSec - 0.02));

  const shaper = ctx.createWaveShaper();
  shaper.curve = makeDistortionCurve(driveAmt);
  shaper.oversample = "4x";

  const filt = ctx.createBiquadFilter();
  filt.type = "lowpass";
  filt.frequency.setValueAtTime(tone.lp, time);

  pre.connect(shaper);
  shaper.connect(filt);
  filt.connect(dest);

  midiNotes.forEach(function(m){
    const o = ctx.createOscillator();
    o.type = tone.osc;
    o.frequency.setValueAtTime(midiToFreq(m), time);
    o.detune.setValueAtTime((Math.random()*2-1)*5, time);
    o.connect(pre);
    o.start(time);
    o.stop(time + lengthSec);
  });
}

function scheduleBass(ctx, time, rootMidi, lengthSec, dest){
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, time);
  g.gain.exponentialRampToValueAtTime(0.20, time + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, time + Math.max(0.05, lengthSec - 0.01));

  const filt = ctx.createBiquadFilter();
  filt.type = "lowpass";
  filt.frequency.setValueAtTime(260, time);

  g.connect(filt);
  filt.connect(dest);

  const o = ctx.createOscillator();
  o.type = "square";
  o.frequency.setValueAtTime(midiToFreq(rootMidi - 24), time);
  o.connect(g);
  o.start(time);
  o.stop(time + lengthSec);
}

function scheduleHihat(ctx, time, dest){
  const src = ctx.createBufferSource();
  src.buffer = createNoiseBuffer(ctx, 0.03);

  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 6500;

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, time);
  g.gain.exponentialRampToValueAtTime(0.18, time + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, time + 0.03);

  src.connect(hp); hp.connect(g); g.connect(dest);
  src.start(time);
  src.stop(time + 0.04);
}

function scheduleKick(ctx, time, dest){
  const o = ctx.createOscillator();
  o.type = "sine";
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, time);
  g.gain.exponentialRampToValueAtTime(0.9, time + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, time + 0.12);

  o.frequency.setValueAtTime(150, time);
  o.frequency.exponentialRampToValueAtTime(55, time + 0.10);

  o.connect(g); g.connect(dest);
  o.start(time);
  o.stop(time + 0.13);
}

function scheduleSnare(ctx, time, dest){
  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 0.12);

  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 1800;

  const ng = ctx.createGain();
  ng.gain.setValueAtTime(0.0001, time);
  ng.gain.exponentialRampToValueAtTime(0.35, time + 0.003);
  ng.gain.exponentialRampToValueAtTime(0.0001, time + 0.12);

  noise.connect(bp); bp.connect(ng); ng.connect(dest);
  noise.start(time); noise.stop(time + 0.13);

  const o = ctx.createOscillator();
  o.type = "triangle";
  const tg = ctx.createGain();
  tg.gain.setValueAtTime(0.0001, time);
  tg.gain.exponentialRampToValueAtTime(0.12, time + 0.002);
  tg.gain.exponentialRampToValueAtTime(0.0001, time + 0.10);
  o.frequency.setValueAtTime(190, time);

  o.connect(tg); tg.connect(dest);
  o.start(time); o.stop(time + 0.11);
}

/* ===== Playback ===== */
function playProgression(){
  if(!current) generate();
  if(playing) return;

  ensureAudio();
  if(audioCtx.resume) audioCtx.resume();

  playing = true;
  stopFlag = false;
  setStatus(true);

  const bpm = Number($("bpm").value || 160);
  const beatSec = 60 / bpm;
  const chordSec = beatSec * 2;

  const drive = Number($("drive").value || 35);
  const drumVol = Number($("drumVol").value || 0.8);
  const musicVol = Number($("musicVol").value || 0.7);

  const musicBus = audioCtx.createGain();
  musicBus.gain.value = musicVol;

  const drumBus = audioCtx.createGain();
  drumBus.gain.value = drumVol;

  const master = audioCtx.createGain();
  master.gain.value = 0.9;

  musicBus.connect(master);
  drumBus.connect(master);
  master.connect(audioCtx.destination);

  const order = ["a","b","c","c"];
  let t = audioCtx.currentTime + 0.06;

  const chopEl = $("chop");
  const chop = chopEl ? chopEl.value : "off";

  for(let round=0; round<2; round++){
    for(let s=0; s<order.length; s++){
      const secName = order[s];
      const seq = current.prog[secName];

      for(let i=0;i<seq.length;i++){
        if(stopFlag){
          playing = false;
          setStatus(false);
          return;
        }

        const deg = seq[i];
        const chord = current.diatonic[deg-1].midi;

        if(chop === "off"){
          scheduleChord(audioCtx, t, chord, chordSec, musicBus, drive);
        }else{
          const div = (chop === "16") ? 4 : 2;
          const hit = chordSec / div;
          for(let k=0;k<div;k++){
            scheduleChord(audioCtx, t + hit*k, chord, hit*0.72, musicBus, drive);
          }
        }

        scheduleBass(audioCtx, t, chord[0], chordSec, musicBus);

        for(let hh=0; hh<4; hh++){
          scheduleHihat(audioCtx, t + (beatSec/2)*hh, drumBus);
        }
        scheduleKick(audioCtx, t, drumBus);
        scheduleSnare(audioCtx, t + beatSec, drumBus);

        t += chordSec;
      }
    }
  }

  const totalSec = (t - audioCtx.currentTime) + 0.1;
  setTimeout(function(){
    playing = false;
    setStatus(false);
  }, Math.max(200, totalSec*1000));
}

/* ===== Wire up ===== */
function wire(){
  $("gen").addEventListener("click", generate);
  $("play").addEventListener("click", playProgression);
  $("stop").addEventListener("click", function(){
    stopFlag = true;
    toast("stopping...");
    playing = false;
    setStatus(false);
  });

  $("copy").addEventListener("click", function(){
    const text = progressionToText();
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).then(function(){ toast("copied!"); })
        .catch(function(){ toast("copy failed"); });
    }else{
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      toast("copied (fallback)!");
    }
  });

  $("save").addEventListener("click", saveState);
  $("load").addEventListener("click", loadState);

  if($("preset")){
    $("preset").addEventListener("change", function(){
      const pkey = $("preset").value;
      if(!pkey) return;
      const p = presets[pkey];
      $("mood").value = p.mood;
      $("bpm").value = p.bpm;
      if($("tone")) $("tone").value = p.tone;
      if($("chop")) $("chop").value = p.chop;
      $("drive").value = p.drive;
      generate();
      toast("preset applied");
    });
  }
}

wire();

try{ loadState(); }catch(e){}
if(!current) generate();