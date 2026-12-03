// Membangun deck A3 sebagai .pptx native (teks, tabel, bentuk, dan catatan pembicara asli).
// Jalankan: NODE_PATH=<folder>/node_modules node deck/build-deck.js (pptxgenjs 3.12.0 dipasang di luar repo, lihat README).
// Aturan gaya mengikuti skill building-decks: judul label, takeaway di bawah garis, nav bawah, badge nomor.
const path = require("path");
const pptxgen = require("pptxgenjs");

const HERE = __dirname;
const IMG = (n) => path.join(HERE, "img", n);
const OUT = path.join(HERE, "kilatmart-a3-deck.pptx");

const F = "Segoe UI";
const MONO = "Consolas";
const BLUE = "072AC8", BLUE_DK = "041C8A", BLUE_MD = "3955D3", PILL = "A2D6F9";
const BLUE_LT = "CDE9FB", BLUE_XLT = "E8F4FD", INK = "16182B", GRAY = "6B7280";
const LINE = "A9D3F2", ORANGE = "F7941E", PEACH = "FBE0CC", RED = "9B1C1C", MUTED = "8C97A8";

const NAV = ["Konteks", "Solusi", "Hasil", "Percobaan", "Penutup"];
const TERMS = /(full load|incremental|schema drift|scheduler|orchestrator|coupling|staging|pull-based|streaming|batch ELT|merge)/gi;

// Teks biasa dengan istilah Inggris dimiringkan (konvensi deck bahasa Indonesia).
function runs(text, o = {}) {
  return text.split(TERMS).filter((s) => s !== "").map((s) => {
    const isTerm = new RegExp("^" + TERMS.source + "$", "i").test(s);
    return { text: s, options: { ...o, italic: isTerm || o.italic } };
  });
}
function paras(list, o = {}) {
  const out = [];
  list.forEach((p, i) => {
    const r = typeof p === "string" ? runs(p, o) : p;
    r[r.length - 1] = { ...r[r.length - 1], options: { ...r[r.length - 1].options, breakLine: i < list.length - 1 } };
    out.push(...r);
  });
  return out;
}

// Pewarnaan sintaks sederhana untuk panel kode.
const CODE_TOKENS = /(--.*$|#.*$)|("[^"]*"|'[^']*')|\b(def|yield|for|in|from|import|return|SELECT|FROM|WHERE|FILTER|GROUP|BY|ORDER|CREATE|OR|REPLACE|TABLE|AS|CAST|COUNT|SUM|COALESCE|IN|LEFT|JOIN|ON|TRY_CAST|BIGINT|SCHEMA|DROP|IF|EXISTS)\b/g;
function codeRuns(lines, size = 12) {
  const out = [];
  lines.forEach((line, li) => {
    let last = 0;
    const push = (text, color, italic) => text && out.push({ text, options: { fontFace: MONO, fontSize: size, color, italic: !!italic } });
    line.replace(CODE_TOKENS, (m, com, str, kw, idx) => {
      push(line.slice(last, idx), "E6EDF3");
      push(m, com ? "6C7C8C" : str ? "9CD8A0" : "7FB2F0", !!com);
      last = idx + m.length;
      return m;
    });
    push(line.slice(last), "E6EDF3");
    if (line === "") push(" ", "E6EDF3");
    if (li < lines.length - 1) out[out.length - 1].options.breakLine = true;
  });
  return out;
}

const shadow = () => ({ type: "outer", color: "0A2878", opacity: 0.14, blur: 8, offset: 3, angle: 45 });

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in
pres.theme = { headFontFace: F, bodyFontFace: F };
pres.title = "Pipeline ELT KilatMart";
pres.author = "Kelompok KomLay A3";

pres.defineSlideMaster({
  title: "COVER",
  background: { color: "FFFFFF" },
  objects: [{ image: { x: 0, y: 0, w: 0.3, h: 7.5, path: IMG("grad-v.png") } }],
});

pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: "FFFFFF" },
  objects: [
    { image: { x: 0, y: 0.38, w: 0.3, h: 0.6, path: IMG("grad-v.png") } },
    { line: { x: 0.5, y: 1.08, w: 12.33, h: 0, line: { color: BLUE, width: 1.5 } } },
    { image: { x: 0.44, y: 1.02, w: 0.12, h: 0.12, path: IMG("dot.png") } },
    { rect: { x: 12.28, y: 0.4, w: 0.55, h: 0.55, fill: { color: BLUE } } },
    { line: { x: 0.5, y: 6.92, w: 12.33, h: 0, line: { color: LINE, width: 0.75 } } },
    {
      placeholder: {
        options: { name: "title", type: "title", x: 0.5, y: 0.38, w: 11.5, h: 0.62, fontFace: F, fontSize: 28, bold: true, color: BLUE, align: "left", valign: "middle", margin: 0 },
        text: "",
      },
    },
  ],
  slideNumber: { x: 12.28, y: 0.4, w: 0.55, h: 0.55, fontFace: F, fontSize: 16, bold: true, color: "FFFFFF", align: "center", valign: "middle" },
});

// ---------- komponen ----------
function nav(slide, active) {
  const w = 12.33 / NAV.length;
  NAV.forEach((n, i) => {
    const on = i === active;
    slide.addText(n, {
      x: 0.5 + i * w + 0.1, y: 7.0, w: w - 0.2, h: 0.32, align: "center", valign: "middle", margin: 0, isTextBox: true,
      fontFace: F, fontSize: 12, bold: on, color: on ? "FFFFFF" : MUTED,
      shape: pres.ShapeType.roundRect, rectRadius: 0.16, fill: on ? { color: BLUE } : undefined, objectName: "nav-" + n,
    });
  });
}
function takeaway(slide, text) {
  slide.addText(runs(text), {
    x: 0.5, y: 1.18, w: 12.33, h: 0.68, fontFace: F, fontSize: 17, bold: true, color: BLUE_DK,
    valign: "top", margin: 0, isTextBox: true, objectName: "takeaway",
  });
}
const sectionsAdded = new Set(["Konteks"]); // "Konteks" dibuat bersama sampul
function content(title, navIdx, take, notes) {
  const sec = NAV[navIdx];
  if (!sectionsAdded.has(sec)) { pres.addSection({ title: sec }); sectionsAdded.add(sec); }
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: sec });
  s.addText(title, { placeholder: "title" });
  takeaway(s, take);
  nav(s, navIdx);
  s.addNotes(notes);
  return s;
}
// kartu: variasi shadow, dashed, header, hairline
function cardShadow(s, x, y, w, h, body, o = {}) {
  s.addText(body, { x, y, w, h, margin: 10, valign: "middle", isTextBox: true, shape: pres.ShapeType.roundRect, rectRadius: 0.1,
    fill: { color: "FFFFFF" }, line: { color: "E8F0F8", width: 0.75 }, shadow: shadow(), fontFace: F, fontSize: 14, color: INK, ...o });
}
function cardDash(s, x, y, w, h, body, o = {}) {
  s.addText(body, { x, y, w, h, margin: 10, valign: "middle", isTextBox: true, shape: pres.ShapeType.roundRect, rectRadius: 0.1,
    fill: { color: "FFFFFF" }, line: { color: LINE, width: 1.5, dashType: "dash" }, fontFace: F, fontSize: 14, color: INK, ...o });
}
function cardPlain(s, x, y, w, h, body, o = {}) {
  s.addText(body, { x, y, w, h, margin: 10, valign: "middle", isTextBox: true, shape: pres.ShapeType.roundRect, rectRadius: 0.1,
    fill: { color: "FFFFFF" }, line: { color: LINE, width: 1.5 }, fontFace: F, fontSize: 14, color: INK, ...o });
}
function cardHead(s, x, y, w, h, head, body, o = {}) {
  const barH = 0.42;
  s.addShape(pres.ShapeType.rect, { x, y, w, h, fill: { color: "FFFFFF" }, line: { color: LINE, width: 1 } });
  s.addText(head, { x, y, w, h: barH, align: "center", valign: "middle", margin: 0, isTextBox: true, shape: pres.ShapeType.rect,
    fill: { color: o.acc ? ORANGE : BLUE }, fontFace: F, fontSize: 14, bold: true, color: "FFFFFF" });
  s.addText(body, { x: x + 0.05, y: y + barH, w: w - 0.1, h: h - barH, margin: 10, valign: o.bodyV || "top", isTextBox: true,
    fontFace: F, fontSize: 14, color: INK, paraSpaceAfter: 6 });
}
function codePanel(s, x, y, w, h, lines, size = 12) {
  s.addShape(pres.ShapeType.roundRect, { x, y, w, h, fill: { color: "111A26" }, line: { color: "111A26", width: 0.5 }, rectRadius: 0.1 });
  s.addText(codeRuns(lines, size), { x: x + 0.1, y, w: w - 0.2, h, margin: 12, valign: "middle", isTextBox: true, paraSpaceAfter: 2, objectName: "kode" });
}
// Panah lurus: bentuk rightArrow, bukan garis.
function arrow(s, x, y, w) {
  s.addShape(pres.ShapeType.rightArrow, { x, y: y - 0.16, w, h: 0.32, fill: { color: BLUE }, line: { color: BLUE, width: 0 } });
}
// Wadah putus-putus dengan tab hitam di atasnya.
function cont(s, x, y, w, h, tab, tabW) {
  s.addShape(pres.ShapeType.roundRect, { x, y, w, h, fill: { color: "FFFFFF" }, line: { color: INK, width: 1.25, dashType: "dash" }, rectRadius: 0.12 });
  s.addText(tab, { x: x + 0.15, y: y - 0.17, w: tabW, h: 0.34, align: "center", valign: "middle", margin: 0, isTextBox: true,
    fontFace: F, fontSize: 13, bold: true, color: "FFFFFF", shape: pres.ShapeType.rect, fill: { color: "000000" } });
}
const caption = (s, text, x, y, w, h, o = {}) =>
  s.addText(text, { x, y, w, h, fontFace: F, fontSize: 10, color: GRAY, margin: 0, valign: "top", isTextBox: true, ...o });
const TBL_BORDER = { type: "solid", color: LINE, pt: 0.75 };
const RUN_DATE = "27 November 2026";

// ---------- slide 1: sampul ----------
pres.addSection({ title: "Konteks" });
{
  const s = pres.addSlide({ masterName: "COVER", sectionTitle: "Konteks" });
  s.addText("IF4052 Komputasi Layanan", { x: 1.0, y: 0.85, w: 6, h: 0.35, fontFace: F, fontSize: 14, color: GRAY, valign: "middle", margin: 0, isTextBox: true });
  s.addImage({ path: IMG("logo-itb.png"), x: 11.2, y: 0.5, w: 1.6, h: 1.6, altText: "Logo ITB" });
  s.addText("Pipeline ELT KilatMart", { x: 1.0, y: 2.3, w: 10.5, h: 1.2, fontFace: F, fontSize: 48, bold: true, italic: true, color: BLUE, valign: "middle", margin: 0, isTextBox: true });
  s.addShape(pres.ShapeType.rect, { x: 1.0, y: 3.65, w: 0.8, h: 0.07, fill: { color: ORANGE }, line: { color: ORANGE, width: 0 } });
  s.addText("dlt, PostgreSQL, dan DuckDB", { x: 1.0, y: 3.9, w: 10, h: 0.5, fontFace: F, fontSize: 22, color: GRAY, valign: "middle", margin: 0, isTextBox: true });
  s.addText("KELOMPOK 09", { x: 9.9, y: 4.05, w: 2.9, h: 0.45, fontFace: F, fontSize: 20, bold: true, color: INK, charSpacing: 3, align: "right", valign: "middle", margin: 0, isTextBox: true });
  const people = [
    ["13523030", 6.13, "Julius\nArthur"], ["13523034", 7.57, "Rafizan\nMuhammad"], ["13523037", 9.00, "Buege\nMahara P"],
    ["13523057", 10.43, "Faqih\nMuhammad"], ["13523133", 11.87, "Rafa\nAbdussalam"],
  ];
  people.forEach(([nim, cx, name]) => {
    s.addImage({ path: IMG(`anggota-${nim}.png`), x: cx - 0.45, y: 5.0, w: 0.9, h: 0.9, altText: "Foto " + name.replace("\n", " ") });
    s.addText(name, { x: cx - 0.75, y: 5.95, w: 1.5, h: 0.55, fontFace: F, fontSize: 14, bold: true, color: INK, align: "center", valign: "top", margin: 0, isTextBox: true });
    s.addText(nim, { x: cx - 0.75, y: 6.5, w: 1.5, h: 0.3, fontFace: F, fontSize: 14, color: INK, align: "center", valign: "top", margin: 0, isTextBox: true });
  });
  s.addNotes("Pembuka. KilatMart punya data order di database PostgreSQL miliknya sendiri, sedangkan data pengiriman ada di sistem partner KirimCepat. Dari pilihan tugas, kelompok kami mengambil opsi A3, yaitu pipeline ELT dengan dlt dan DuckDB.");
}

// ---------- slide 2: masalah ----------
{
  const s = content("Masalah", 0,
    "Data order ada di database produksi KilatMart, data pengiriman ada di sistem partner KirimCepat, dan keduanya belum pernah digabung.",
    "Sebelum ada pipeline, data order ada di PostgreSQL produksi KilatMart dan data pengiriman ada di sistem partner KirimCepat. Untuk analisis, tim harus query langsung ke database produksi atau menunggu export CSV. Data partner hanya bisa diambil lewat API dengan API key, dan field-nya punya nama sendiri. Penghubungnya cuma order_ref, yang berisi nomor order dalam bentuk teks. Akibatnya pertanyaan seperti order mana yang sudah dikirim, lewat kurir apa, belum bisa dijawab dari satu tempat.");
  cardHead(s, 0.5, 2.0, 6.0, 2.75, "Orders: PostgreSQL milik KilatMart", paras([
    "Tabel orders: id, customer, item, qty, price, status, created_at, updated_at",
    "Untuk analisis, tim harus query langsung ke database produksi atau menunggu export CSV",
  ]));
  cardHead(s, 6.83, 2.0, 6.0, 2.75, "Shipments: sistem partner KirimCepat", paras([
    "Hanya bisa diambil lewat API partner, wajib pakai API key",
    "Nama field milik partner: shipment_id, order_ref, courier, status, dispatched_at",
    "Penghubungnya cuma order_ref, berisi nomor order dalam bentuk teks",
  ]), { acc: true });
  s.addText("Pertanyaan yang belum bisa dijawab dari satu tempat: order mana yang sudah dikirim, lewat kurir apa, dan statusnya apa?", {
    x: 0.5, y: 5.0, w: 12.33, h: 1.3, align: "center", valign: "middle", margin: 14, isTextBox: true, shape: pres.ShapeType.roundRect, rectRadius: 0.08,
    fill: { color: BLUE }, fontFace: F, fontSize: 17, color: "FFFFFF" });
}

// ---------- slide 3: tugas A3 ----------
{
  const s = content("Tugas A3", 0,
    "Spesifikasi A3: muat dua sumber ke DuckDB dengan dlt, lalu transform, dan tunjukkan tiga hal di demo.",
    "Spesifikasi A3 meminta kami memuat orders dari PostgreSQL dan shipments dari API partner ke DuckDB memakai dlt, lalu melakukan transform. dbt opsional, jadi kami memakai SQL biasa. Di demo harus terlihat tiga hal: full load, incremental yang hanya menarik order baru, dan apa yang terjadi saat kolom ditambah di source. Tabel ini memetakan tiap kewajiban ke slide dan langkah demo. Menggabungkan orders dan shipments adalah tambahan kami sendiri, dan itu menjawab pertanyaan di slide 2.");
  cardShadow(s, 0.5, 2.0, 4.6, 4.4, [
    { text: "Yang diminta", options: { bold: true, color: BLUE_DK, fontSize: 15, breakLine: true } },
    { text: "Muat orders dari PostgreSQL dan shipments dari API partner ke DuckDB memakai dlt, lalu transform. dbt opsional, kami pakai SQL biasa.", options: { fontSize: 15 } },
  ], { valign: "top" });
  const hd = (t) => ({ text: t, options: { bold: true, color: "FFFFFF", fill: { color: BLUE }, fontSize: 14 } });
  const c = (t, fill) => ({ text: t, options: { fill: { color: fill }, fontSize: 14, color: INK } });
  const row = (a, b, d, fill) => [c(a, fill), c(b, fill), c(d, fill)];
  s.addTable([
    [hd("Wajib terlihat"), hd("Di slide"), hd("Di demo")],
    row("Full load", "6", "Langkah 1", "FFFFFF"),
    row("Incremental: hanya order baru yang ditarik", "6", "Langkah 2", BLUE_XLT),
    row("Tambah kolom di source", "8 dan 9", "Langkah 3", "FFFFFF"),
    row("Tambahan kami: gabungkan orders dan shipments", "7", "Hasil langkah 2", BLUE_LT),
  ], { x: 5.4, y: 2.0, w: 7.43, colW: [3.83, 1.6, 2.0], rowH: [0.6, 0.6, 0.6, 0.6, 0.6], fontFace: F, border: TBL_BORDER, valign: "middle", margin: [0, 0.12, 0, 0.12] });
}

// ---------- slide 4: arsitektur ----------
{
  const s = content("Arsitektur Solusi", 1,
    "Satu perintah docker compose up menjalankan semuanya: dlt menyalin dua sumber ke DuckDB, lalu SQL kami mengolahnya.",
    "Alurnya ELT. Dua sumber, PostgreSQL dan API KirimCepat, ditarik oleh dlt (extract), lalu disimpan apa adanya di DuckDB schema raw (load). Setelah itu transform.sql, yaitu SQL milik kami sendiri dan bukan bagian dari dlt, mengolah isi raw di dalam DuckDB dan menulis hasilnya ke schema mart. Jadi raw berisi salinan dan mart berisi hasil olahan. Semua jalan dengan satu perintah docker compose up.");
  const top = 2.2, ch = 3.5;
  const GRAYI = { fontFace: F, fontSize: 11, italic: true, color: GRAY, margin: 0, isTextBox: true, valign: "top" };
  // (a) sumber
  cont(s, 0.5, top, 2.3, ch, "Sumber", 1.3);
  const src = (y, a, b) => cardPlain(s, 0.65, y, 2.0, 1.2, [
    { text: a, options: { bold: true, fontSize: 14, breakLine: true } },
    { text: b, options: { fontFace: MONO, fontSize: 12, color: GRAY } }]);
  src(2.55, "PostgreSQL", "orders");
  src(4.15, "API KirimCepat", "GET /shipments");
  arrow(s, 2.85, 3.95, 0.35);
  // (b) dlt (komponen yang dipelajari: oranye)
  s.addText([
    { text: "dlt", options: { bold: true, fontSize: 15, breakLine: true } },
    { text: "1 Extract: tarik dari sumber", options: { fontSize: 12, breakLine: true } },
    { text: "2 Load: simpan apa adanya", options: { fontSize: 12 } }],
    { x: 3.25, y: top, w: 1.95, h: ch, margin: 10, valign: "middle", isTextBox: true, shape: pres.ShapeType.roundRect, rectRadius: 0.1,
      fill: { color: PEACH }, line: { color: ORANGE, width: 1.5 }, fontFace: F, color: INK, paraSpaceAfter: 6 });
  arrow(s, 5.25, 3.95, 0.35);
  // (c) DuckDB raw
  cont(s, 5.65, top, 2.1, ch, "DuckDB: raw", 1.6);
  const tbl = (x, w, y, name, fill) => cardPlain(s, x, y, w, 0.7, [{ text: name, options: { fontFace: MONO, fontSize: 12 } }], fill ? { fill: { color: BLUE_LT } } : {});
  tbl(5.8, 1.8, 2.7, "orders");
  tbl(5.8, 1.8, 3.6, "shipments");
  s.addText("salinan dari dlt", { x: 5.8, y: 4.5, w: 1.8, h: 0.5, ...GRAYI });
  arrow(s, 7.8, 3.95, 0.35);
  // (d) transform
  cardDash(s, 8.2, top, 1.6, ch, [
    { text: "3 Transform", options: { bold: true, fontSize: 13, breakLine: true } },
    { text: "transform.sql", options: { fontFace: MONO, fontSize: 11, breakLine: true } },
    { text: "SQL kami", options: { fontSize: 13 } }], { fontSize: 13, paraSpaceAfter: 6 });
  arrow(s, 9.85, 3.95, 0.35);
  // (e) DuckDB mart
  cont(s, 10.25, top, 2.58, ch, "DuckDB: mart", 1.6);
  tbl(10.4, 2.28, 2.7, "order_shipments", true);
  tbl(10.4, 2.28, 3.6, "sales_per_day");
  s.addText("hasil olahan kami", { x: 10.4, y: 4.5, w: 2.28, h: 0.5, ...GRAYI });
  s.addText("Gambar 1: Tiga service Docker: db (PostgreSQL), mock-kirimecepat (tiruan API KirimCepat, nama service-nya memang ditulis begitu), dan pipeline yang jalan sekali lalu berhenti. Semua tabel ada di satu file data/analytics.duckdb.", {
    x: 0.5, y: 5.95, w: 12.33, h: 0.7, fontFace: F, fontSize: 12, italic: true, color: GRAY, margin: 0, valign: "top", isTextBox: true });
}

// ---------- slide 5: dua sumber, dua cara menarik ----------
{
  const s = content("Dua Sumber, Dua Cara Menarik", 1,
    "Orders ditarik bertahap memakai updated_at, sedangkan API partner tidak punya penanda seperti itu sehingga shipments selalu ditarik penuh.",
    "Orders ditarik dengan sql_table. Kode di kiri menandai kolom updated_at sebagai incremental, jadi run berikutnya hanya mengambil order dengan updated_at sama atau lebih baru dari nilai terakhir yang diingat dlt. Mode merge dengan primary key id membuat order yang id-nya sudah ada diperbarui, bukan dobel. Shipments datang dari API partner. Tanpa X-API-Key jawabannya 401, dengan key jawabannya list JSON berisi tiga shipment. Field order_ref berisi id order tetapi bertipe teks. API ini tidak punya cursor, jadi setiap run menarik semua shipment, dan merge dengan primary key shipment_id menjaga totalnya tetap tiga. Semua ini dijelaskan dulu sebelum angka di slide berikutnya.");
  cardHead(s, 0.5, 2.0, 6.0, 4.45, "Orders dari PostgreSQL", [{ text: " ", options: {} }]);
  // kode asli pipeline.py:18-24 (tanpa 4 spasi awal)
  cardHead(s, 6.83, 2.0, 6.0, 4.45, "Shipments dari API KirimCepat", [{ text: " ", options: {} }], { acc: true });
  codePanel(s, 0.65, 2.55, 5.7, 1.95, [
    "res = sql_table(",
    "    credentials=DATABASE_URL,",
    "    schema=\"public\",",
    "    table=\"orders\",",
    "    incremental=dlt.sources.incremental(\"updated_at\"),",
    ")",
    "res.apply_hints(write_disposition=\"merge\", primary_key=\"id\")",
  ], 11);
  caption(s, "pipeline/pipeline.py baris 18-24", 0.65, 4.52, 5.7, 0.25);
  s.addText(paras([
    "incremental pada updated_at: run berikutnya hanya mengambil order dengan updated_at >= nilai terakhir yang diingat dlt",
    "merge dengan primary key id: order yang id-nya sudah ada diperbarui, tidak dobel",
  ]), { x: 0.65, y: 4.8, w: 5.7, h: 1.55, fontFace: F, fontSize: 13, color: INK, margin: 0, valign: "top", isTextBox: true, paraSpaceAfter: 6 });
  s.addText("GET /shipments + header X-API-Key", { x: 6.98, y: 2.55, w: 5.7, h: 0.3, fontFace: MONO, fontSize: 12, color: INK, margin: 0, valign: "middle", isTextBox: true });
  s.addText([
    { text: "Tanpa key: HTTP/1.0 401 Unauthorized", options: { breakLine: true } },
    { text: "Dengan key: list JSON berisi 3 shipment, contoh:" }],
    { x: 6.98, y: 2.9, w: 5.7, h: 0.55, fontFace: F, fontSize: 13, color: INK, margin: 0, valign: "top", isTextBox: true });
  codePanel(s, 6.98, 3.5, 5.7, 1.45, [
    "\"shipment_id\": \"KC-0001\",",
    "\"order_ref\": \"2\",",
    "\"courier\": \"JNE\",",
    "\"status\": \"delivered\",",
    "\"dispatched_at\": \"2026-11-20T16:00:00Z\"",
  ], 11);
  s.addText([
    ...runs("order_ref berisi id order tapi bertipe VARCHAR", { breakLine: true }),
    ...runs("Tidak ada cursor, jadi setiap run menarik semua shipment. merge dengan primary key shipment_id menjaga totalnya tetap 3", {}),
  ], { x: 6.98, y: 5.05, w: 5.7, h: 1.3, fontFace: F, fontSize: 13, color: INK, margin: 0, valign: "top", isTextBox: true, paraSpaceAfter: 6 });
  caption(s, `Sumber: bukti/07 dan bukti/08, run ${RUN_DATE}.`, 0.5, 6.5, 12.33, 0.25);
}

// ---------- slide 6: full load lalu incremental ----------
{
  const s = content("Full Load lalu Incremental", 2,
    "Run pertama menarik semua order. Setelah satu order baru dimasukkan, run kedua hanya menarik order itu.",
    "Ini urutan yang sama dengan langkah 1 dan 2 di demo. Langkah 1, full load dengan docker compose up: log menampilkan ROWS_THIS_RUN, yaitu jumlah baris yang ditarik di run itu, 5 order dan 3 shipment, dan TOTAL_ROWS, yaitu isi tabel sekarang, 5 order dan 3 shipment. Langkah 2, kami memasukkan satu order baru atas nama Budi lalu menjalankan pipeline lagi. Kali ini hanya 1 order yang ditarik dan total orders menjadi 6. Shipments tetap ditarik 3 karena API tidak punya cursor, tetapi totalnya tetap 3 karena merge.");
  const col = (x, head, body) => cardHead(s, x, 2.0, 6.0, 1.15, head, body);
  col(0.5, "Langkah 1: full load", [{ text: "docker compose up -d --build", options: { fontFace: MONO, fontSize: 13 } }]);
  col(6.83, "Langkah 2: incremental", [
    { text: "insert 1 order (Budi, Kopi, 2 x 50000, paid), lalu", options: { fontSize: 13, breakLine: true } },
    { text: "docker compose run --rm pipeline", options: { fontFace: MONO, fontSize: 13 } }]);
  const stat = (x, fig, qual) => {
    s.addShape(pres.ShapeType.roundRect, { x, y: 3.3, w: 6.0, h: 1.45, fill: { color: BLUE_LT }, line: { color: BLUE_LT, width: 0.5 }, rectRadius: 0.1 });
    s.addText(fig, { x: x + 0.3, y: 3.35, w: 1.2, h: 1.35, fontFace: F, fontSize: 60, bold: true, color: BLUE_DK, valign: "middle", margin: 0, isTextBox: true });
    s.addText(runs(qual), { x: x + 1.6, y: 3.35, w: 4.2, h: 1.35, fontFace: F, fontSize: 16, color: INK, valign: "middle", margin: 0, isTextBox: true });
  };
  stat(0.5, "5", "order ditarik di run 1 (full load)");
  stat(6.83, "1", "order ditarik di run 2 (setelah satu order baru)");
  const c = (t, alt, o = {}) => ({ text: t, options: { fill: { color: alt ? BLUE_XLT : "FFFFFF" }, fontSize: 13, color: INK, ...o } });
  const tbl = (x, vals) => s.addTable([
    [c("shipments ditarik"), c(vals[0], false, { align: "center" })],
    [c("Total raw.orders", true), c(vals[1], true, { align: "center" })],
    [c("Total raw.shipments"), c(vals[2], false, { align: "center" })],
  ], { x, y: 4.9, w: 6.0, colW: [4.0, 2.0], rowH: [0.4, 0.4, 0.4], fontFace: F, border: TBL_BORDER, valign: "middle", margin: [0, 0.12, 0, 0.12] });
  tbl(0.5, ["3", "5", "3"]);
  tbl(6.83, ["3", "6", "3"]);
  s.addText(`shipments ditarik 3 di kedua run karena API tidak punya cursor, totalnya tetap 3 karena merge. Sumber: bukti/08 dan bukti/09, run ${RUN_DATE}.`, {
    x: 0.5, y: 6.25, w: 12.33, h: 0.5, fontFace: F, fontSize: 12, color: GRAY, margin: 0, valign: "top", isTextBox: true });
}

// ---------- slide 7: join ----------
{
  const s = content("Menggabungkan Orders dan Shipments", 2,
    "order_ref dari partner dicocokkan dengan id order, jadi setiap order kini terlihat bersama status pengirimannya.",
    "Ini jawaban untuk pertanyaan di slide 2. transform.sql membuat tabel mart.order_shipments dengan LEFT JOIN: order_ref dari partner dicocokkan dengan id order. Karena order_ref bertipe teks, kami memakai TRY_CAST ke angka. LEFT JOIN membuat order yang belum punya shipment tetap muncul, dengan kolom shipment kosong. Dari enam order, tiga sudah punya shipment, dan order baru Budi yang berstatus paid belum dikirim. Tabel sales_per_day masih dibuat di schema mart, tetapi tidak kami tampilkan karena waktunya terbatas.");
  codePanel(s, 0.5, 2.0, 5.4, 4.3, [
    "CREATE OR REPLACE TABLE mart.order_shipments AS",
    "SELECT",
    "    o.id            AS order_id,",
    "    o.customer,",
    "    o.item,",
    "    o.qty * o.price AS order_total,",
    "    o.status        AS order_status,",
    "    s.shipment_id,",
    "    s.courier,",
    "    s.status        AS shipment_status,",
    "    s.dispatched_at",
    "FROM raw.orders AS o",
    "LEFT JOIN raw.shipments AS s",
    "    ON TRY_CAST(s.order_ref AS BIGINT) = o.id",
    "ORDER BY o.id;",
  ], 11);
  const NUL = "(kosong)";
  const hd = (t) => ({ text: t, options: { bold: true, color: "FFFFFF", fill: { color: BLUE }, fontFace: MONO, fontSize: 12 } });
  const c = (t, fill) => ({ text: t, options: { fill: { color: fill }, fontFace: MONO, fontSize: 12, color: INK } });
  const data = [ // bukti/09, select * from mart.order_shipments
    ["1", "Andi", "shipped", "SiCepat", "in_transit"],
    ["2", "Sari", "shipped", "JNE", "delivered"],
    ["3", "Budi", "pending", NUL, NUL],
    ["4", "Dewi", "cancelled", NUL, NUL],
    ["5", "Rina", "shipped", "JNT", "dispatched"],
    ["6", "Budi", "paid", NUL, NUL],
  ];
  const rows = [["order_id", "customer", "order_status", "courier", "shipment_status"].map(hd)];
  data.forEach((r) => {
    const fill = r[0] === "6" ? BLUE_LT : r[3] !== NUL ? BLUE_XLT : "FFFFFF";
    rows.push(r.map((t) => c(t, fill)));
  });
  s.addTable(rows, { x: 6.1, y: 2.0, w: 6.73, colW: [1.0, 1.25, 1.45, 1.25, 1.78], rowH: [0.38, 0.38, 0.38, 0.38, 0.38, 0.38, 0.38],
    fontFace: F, border: TBL_BORDER, valign: "middle", margin: [0, 0.08, 0, 0.08] });
  s.addText("(kosong) = belum ada shipment di partner", { x: 6.1, y: 4.75, w: 6.73, h: 0.3, fontFace: F, fontSize: 11, color: GRAY, margin: 0, valign: "top", isTextBox: true });
  s.addText("3 dari 6 order sudah punya shipment. Order baru Budi (paid) belum dikirim.", {
    x: 6.1, y: 5.2, w: 6.73, h: 0.95, align: "center", valign: "middle", margin: 9, isTextBox: true, shape: pres.ShapeType.roundRect, rectRadius: 0.08,
    fill: { color: BLUE }, fontFace: F, fontSize: 15, color: "FFFFFF" });
  caption(s, `Sumber: bukti/09, run ${RUN_DATE}.`, 6.1, 6.3, 6.73, 0.25);
}

// ---------- slide 8: percobaan, setup ----------
{
  const s = content("Percobaan: Kolom Baru di Source", 3,
    "Kami menguji apa yang terjadi kalau tabel orders di PostgreSQL mendapat kolom baru, dan menulis prediksi sebelum menjalankannya.",
    "Spesifikasi meminta kami menambah kolom di source dan menunjukkan apa yang dilakukan pipeline, karena skema sumber bisa berubah tanpa pemberitahuan. Kami membaginya jadi dua tahap karena menambah kolom lalu menjalankan pipeline bisa berarti dua hal. Kondisi awal adalah raw.orders berisi 6 baris setelah langkah 2. Tahap 1 hanya ALTER TABLE lalu run. Tahap 2 memasukkan order Citra dengan promo_code HEMAT10 lalu run. Di sebelah kanan ada empat prediksi yang kami tulis sebelum menjalankannya.");
  const n = (i) => ({ text: `${i}  `, options: { bold: true, color: BLUE } });
  cardHead(s, 0.5, 2.0, 6.0, 4.4, "Yang kami lakukan", [
    n(1), { text: "Kondisi awal: raw.orders 6 baris, setelah langkah 2", options: { breakLine: true } },
    n(2), { text: "Tahap 1: ", options: {} }, { text: "ALTER TABLE orders ADD COLUMN promo_code text", options: { fontFace: MONO, fontSize: 13 } }, { text: ", lalu run", options: { breakLine: true } },
    n(3), { text: "Tahap 2: insert order Citra dengan promo_code HEMAT10, lalu run", options: {} },
  ]);
  cardDash(s, 6.83, 2.0, 6.0, 4.4, [
    { text: "Prediksi (ditulis sebelum run)", options: { bold: true, color: BLUE_DK, fontSize: 15, breakLine: true } },
    n(1), { text: "Kolom promo_code muncul di raw.orders di DuckDB setelah run berikutnya.", options: { breakLine: true } },
    n(2), { text: "Baris lama berisi null di kolom itu.", options: { breakLine: true } },
    n(3), { text: "Pipeline tidak gagal.", options: { breakLine: true } },
    n(4), ...runs("Incremental tetap hanya menarik order baru, bukan semua baris."),
  ], { valign: "top", paraSpaceAfter: 6 });
  caption(s, `Sumber: bukti/09, run ${RUN_DATE}.`, 0.5, 6.5, 12.33, 0.25);
}

// ---------- slide 9: hasil percobaan ----------
{
  const s = content("Hasil Percobaan", 3,
    "Pipeline tidak gagal, tetapi kolom baru baru muncul di DuckDB saat ada order baru yang ditarik, bukan saat ALTER.",
    "Tabel atas menunjukkan dua tahap. Setelah ALTER saja, tidak ada order yang ditarik dan kolom promo_code belum ada di DuckDB. Setelah order Citra dimasukkan, 1 order ditarik, total raw.orders menjadi 7, dan kolom muncul. Tabel bawah membandingkan prediksi dengan hasil. Tiga prediksi benar: baris lama berisi null, pipeline tidak gagal, dan incremental hanya menarik order baru. Satu meleset: kolom tidak langsung muncul setelah ALTER. Penyebabnya, kolom di DuckDB dibuat saat dlt memuat baris dari tabel itu. Baris lama tetap null.");
  const hd = (t) => ({ text: t, options: { bold: true, color: "FFFFFF", fill: { color: BLUE }, fontSize: 12 } });
  const c = (t, alt) => ({ text: t, options: { fill: { color: alt ? BLUE_XLT : "FFFFFF" }, fontSize: 12, color: INK } });
  const st = (ok) => ({ text: ok ? "Benar" : "Meleset", options: { fill: { color: ok ? BLUE_LT : RED }, color: ok ? BLUE_DK : "FFFFFF", bold: true, fontSize: 12, align: "center" } });
  const topts = { fontFace: F, border: TBL_BORDER, valign: "middle", margin: [0, 0.12, 0, 0.12] };
  s.addTable([
    [hd("Tahap"), hd("orders ditarik"), hd("Total raw.orders"), hd("promo_code di DuckDB")],
    [c("1: ALTER saja"), c("0 (tidak ada di ROWS_THIS_RUN)"), c("6"), c("tidak ada")],
    [c("2: insert Citra", true), c("1", true), c("7", true), c("ada", true)],
  ], { x: 0.5, y: 2.0, w: 12.33, colW: [2.6, 2.9, 2.9, 3.93], rowH: [0.38, 0.38, 0.38], ...topts });
  s.addTable([
    [hd("Prediksi"), hd("Hasil"), hd("Status")],
    [c("Kolom promo_code muncul di DuckDB"), c("Tidak muncul setelah ALTER, muncul setelah order baru"), st(false)],
    [c("Baris lama berisi null", true), c("6 baris lama null, order baru berisi HEMAT10", true), st(true)],
    [c("Pipeline tidak gagal"), c("Kedua run selesai tanpa error"), st(true)],
    [c("Incremental hanya menarik order baru", true), c("0 order di tahap 1, 1 order di tahap 2", true), st(true)],
  ], { x: 0.5, y: 3.3, w: 12.33, colW: [4.4, 5.9, 2.03], rowH: [0.38, 0.45, 0.45, 0.45, 0.45], ...topts });
  cardDash(s, 0.5, 5.62, 12.33, 0.8, paras([
    [{ text: "Penyebab: ", options: { bold: true, color: BLUE_DK } },
     { text: "kolom di DuckDB dibuat saat dlt memuat baris dari tabel itu. Tanpa baris yang lolos filter updated_at, skema tidak berubah, dan baris lama tidak diisi ulang.", options: {} }],
  ]), { fontSize: 13 });
  caption(s, `Sumber: bukti/10, run ${RUN_DATE}.`, 0.5, 6.5, 12.33, 0.25);
}

// ---------- slide 10: kesimpulan ----------
{
  const s = content("Kesimpulan", 4,
    "Dua sumber kini masuk ke satu tempat dan bisa digabung. Batasnya: pipeline belum terjadwal dan perubahan skema terlihat tertunda.",
    "Kesimpulannya, pipeline ini ELT: data disalin dulu apa adanya, baru diolah di DuckDB. Sifatnya batch, artinya jalan sekali per perintah dan belum ada scheduler. Sifatnya pull, artinya pipeline yang meminta data, dan karena API partner tidak punya cursor, shipments selalu ditarik penuh. Yang sudah jalan: satu perintah menyalakan semuanya, incremental hanya menarik order baru, orders dan shipments sudah bisa digabung, dan kolom baru di source tidak membuat pipeline gagal. Batasnya, kolom baru muncul tertunda dan baris lama berisi null. Selanjutnya kami tunjukkan semuanya langsung di demo.");
  cardHead(s, 0.5, 2.0, 6.0, 4.5, "Yang sudah jalan", paras([
    "Satu perintah menyalakan PostgreSQL, API tiruan, dan pipeline",
    "Incremental: run kedua hanya menarik order baru",
    "Join: order dan pengirimannya ada di satu tabel",
    "Kolom baru di source tidak membuat pipeline gagal",
  ], { fontSize: 15 }));
  cardHead(s, 6.83, 2.0, 6.0, 4.5, "Batas", paras([
    "Batch: pipeline jalan sekali per perintah, belum ada scheduler",
    "Pull: pipeline yang meminta data. API partner tanpa cursor, jadi shipments selalu ditarik penuh",
    "Kolom baru muncul tertunda, baris lama berisi null",
  ], { fontSize: 15 }), { acc: true });
}

// ---------- slide 11: demo dan reproducibility ----------
{
  const s = content("Demo dan Reproducibility", 4,
    "Selanjutnya demo langsung tiga langkah yang sama dengan slide 6 sampai 9.",
    "Sekarang kami pindah ke terminal untuk demo langsung. Langkah 1: docker compose up lalu baca log pipeline. Langkah 2: masukkan order Budi lalu jalankan pipeline sekali lagi. Langkah 3: tambah kolom promo_code, jalankan pipeline, masukkan order Citra, jalankan lagi. Versi image dipin, jadi hasilnya sama di laptop lain. Untuk AI, kami memakai Claude Code untuk konfigurasi dan debugging, dan semua keluarannya kami jalankan dan bisa kami jelaskan baris per baris. Kalau demo macet, kami putar video cadangan.");
  const mono = (t, o = {}) => ({ text: t, options: { fontFace: MONO, fontSize: 13, breakLine: true, ...o } });
  cardHead(s, 0.5, 2.0, 7.3, 3.1, "Demo", [
    mono("1  docker compose up -d --build"),
    mono("   docker compose logs pipeline"),
    mono("2  insert order Budi, docker compose run --rm pipeline"),
    mono("3  alter add promo_code, run; insert Citra, run", { breakLine: false }),
  ]);
  cardShadow(s, 8.1, 2.0, 4.73, 3.1, [
    { text: "AI disclosure", options: { bold: true, color: BLUE_DK, fontSize: 15, breakLine: true } },
    { text: "Claude Code (Anthropic) dipakai untuk konfigurasi compose, pipeline dlt, mock, seed, dan debugging. Semua keluarannya dijalankan dan bisa dijelaskan baris per baris.", options: { fontSize: 15 } }]);
  s.addText([
    { text: "Repo: ", options: { bold: true } },
    { text: "github.com/FaqihMSY/kilatmart-a3-ai", options: { fontFace: MONO, fontSize: 15, breakLine: true } },
    { text: "Image dipin: postgres:16, python:3.12-slim, dlt 1.32.0", options: { fontSize: 15 } }],
    { x: 0.5, y: 5.35, w: 12.33, h: 1.15, align: "center", valign: "middle", margin: 14, isTextBox: true, shape: pres.ShapeType.roundRect, rectRadius: 0.08,
      fill: { color: BLUE }, fontFace: F, fontSize: 18, color: "FFFFFF" });
}

(async () => {
  await pres.writeFile({ fileName: OUT });
  console.log("ok", OUT);
})();
