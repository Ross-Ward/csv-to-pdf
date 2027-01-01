/* FOUNDRY-BUILT · Excel / CSV to PDF — Foundry Tools (web). Uses PdfCore.
   Our own CSV parser (RFC-4180) -> paginated table layout -> PDF. All local. */
(function () {
  "use strict";
  const { el, download, dropzone, readFile } = RW;
  const app = document.getElementById("app");

  // minimal RFC-4180 CSV parser (same approach as our CSV converter)
  function parseRows(text, delim) {
    delim = delim || ","; const rows = []; let row = [], f = "", i = 0, q = false;
    const s = text.replace(/\r\n?/g, "\n");
    while (i < s.length) { const c = s[i];
      if (q) { if (c === '"') { if (s[i + 1] === '"') { f += '"'; i += 2; } else { q = false; i++; } } else { f += c; i++; } }
      else if (c === '"') { q = true; i++; }
      else if (c === delim) { row.push(f); f = ""; i++; }
      else if (c === "\n") { row.push(f); rows.push(row); row = []; f = ""; i++; }
      else { f += c; i++; } }
    if (f !== "" || row.length) { row.push(f); rows.push(row); }
    return rows.filter(r => !(r.length === 1 && r[0] === ""));
  }

  function render() {
    const dz = el("div.rw-drop", { id: "drop", style: { marginBottom: ".8rem" } }, "Drop a .csv file, or click to choose.");
    dropzone(dz, async f => { document.getElementById("csv").value = await readFile(f[0], "text"); }, { accept: ".csv,.txt" });
    app.replaceChildren(el("div.rw-card", null, dz,
      el("div.rw-field", null, el("label.rw-label", null, "CSV data"),
        el("textarea", { id: "csv", style: { minHeight: "200px", fontFamily: "var(--rw-mono)", fontSize: ".82rem" } })),
      el("div.rw-row", null,
        el("div.rw-field", { style: { margin: 0 } }, el("label.rw-label", null, "Title"), el("input", { id: "title", type: "text", value: "Data Export" })),
        sel("size", [["a4", "A4"], ["letter", "Letter"]], "a4"),
        el("label", { style: { display: "flex", gap: ".4rem", alignItems: "center", fontWeight: "600" } }, el("input", { id: "land", type: "checkbox" }), "Landscape"),
        el("button.rw-btn", { onclick: build }, "Create PDF"))));
    document.getElementById("rw-year").textContent = new Date().getFullYear();
    document.getElementById("csv").value = "Name,Role,Year\nRoss Ward,Founder,2026\n\"Doe, Jane\",Engineer,2025\nSam Lee,Designer,2024";
  }
  function sel(id, opts, val) { const s = el("select", { id, "aria-label": "Page size" }); opts.forEach(([v, t]) => s.append(el("option", { value: v, selected: v === val ? "" : null }, t))); return s; }

  function build() {
    const rows = parseRows(document.getElementById("csv").value);
    if (!rows.length) return;
    let size = document.getElementById("size").value === "letter" ? PdfCore.LETTER.slice() : PdfCore.A4.slice();
    if (document.getElementById("land").checked) size = [size[1], size[0]];
    const doc = PdfCore.create({ size });
    const [pw, ph] = size, margin = 36;
    const cols = rows[0].length, colW = (pw - margin * 2) / cols;
    const rowH = 20, fontSize = 9;
    let y = margin;
    const title = document.getElementById("title").value;
    doc.addPage(size);
    doc.text(margin, y, title, { size: 16, font: "Helvetica-Bold" }); y += 28;

    const drawHeader = () => {
      doc.rect(margin, y, pw - margin * 2, rowH, { fill: [0.78, 0.2, 0.12] });
      rows[0].forEach((c, i) => doc.text(margin + i * colW + 4, y + 6, clip(c, colW), { size: fontSize, font: "Helvetica-Bold", color: [1, 1, 1] }));
      y += rowH;
    };
    drawHeader();
    for (let r = 1; r < rows.length; r++) {
      if (y + rowH > ph - margin) { doc.addPage(size); y = margin; drawHeader(); }
      if (r % 2 === 0) doc.rect(margin, y, pw - margin * 2, rowH, { fill: [0.96, 0.95, 0.93] });
      rows[r].forEach((c, i) => doc.text(margin + i * colW + 4, y + 6, clip(c, colW), { size: fontSize }));
      y += rowH;
    }
    function clip(s, w) { const max = Math.floor(w / (fontSize * 0.5)) - 1; s = String(s); return s.length > max ? s.slice(0, max - 1) + "…" : s; }
    download(new Blob([doc.save()], { type: "application/pdf" }), "table.pdf");
  }
  render();
})();
