"use strict";
const byId = id => document.getElementById(id);
const inputs = ["text", "rules", "other", "fields"];
const imports = {file:"text", fileB:"other", guide:"rules"};
const names = {text:"Naskah A",other:"Naskah B",rules:"Aturan"};
const output = byId("result");
const idleMs = 10 * 60 * 1000;
let generation = 0, expiry, deadline = 0, pending = false;

function cover(on) {
  byId("workspace").hidden = on;
  byId("cover").hidden = !on;
  byId("hide").disabled = on;
}
function invalidate() {
  generation++;
  pending = false;
  output.replaceChildren();
}
function updateCount() {
  byId("count").textContent = byId("text").value.length + " karakter";
}
function reset(message = "") {
  invalidate();
  for (const id of [...inputs, ...Object.keys(imports)]) byId(id).value = "";
  for (const id of ["comparison", "help"]) byId(id).open = false;
  updateCount();
  cover(false);
  output.replaceChildren(message);
  clearTimeout(expiry);
  deadline = 0;
}
function expired() {
  if (!deadline || Date.now() < deadline) return false;
  reset("Sesi telah dibersihkan.");
  return true;
}
function extend() {
  clearTimeout(expiry);
  deadline = Date.now() + idleMs;
  expiry = setTimeout(() => reset("Sesi telah dibersihkan."), idleMs);
}
function checked(s, max = 100000, rows = 4000, width = 2000) {
  if (!s.trim()) throw Error("Lengkapi teks dan kolom yang diperlukan.");
  if (s.length > max || /[\x00-\x08\x0b\x0e-\x1f\x7f]/.test(s)) throw Error("Teks terlalu besar atau berisi karakter kontrol.");
  const lines = s.split(/\r\n?|\n/);
  if (lines.length > rows || lines.some(l => l.length > width))
    throw Error("Batas " + rows + " baris dan " + width + " karakter per baris. Pisahkan bagian lalu periksa kembali.");
  return s;
}
function checkRules(s) { return checked(s,8000,40,200); }
function show(summary, rows) {
  output.replaceChildren(summary);
  for (const text of rows.slice(0, 50)) {
    const node = document.createElement("article");
    node.textContent = text;
    output.append(node);
  }
  if (rows.length > 50) output.append("Hanya 50 hasil pertama ditampilkan.");
  output.scrollIntoView?.({block:"nearest"});
}
function run(id, task) {
  byId(id).onclick = e => {
    if (!e.isTrusted || expired() || byId("workspace").hidden) return;
    if (pending) { output.replaceChildren("Tunggu hingga berkas selesai dibaca."); return; }
    extend();
    try { task(); } catch (error) { output.replaceChildren(error.message); }
  };
}
for (const id of inputs) {
  byId(id).oninput = () => {
    if (expired()) return;
    invalidate(); updateCount(); extend();
  };
}
function mask() {
  if (expired() || !inputs.some(id=>byId(id).value) && !pending) return;
  cover(true);
}
byId("clear").onclick = () => reset("Sesi dibersihkan.");
byId("hide").onclick = mask;
byId("resume").onclick = e => {
  if (!e.isTrusted || expired()) return;
  cover(false); extend();
};
window.addEventListener("pagehide", () => reset());
window.addEventListener("pageshow", () => reset());
window.addEventListener("keydown", e => { if (e.key === "Escape") reset("Sesi dibersihkan."); });
document.addEventListener("visibilitychange", () => {
  if (document.hidden) mask();
  else expired();
});
run("demo", () => {
  if (inputs.some(id => byId(id).value) && !confirm("Ganti isi sesi dengan contoh fiktif?")) return;
  reset();
  byId("text").value = "Penyediaan kertas\nKode tender: A17\nRuang lingkup\nPengiriman  bertahap.\nTotal anggaran: Rp2.000.000\nTotal biaya: Rp2.500.000";
  byId("rules").value = "Wajib: Ruang lingkup\nWajib: Jadwal\nAnggaran konsisten\nTanpa spasi ganda";
  byId("other").value = "Kode tender: A18";
  byId("fields").value = "Kode tender";
  updateCount(); extend();
  output.replaceChildren("Contoh fiktif siap. Pilih Periksa aturan atau bandingkan kedua naskah.");
});
for (const [id,target] of Object.entries(imports)) {
  byId(id).onchange = async e => {
    if (!e.isTrusted || expired()) return;
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    invalidate(); extend();
    const current = generation;
    pending = true;
    const field = byId(target);
    const label = names[target];
    output.replaceChildren("Membaca berkas…");
    try {
      if (!/\.(txt|md)$/i.test(file.name) || file.size > 400000)
        throw Error("Pilih TXT atau MD hingga 400 kB.");
      const raw = await file.arrayBuffer();
      if (generation !== current || expired()) return;
      const decoded = new TextDecoder("utf-8", {fatal:true}).decode(raw);
      const text = target==="rules" ? checkRules(decoded) : checked(decoded);
      if (field.value && !confirm("Ganti isi " + label + "?")) {
        output.replaceChildren(label+" tidak diubah."); return;
      }
      if (generation !== current || expired()) return;
      field.value = text;
      updateCount();
      output.replaceChildren(label + " dimuat. Tinjau isinya sebelum memeriksa.");
    } catch (err) {
      if (generation === current && !expired()) {
        const reason = err instanceof TypeError ? "Gunakan UTF-8." : err.name==="Error" ? err.message : "Berkas tidak terbaca.";
        output.replaceChildren(label+" tidak diubah. "+reason);
      }
    } finally {
      if (generation===current) pending = false;
    }
  };
}
run("audit", () => {
  const text = checked(byId("text").value);
  const rules = checkRules(byId("rules").value);
  const unique = new Map();
  rules.split(/\r\n?|\n/).forEach((line,i)=>{
    const key=line.trim();
    if (key && !unique.has(key)) unique.set(key,i+1);
  });
  const numbering = [...unique.values()];
  const a = audit(text,[...unique.keys()].join("\n"));
  const ref = t => "Aturan baris " + numbering[t.ruleLine-1];
  const rows = a.unknown.map(t => ref(t) + "\nTinjau manual. " + (t.reason || "") + (t.lines ? " · Baris " + t.lines.slice(0,8).join(", ") : ""));
  for (const t of a.results.slice(0, 50)) {
    rows.push(ref(t) + " · " + t.location.slice(0,250) + "\n" + t.action);
  }
  const count = a.totalFindings + a.unknown.length;
  show(a.words + " kata · " + a.checked.length + " aturan diperiksa · " + a.totalFindings + " temuan · " + a.unknown.length + " tinjauan manual" + (a.duplicates.length?" · "+a.duplicates.length+" duplikat dilewati.":"") + (count>50?" · Hasil terbatas pada 50 baris.":""), rows.slice(0,50));
});
run("cite", () => {
  const r = citations(checked(byId("text").value));
  show(r.found + " sitasi unik · " + r.references + " referensi terbaca · pola (Nama, Tahun). Keaslian sumber tidak diuji.",
    r.issues.map(t => "Baris " + t.line + " · " + (t.firstLine ? "Nama dan tahun ganda. Lihat juga baris "+t.firstLine : t.message)));
});
run("compare", () => {
  const labels = checked(byId("fields").value, 800, 1, 800);
  const result = compareFields(checked(byId("text").value), checked(byId("other").value), labels,"id");
  const states = {match:"sama",different:"berbeda",missing:"hilang atau kosong",ambiguous:"ganda"};
  const lines = list => list.map(x=>x.line).slice(0,8).join(", ") || "—";
  show("Perbandingan teks literal · maks. delapan nomor baris per kolom", result.map((t,i) =>
    "Label unik " + (i+1) + " · " + states[t.status] + "\nBaris A " + lines(t.left) + " / Baris B " + lines(t.right)));
});
