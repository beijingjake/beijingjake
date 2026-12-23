/* Beijing Jake: the words out of an Excel, Word, PDF or text file, read on your own device. Nothing's uploaded.
   BJFiles.read(file, status) → the text: a line for each paragraph or row, and a tab between cells. The same reader as the Word Driller's (drill/index.html) */
(function () {
"use strict";
if (window.BJFiles) return;
const BASE = ((document.currentScript || {}).src || location.href).replace(/[^/]*$/, "");
function lsDecodeBytes(buf) {   /* UTF-8, UTF-16 with a byte-order mark, then GB18030 and Big5 for older Chinese files */
  const u = new Uint8Array(buf);
  if (u[0] === 0xff && u[1] === 0xfe) return new TextDecoder("utf-16le").decode(u);
  if (u[0] === 0xfe && u[1] === 0xff) return new TextDecoder("utf-16be").decode(u);
  try { return new TextDecoder("utf-8", { fatal: true }).decode(u); } catch (e) {}
  for (const enc of ["gb18030", "big5"]) { try { return new TextDecoder(enc, { fatal: true }).decode(u); } catch (e) {} }
  return new TextDecoder("utf-8").decode(u);
}
function lsRtfText(rtf) {   /* a small RTF reader: text, paragraphs, tabs, table cells, \uN and \'hh, skipping fonts and pictures */
  const cp = +((rtf.match(/\\ansicpg(\d+)/) || [])[1] || 1252);
  const enc = { 936: "gbk", 950: "big5", 65001: "utf-8", 932: "shift_jis", 949: "euc-kr" }[cp] || "windows-1252";
  const DEST = /^(fonttbl|colortbl|stylesheet|info|pict|object|header[lrf]?|footer[lrf]?|footnote|themedata|colorschememapping|datastore|latentstyles|listtable|listoverridetable|rsidtbl|generator|xmlnstbl|mmathPr|fldinst|pgdsctbl|listtext|pntext|pntxtb|pntxta|operator|author|title|comment|expandedcolortbl)$/;
  let out = "", bytes = [], depth = 0, uc = 1, skipNext = 0, i = 0;
  const skipAt = [];
  const skipping = () => skipAt.length > 0 && depth >= skipAt[skipAt.length - 1];
  const flush = () => { if (bytes.length) { try { out += new TextDecoder(enc).decode(new Uint8Array(bytes)); } catch (e) {} bytes = []; } };
  while (i < rtf.length) {
    const ch = rtf[i];
    if (ch === "{") { flush(); depth++; i++; if (rtf.startsWith("\\*", i) && !skipping()) skipAt.push(depth); continue; }
    if (ch === "}") { flush(); if (skipAt.length && skipAt[skipAt.length - 1] === depth) skipAt.pop(); depth--; i++; continue; }
    if (ch === "\\") {
      const m = /^\\([a-zA-Z]+)(-?\d+)? ?/.exec(rtf.slice(i, i + 48));
      if (m) {
        i += m[0].length;
        const w = m[1], n = m[2] != null ? +m[2] : null;
        if (DEST.test(w)) { if (!skipping()) skipAt.push(depth); continue; }
        if (skipping()) continue;
        if (/^(par|line|row|sect|page)$/.test(w)) { flush(); out += "\n"; }
        else if (w === "tab" || w === "cell") { flush(); out += "\t"; }
        else if (w === "uc") uc = n == null ? 1 : n;
        else if (w === "u" && n != null) { flush(); out += String.fromCharCode(n < 0 ? n + 65536 : n); skipNext = uc; }
        else if (w === "emdash") { flush(); out += "—"; } else if (w === "endash") { flush(); out += "–"; }
        else if (w === "lquote" || w === "rquote") { flush(); out += "'"; } else if (w === "ldblquote" || w === "rdblquote") { flush(); out += '"'; }
        continue;
      }
      const c2 = rtf[i + 1];
      if (c2 === "'") { const hex = rtf.substr(i + 2, 2); i += 4; if (skipping()) continue; if (skipNext > 0) { skipNext--; continue; } bytes.push(parseInt(hex, 16)); continue; }
      if (!skipping()) {
        if (c2 === "\\" || c2 === "{" || c2 === "}") { flush(); out += c2; }
        else if (c2 === "~") { flush(); out += " "; }
        else if (c2 === "\n" || c2 === "\r") { flush(); out += "\n"; }
      }
      i += 2; continue;
    }
    if (ch === "\r" || ch === "\n") { i++; continue; }
    if (skipping()) { i++; continue; }
    if (skipNext > 0) { skipNext--; i++; continue; }
    flush(); out += ch; i++;
  }
  flush();
  return out;
}
async function lsUnzip(buf) {   /* the files inside a .docx or .xlsx (both are zip files) */
  const u = new Uint8Array(buf), dv = new DataView(u.buffer, u.byteOffset, u.byteLength);
  let e = -1;
  for (let i = u.length - 22; i >= Math.max(0, u.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error("notzip");
  const count = dv.getUint16(e + 10, true), files = {};
  let p = dv.getUint32(e + 16, true);
  for (let k = 0; k < count && dv.getUint32(p, true) === 0x02014b50; k++) {
    const nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true);
    files[new TextDecoder().decode(u.subarray(p + 46, p + 46 + nlen))] = { method: dv.getUint16(p + 10, true), size: dv.getUint32(p + 20, true), off: dv.getUint32(p + 42, true) };
    p += 46 + nlen + xlen + clen;
  }
  return {
    names: Object.keys(files),
    async read(name) {
      const f = files[name]; if (!f) return null;
      const start = f.off + 30 + dv.getUint16(f.off + 26, true) + dv.getUint16(f.off + 28, true), data = u.subarray(start, start + f.size);
      if (f.method === 0) return data;
      if (f.method !== 8 || typeof DecompressionStream !== "function") throw new Error("deflate");
      return new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
    },
    async text(name) { const b = await this.read(name); return b ? new TextDecoder().decode(b) : ""; }
  };
}
const xmlText = (s) => s.replace(/&(lt|gt|amp|quot|apos|#\d+|#x[0-9a-f]+);/gi, (m, e) => e[0] === "#" ? String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1)) : { lt: "<", gt: ">", amp: "&", quot: '"', apos: "'" }[e.toLowerCase()]);
function lsDocxText(xml) {   /* paragraphs become lines; table rows become lines with a tab between cells */
  xml = xml.replace(/<w:delText\b[^>]*>[\s\S]*?<\/w:delText>|<w:instrText\b[^>]*>[\s\S]*?<\/w:instrText>/g, "");
  xml = xml.replace(/<w:tc\b[\s\S]*?<\/w:tc>/g, (c) => c.replace(/<\/w:p>/g, " ").replace(/<\/w:tc>$/, "\u0001"));
  return xmlText(xml.replace(/<w:tab\b[^>]*\/>/g, "\t").replace(/<w:(br|cr)\b[^>]*\/>/g, "\n").replace(/<\/w:p>|<\/w:tr>/g, "\n").replace(/<[^>]+>/g, ""))
    .replace(/[ \t]*\u0001[ \t]*/g, "\t").replace(/\t+\n/g, "\n");
}
async function lsXlsxText(z) {   /* every sheet, a line per row, a tab between cells */
  const ss = [], sx = await z.text("xl/sharedStrings.xml");
  for (const m of sx.matchAll(/<si>([\s\S]*?)<\/si>/g)) ss.push(xmlText([...m[1].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(t => t[1]).join("")));
  const sheets = z.names.filter(n => /^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort((a, b) => parseInt(a.match(/\d+/)) - parseInt(b.match(/\d+/)));
  const out = [];
  for (const name of sheets) {
    for (const row of (await z.text(name)).matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
      const cells = [];
      for (const c of row[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const at = c[1], inner = c[2] || "", col = (at.match(/\br="([A-Z]+)/) || [])[1];
        const idx = col ? [...col].reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1 : cells.length;
        const v = /\bt="s"/.test(at) ? ss[+((inner.match(/<v>([\s\S]*?)<\/v>/) || [])[1])] || ""
          : /\bt="inlineStr"/.test(at) ? xmlText([...inner.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(t => t[1]).join(""))
          : xmlText((inner.match(/<v>([\s\S]*?)<\/v>/) || [])[1] || "");
        while (cells.length < idx) cells.push("");
        cells[idx] = String(v).replace(/[\t\r\n]+/g, " ").trim();
      }
      if (cells.some(Boolean)) out.push(cells.join("\t"));
    }
    out.push("");
  }
  return out.join("\n");
}
let lsPdfLib = null;
async function lsPdfText(buf, onPage) {   /* Mozilla's pdf.js, kept in drill/vendor/pdfjs and loaded only when someone drops in a PDF */
  if (!lsPdfLib) lsPdfLib = import(BASE + "drill/vendor/pdfjs/pdf.min.mjs").then(m => { m.GlobalWorkerOptions.workerSrc = new URL(BASE + "drill/vendor/pdfjs/pdf.worker.min.mjs", location.href).href; return m; });
  const pdfjs = await lsPdfLib;
  const task = pdfjs.getDocument({ data: new Uint8Array(buf), cMapUrl: new URL(BASE + "drill/vendor/pdfjs/cmaps/", location.href).href, cMapPacked: true, isEvalSupported: false, disableFontFace: true });
  const doc = await task.promise;
  const lines = [], pages = Math.min(doc.numPages, 300), hanEnd = /[㐀-鿿豈-﫿]$/, hanStart = /^[㐀-鿿豈-﫿]/;
  for (let p = 1; p <= pages; p++) {
    const page = await doc.getPage(p), tc = await page.getTextContent(), rows = [];
    tc.items.forEach(it => {   /* items on the same baseline make a line, sorted left to right */
      if (!it.str || !it.str.trim()) return;
      const x = it.transform[4], y = it.transform[5], h = Math.abs(it.transform[3]) || it.height || 10;
      let r = rows.find(r => Math.abs(r.y - y) < Math.max(r.h, h) * 0.45);
      if (!r) rows.push(r = { y, h, items: [] });
      r.items.push({ x, w: it.width || 0, s: it.str, h });
    });
    rows.sort((a, b) => b.y - a.y).forEach(r => {
      let line = "", end = null;
      r.items.sort((a, b) => a.x - b.x).forEach(it => {
        if (end != null) {
          const gap = it.x - end;
          if (gap > it.h * 1.1) line += "\t";   // a wide gap is a new column
          else if (gap > it.h * 0.15 && !(hanEnd.test(line) && hanStart.test(it.s))) line += " ";
        }
        line += it.s; end = it.x + it.w;
      });
      lines.push(line.replace(/[  ]+/g, " ").trim());
    });
    lines.push("");
    if (onPage) onPage(p, pages);
    page.cleanup();
  }
  try { await task.destroy(); } catch (e) {}
  return lines.join("\n");
}
async function lsReadFile(f, status) {   /* → plain text, whatever the file */
  const name = (f.name || "").toLowerCase(), ext = (name.match(/\.([a-z0-9]+)$/) || [])[1] || "";
  if (f.size > 12e6) throw new Error("That file's too big. Try a smaller one, or copy and paste the text");
  if (/^(doc|pages|odt|key|ppt|pptx|numbers|xls|wps)$/.test(ext)) throw new Error("I can't read ." + ext + " files. Save it as a PDF, Word (.docx), Excel (.xlsx) or text file, or copy and paste the text");
  if (/^(png|jpe?g|gif|heic|webp|tiff?)$/.test(ext) || /^image\//.test(f.type)) throw new Error("That's a picture, and I can't read pictures yet. Copy and paste the text instead");
  const buf = await f.arrayBuffer(), head = new Uint8Array(buf.slice(0, 5));
  const isPdf = head[0] === 0x25 && head[1] === 0x50 && head[2] === 0x44 && head[3] === 0x46, isZip = head[0] === 0x50 && head[1] === 0x4b;
  if (isPdf || ext === "pdf") {
    status("Reading the PDF…");
    try { return await lsPdfText(buf, (p, n) => status("Reading the PDF: page " + p + " of " + n + "…")); }
    catch (e) { throw new Error("I couldn't read that PDF. If it's a scan or a photo there's no text to find: copy and paste the text instead"); }
  }
  if (isZip || ext === "docx" || ext === "xlsx") {
    let z;
    try { z = await lsUnzip(buf); } catch (e) { throw new Error("I couldn't open that file. Save it again as .docx or .xlsx, or copy and paste the text"); }
    try {
      if (z.names.includes("word/document.xml")) return lsDocxText(await z.text("word/document.xml"));
      if (z.names.includes("xl/workbook.xml")) return await lsXlsxText(z);
    } catch (e) { throw new Error("This browser can't open that file. Copy and paste the text instead, or try another browser"); }
    throw new Error("I can't read that kind of file. Save it as a PDF, Word, Excel or text file, or copy and paste the text");
  }
  const text = lsDecodeBytes(buf);
  if (ext === "rtf" || /^\{\\rtf/.test(text)) return lsRtfText(text);
  if (ext === "htm" || ext === "html" || /^\s*<(!doctype|html)/i.test(text)) {
    const d = new DOMParser().parseFromString(text, "text/html");
    d.querySelectorAll("script,style,noscript").forEach(n => n.remove());
    d.querySelectorAll("br").forEach(n => n.replaceWith("\n"));
    d.querySelectorAll("p,div,li,tr,h1,h2,h3,h4,h5,h6").forEach(n => n.append("\n"));
    d.querySelectorAll("td,th").forEach(n => n.append("\t"));
    return d.body ? d.body.textContent : "";
  }
  return text;
}
window.BJFiles = { read: (f, status) => lsReadFile(f, status || (() => {})) };
})();
