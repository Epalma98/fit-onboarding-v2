import { useEffect, useRef, useState } from "react";
import { tablePattern } from "../tables";

async function openPdf(file) {
  if (file.size > 40 * 1024 * 1024) throw Error("Choose a PDF under 40 MiB.");
  const [pdf, worker] = await Promise.all([
    import("pdfjs-dist/build/pdf.mjs"), import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
  ]);
  pdf.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdf.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false });
  try {
    return await task.promise;
  } catch {
    await task.destroy();
    throw Error("Choose a readable, unlocked PDF.");
  }
}

function Picker({ file, setFile, initial, title, onAdd, cancel }) {
  const canvas = useRef(null);
  const start = useRef(null);
  const [page, setPage] = useState(initial);
  const [total, setTotal] = useState(null);
  const [box, setBox] = useState(null);
  const [caption, setCaption] = useState(title);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!file) return;
    let stopped = false, doc, render;
    setReady(false);
    setBox(null);
    setError("");
    async function draw() {
      doc = await openPdf(file);
      if (stopped) return doc.destroy();
      setTotal(doc.numPages);
      if (!Number.isInteger(page) || page < 1 || page > doc.numPages)
        throw Error("Choose a page between 1 and " + doc.numPages + ".");
      const source = await doc.getPage(page);
      if (stopped) return;
      const size = source.getViewport({ scale: 1 });
      const viewport = source.getViewport({ scale: 2200 / Math.max(size.width, size.height) });
      const el = canvas.current;
      el.width = Math.ceil(viewport.width);
      el.height = Math.ceil(viewport.height);
      render = source.render({ canvas: el, viewport, annotationMode: 1 });
      await render.promise;
      if (!stopped) setReady(true);
    }
    draw().catch(e => { if (!stopped) setError(e.message); });
    return () => { stopped = true; render?.cancel(); doc?.destroy(); };
  }, [file, page]);

  function point(e) {
    const r = canvas.current.getBoundingClientRect();
    return [Math.max(0, Math.min(100, (e.clientX - r.left) * 100 / r.width)),
      Math.max(0, Math.min(100, (e.clientY - r.top) * 100 / r.height))];
  }

  function move(e) {
    if (!start.current) return;
    const [x, y] = point(e), [a, b] = start.current;
    setBox([Math.min(a,x), Math.min(b,y), Math.max(a,x), Math.max(b,y)].map(Math.round));
  }

  function add() {
    const source = canvas.current;
    const [x, y, right, bottom] = box.map((v, i) => Math.round(v * (i % 2 ? source.height : source.width) / 100));
    const crop = document.createElement("canvas");
    crop.width = right - x;
    crop.height = bottom - y;
    crop.getContext("2d").drawImage(source, -x, -y);
    const image = crop.toDataURL("image/png");
    if (image.length > 1500000) return setError("Select a smaller area or split the table into two parts.");
    onAdd({ id: "t" + crypto.randomUUID(), page, caption: caption.trim(), image });
  }

  const valid = ready && box && box[2] > box[0] && box[3] > box[1];
  return <div className="card">
    <h3>Keep the original table</h3>
    <p>Choose the source PDF and drag around the table, including headers and footnotes. Only the selected image is saved with the plan. Check for private information.</p>
    <label className="fl">Source PDF {file && "· " + file.name}
      <input type="file" accept="application/pdf" onChange={e => {
        if (e.target.files[0]) { setTotal(null); setFile(e.target.files[0]); }
      }} />
    </label>
    <label className="fl">PDF page {total && "of " + total}
      <input type="number" min="1" max={total || undefined} value={page || ""}
        onChange={e => setPage(Number(e.target.value))} />
    </label>
    {file && !ready && !error && <p role="status">Opening page…</p>}
    <div className="pdf-page" hidden={!ready}>
      <canvas ref={canvas} onPointerDown={e => {
        e.currentTarget.setPointerCapture(e.pointerId);
        start.current = point(e);
        setBox(null);
      }} onPointerMove={move} onPointerUp={e => { move(e); start.current = null; }}
        onPointerCancel={() => start.current = null} />
      {valid && <span style={{ left: box[0]+"%", top: box[1]+"%", width: (box[2]-box[0])+"%", height: (box[3]-box[1])+"%" }} />}
    </div>
    {ready && <>
      <div className="row">
        {["Left", "Top", "Right", "Bottom"].map((edge, i) => {
          const values = box || [0,0,100,100];
          return <label key={edge}>{edge} %
            <input type="number" min="0" max="100" value={values[i]} onChange={e =>
              setBox(values.map((v,j) => j === i ? Math.min(100, Math.max(0, Number(e.target.value))) : v))} />
          </label>;
        })}
      </div>
      <label className="fl">Table description<input type="text" maxLength={200} value={caption} onChange={e => setCaption(e.target.value)} /></label>
    </>}
    {error && <p role="alert">{error}</p>}
    <div className="row">
      <button disabled={!valid || !caption.trim()} onClick={add}>Use selected table</button>
      <button className="alt" onClick={cancel}>Close</button>
    </div>
  </div>;
}

export function TableImage({ table }) {
  return <figure className="original-table">
    <figcaption>{table.caption} · PDF page {table.page}</figcaption>
    <div tabIndex={0}><img src={table.image} alt={table.caption} /></div>
  </figure>;
}

export default function PdfTable({ section, update, source }) {
  const local = useState(null);
  const [file, setFile] = source || local;
  const [target, setTarget] = useState(null);
  const tables = section.tables || [];
  const markers = [...section.body.matchAll(tablePattern)];
  return <div className="table-tools">
    {markers.length > 0 && <p className="muted">Move a [[table:…]] marker in Content to reposition its table. Keep the whole marker together.</p>}
    {markers.map((m, i) => {
      const table = tables.find(t => t.id === m[1]);
      return <div key={i}>
        {table && <TableImage table={table} />}
        <button className="link" onClick={() => setTarget(m)}>{table ? "Replace table" : "Select table from PDF page " + m[1]}</button>
        <button className="link" onClick={() => {
          if (confirm("Remove this table from the section?"))
            update({ body: section.body.slice(0,m.index) + section.body.slice(m.index + m[0].length) });
        }}>Remove table</button>
      </div>;
    })}
    {!target && <button className="link" onClick={() => setTarget([])}>+ Add original PDF table</button>}
    {target && <Picker key={target.index ?? "new"} file={file} setFile={setFile}
      initial={tables.find(t => t.id === target[1])?.page || Number(target[1]) || 1}
      title={section.title} cancel={() => setTarget(null)} onAdd={table => {
        const marker = "[[table:" + table.id + "]]";
        const text = section.body;
        if (target[0] && !text.startsWith(target[0], target.index)) {
          setTarget(null);
          alert("The content changed. Select the table again.");
          return;
        }
        const body = target[0] ? text.slice(0,target.index) + marker + text.slice(target.index + target[0].length)
          : text + (text ? "\n\n" : "") + marker;
        update({ body, tables: [...tables, table] });
        setTarget(null);
      }} />}
  </div>;
}
