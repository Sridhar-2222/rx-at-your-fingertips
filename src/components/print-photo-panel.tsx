import { useEffect, useMemo, useState } from "react";

type Photo = { file: File; url: string };

const paperCss: Record<string, string> = {
  "58mm": "58mm auto",
  "80mm": "80mm auto",
  A4: "210mm 297mm",
  Custom: "var(--custom-width) var(--custom-height)",
};

export function PrintPhotoPanel() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [paper, setPaper] = useState<keyof typeof paperCss>("A4");
  const [orientation, setOrientation] = useState("portrait");
  const [fit, setFit] = useState("contain");
  const [quality, setQuality] = useState("standard");
  const [custom, setCustom] = useState({ width: "210", height: "297" });
  const [message, setMessage] = useState("ఫోటోలు ఎంచుకోండి / Choose photos");

  useEffect(() => () => photos.forEach((p) => URL.revokeObjectURL(p.url)), [photos]);

  const countText = useMemo(
    () => (photos.length ? `${photos.length} photos ready / ${photos.length} ఫోటోలు సిద్ధం` : message),
    [message, photos.length],
  );

  const addPhotos = (files: FileList | null) => {
    if (!files?.length) return;
    const next = Array.from(files)
      .filter((f) => f.type.startsWith("image/"))
      .map((file) => ({ file, url: URL.createObjectURL(file) }));
    setPhotos((old) => [...old, ...next]);
    setMessage(`${next.length} photos added / ${next.length} ఫోటోలు జోడించబడ్డాయి`);
  };

  const clear = () => {
    photos.forEach((p) => URL.revokeObjectURL(p.url));
    setPhotos([]);
    setMessage("ఫోటోలు ఎంచుకోండి / Choose photos");
  };

  const print = () => {
    if (!photos.length) return;
    const width = paper === "Custom" ? `${custom.width}mm` : paperCss[paper].split(" ")[0];
    const height = paper === "Custom" ? `${custom.height}mm` : paperCss[paper].split(" ")[1] ?? "auto";
    const imageFit = fit === "actual" ? "none" : fit;
    const page = window.open("", "_blank", "noopener,noreferrer");
    if (!page) {
      setMessage("Print window blocked. Allow pop-ups / ప్రింట్ విండోను అనుమతించండి");
      return;
    }
    page.document.write(`<!doctype html><html><head><title>Bharose print</title><style>
      @page{size:${width} ${height} ${orientation};margin:8mm}
      body{margin:0;font-family:Arial}.grid{display:grid;grid-template-columns:${fit === "one" ? "1fr" : "repeat(2,1fr)"};gap:8px}
      img{width:100%;max-height:260mm;object-fit:${imageFit};break-inside:avoid}
    </style></head><body><div class="grid">${photos
      .map((p) => `<img src="${p.url}" alt="">`)
      .join("")}</div><script>window.onload=()=>{window.print();window.onafterprint=()=>window.close()}<\/script></body></html>`);
    page.document.close();
  };

  const downloadEach = () => {
    photos.forEach((p, i) => {
      const a = document.createElement("a");
      a.href = p.url;
      a.download = `bharose-photo-${i + 1}-${p.file.name}`;
      a.click();
    });
    setMessage("Download started / డౌన్‌లోడ్ మొదలైంది");
  };

  return (
    <section className="space-y-3 rounded-xl border-2 border-primary/30 bg-card p-4 print:hidden">
      <h2 className="text-xl font-bold text-primary">ఫోటోలు ప్రింట్ / Photo print</h2>
      <p className="text-sm text-muted-foreground">ఒకేసారి చాలా ఫోటోలు ఎంచుకుని ప్రింట్ లేదా ఒక్కొక్కటి డౌన్‌లోడ్ చేయండి.</p>
      <div className="flex flex-wrap gap-2">
        <label className="inline-flex min-h-11 cursor-pointer items-center rounded-lg bg-primary px-3 font-semibold text-primary-foreground">
          ＋ Upload photos / ఫోటోలు
          <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => addPhotos(e.target.files)} />
        </label>
        <button type="button" onClick={clear} className="min-h-11 rounded-lg border-2 border-primary px-3 font-semibold text-primary">Clear / తీసివేయి</button>
      </div>
      <p role="status" className="text-sm font-semibold">{countText}</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <label className="text-sm font-semibold">Paper / పేపర్<select value={paper} onChange={(e) => setPaper(e.target.value as keyof typeof paperCss)} className="mt-1 min-h-11 w-full rounded-lg border-2 bg-background px-2"><option>58mm</option><option>80mm</option><option>A4</option><option>Custom</option></select></label>
        <label className="text-sm font-semibold">Direction<select value={orientation} onChange={(e) => setOrientation(e.target.value)} className="mt-1 min-h-11 w-full rounded-lg border-2 bg-background px-2"><option value="portrait">Portrait</option><option value="landscape">Landscape</option></select></label>
        <label className="text-sm font-semibold">Fit<select value={fit} onChange={(e) => setFit(e.target.value)} className="mt-1 min-h-11 w-full rounded-lg border-2 bg-background px-2"><option value="contain">Fit to page</option><option value="cover">Fill page</option><option value="actual">Actual size</option><option value="one">One per page</option></select></label>
        <label className="text-sm font-semibold">Quality<select value={quality} onChange={(e) => setQuality(e.target.value)} className="mt-1 min-h-11 w-full rounded-lg border-2 bg-background px-2"><option>standard</option><option>high</option><option>original</option></select></label>
      </div>
      {paper === "Custom" && <div className="grid grid-cols-2 gap-2"><label className="text-sm font-semibold">Width mm<input type="number" min="20" value={custom.width} onChange={(e) => setCustom({ ...custom, width: e.target.value })} className="mt-1 min-h-11 w-full rounded-lg border-2 bg-background px-2" /></label><label className="text-sm font-semibold">Height mm<input type="number" min="20" value={custom.height} onChange={(e) => setCustom({ ...custom, height: e.target.value })} className="mt-1 min-h-11 w-full rounded-lg border-2 bg-background px-2" /></label></div>}
      <div className="flex flex-wrap gap-2"><button type="button" disabled={!photos.length} onClick={print} className="min-h-11 rounded-lg bg-primary px-3 font-semibold text-primary-foreground disabled:opacity-50">Print / ప్రింట్</button><button type="button" disabled={!photos.length} onClick={downloadEach} className="min-h-11 rounded-lg border-2 border-primary px-3 font-semibold text-primary disabled:opacity-50">Download photos / డౌన్‌లోడ్</button></div>
      {photos.length > 0 && <div className="grid grid-cols-3 gap-2">{photos.map((p, i) => <img key={`${p.url}-${i}`} src={p.url} alt={p.file.name} className="h-24 w-full rounded-lg border object-contain" />)}</div>}
    </section>
  );
}
