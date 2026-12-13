// Delas av hyrarens sida och ägarens: en mätning = telefonens mikrofon spelar in medan servern spelar svepet.
const vanta = (ms) => new Promise((r) => setTimeout(r, ms));
const post = async (vag, o) => { const r = await (await fetch(vag, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(o) })).json(); if (!r.ok) throw new Error(r.fel); return r; };
const felText = (e) => (e.name === "NotAllowedError" ? "Mikrofonen är inte tillåten för den här sidan." : String(e.message || e));
/** Medel i dB per band över mätningarna. */
const medelAv = (matningar, nyckel) => matningar[0][nyckel].map((b, i) => ({ hz: b.hz, db: matningar.reduce((s, m) => s + m[nyckel][i].db, 0) / matningar.length, osaker: matningar.some((m) => m[nyckel][i].osaker) }));

/** Svar: { svar: serverns analys, s: det telefonen säger om sin mikrofon }. Kastar med ett fel som går att visa. */
async function matEnGang(status) {
  let stream, ctx;
  try {
    if (!navigator.mediaDevices) throw new Error("Telefonen släpper bara fram mikrofonen på en säker sida (https).");
    status("Väntar på mikrofonen …");
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } });
    const s = stream.getAudioTracks()[0].getSettings();
    ctx = new AudioContext({ sampleRate: 48000 });
    const kod = "class R extends AudioWorkletProcessor{process(i){const c=i[0][0];if(c)this.port.postMessage(c.slice(0));return true}}registerProcessor('r',R)";
    await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([kod], { type: "application/javascript" })));
    const kalla = ctx.createMediaStreamSource(stream), tar = new AudioWorkletNode(ctx, "r"), tyst = ctx.createGain(), bitar = [];
    tar.port.onmessage = (e) => bitar.push(e.data);
    tyst.gain.value = 0; kalla.connect(tar); tar.connect(tyst); tyst.connect(ctx.destination);   // måste nå utgången för att grafen ska gå
    await vanta(400);
    status("Svepet spelas, stå still …");
    const sv = await (await fetch("api/svep", { method: "POST" })).json();
    if (!sv.ok) throw new Error(sv.fel);
    await vanta(700);
    kalla.disconnect();
    let n = 0; for (const b of bitar) n += b.length;
    const pcm = new Int16Array(n); let o = 0;
    for (const b of bitar) for (let i = 0; i < b.length; i++) pcm[o++] = Math.max(-32768, Math.min(32767, Math.round(b[i] * 32767)));
    status("Räknar …");
    const telefon = { brusdampning: s.noiseSuppression, ekoslackning: s.echoCancellation, autoniva: s.autoGainControl, takt: ctx.sampleRate };
    const svar = await (await fetch("api/matning", { method: "POST", headers: { "content-type": "application/octet-stream", "x-rate": String(ctx.sampleRate), "x-telefon": encodeURIComponent(JSON.stringify(telefon)) }, body: pcm.buffer })).json();
    if (!svar.ok) throw new Error(svar.fel);
    return { svar, s };
  } finally {
    if (stream) stream.getTracks().forEach((t) => t.stop());
    if (ctx) ctx.close();
  }
}
