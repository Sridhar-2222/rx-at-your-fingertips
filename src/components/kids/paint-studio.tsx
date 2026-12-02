// Painting studio: brushes (round, crayon, rainbow), colours, shapes, stamps, eraser, undo. Pure canvas on this phone;
// the picture is kept in the phone's own storage (Kids creations) when the child taps Save. No upload, no account.
import { useCallback, useEffect, useRef, useState } from "react";
import { useLang } from "@/lib/i18n";
import {
  BRUSH_SIZES, PALETTE, popUndo, pushUndo, rainbowAt, SHAPES, STAMPS, type Shape, type Tool,
} from "@/lib/kids-create";

const SIZE = 720;
const TOOLS: { id: Tool; icon: string; te: string; en: string }[] = [
  { id: "brush", icon: "🖌️", te: "కుంచె", en: "Brush" }, { id: "crayon", icon: "🖍️", te: "క్రేయాన్", en: "Crayon" },
  { id: "rainbow", icon: "🌈", te: "ఇంద్రధనస్సు", en: "Rainbow" }, { id: "shape", icon: "🔷", te: "ఆకారాలు", en: "Shapes" },
  { id: "stamp", icon: "🐘", te: "స్టాంపులు", en: "Stamps" }, { id: "eraser", icon: "🧽", te: "రబ్బరు", en: "Eraser" },
];
const SHAPE_ICON: Record<Shape, string> = { circle: "⚪", square: "⬜", triangle: "🔺", star: "★", heart: "♥" };

function drawShape(c: CanvasRenderingContext2D, shape: Shape, x: number, y: number, r: number) {
  c.beginPath();
  if (shape === "circle") c.arc(x, y, r, 0, Math.PI * 2);
  else if (shape === "square") c.rect(x - r, y - r, r * 2, r * 2);
  else if (shape === "triangle") { c.moveTo(x, y - r); c.lineTo(x + r, y + r * 0.8); c.lineTo(x - r, y + r * 0.8); c.closePath(); }
  else if (shape === "star") { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); }
  else { c.moveTo(x, y + r * 0.9); c.bezierCurveTo(x - r * 1.5, y - r * 0.1, x - r * 0.6, y - r * 1.1, x, y - r * 0.4); c.bezierCurveTo(x + r * 0.6, y - r * 1.1, x + r * 1.5, y - r * 0.1, x, y + r * 0.9); c.closePath(); }
  c.fill();
}

export function PaintStudio({ onSave, saving, onHome }: { onSave: (blob: Blob) => void; saving: boolean; onHome: () => void }) {
  const { t } = useLang();
  const cv = useRef<HTMLCanvasElement | null>(null);
  const stack = useRef<ImageData[]>([]);
  const last = useRef<{ x: number; y: number } | null>(null);
  const run = useRef(0);
  const [tool, setTool] = useState<Tool>("brush");
  const [color, setColor] = useState<string>(PALETTE[7]);
  const [size, setSize] = useState<number>(BRUSH_SIZES[1]);
  const [shape, setShape] = useState<Shape>("star");
  const [stamp, setStamp] = useState<string>(STAMPS[0]);
  const [undoLeft, setUndoLeft] = useState(0);
  const [dirty, setDirty] = useState(false);

  const ctx = () => cv.current!.getContext("2d", { willReadFrequently: true })!;
  const snap = useCallback(() => { stack.current = pushUndo(stack.current, ctx().getImageData(0, 0, SIZE, SIZE)); setUndoLeft(stack.current.length - 1); }, []);
  useEffect(() => { const c = ctx(); c.fillStyle = "#ffffff"; c.fillRect(0, 0, SIZE, SIZE); snap(); }, [snap]);

  const at = (e: React.PointerEvent) => { const r = cv.current!.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * SIZE, y: ((e.clientY - r.top) / r.height) * SIZE }; };
  const stampAt = (x: number, y: number) => {
    const c = ctx();
    if (tool === "shape") { c.fillStyle = color; drawShape(c, shape, x, y, size * 2.2); }
    else { c.font = `${size * 5}px serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(stamp, x, y); }
  };
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault(); cv.current!.setPointerCapture(e.pointerId);
    const { x, y } = at(e); setDirty(true);
    if (tool === "shape" || tool === "stamp") { stampAt(x, y); snap(); return; }
    last.current = { x, y }; run.current = 0; line(x, y, x, y);
  };
  function line(x0: number, y0: number, x1: number, y1: number) {
    const c = ctx(); c.lineCap = "round"; c.lineJoin = "round";
    c.lineWidth = tool === "crayon" ? size * 1.2 : size;
    c.strokeStyle = tool === "eraser" ? "#ffffff" : tool === "rainbow" ? rainbowAt(run.current++) : color;
    c.globalAlpha = tool === "crayon" ? 0.55 : 1;
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    if (tool === "crayon") { c.globalAlpha = 0.5; c.fillStyle = color; for (let i = 0; i < 6; i++) c.fillRect(x1 + (Math.random() - 0.5) * size * 1.4, y1 + (Math.random() - 0.5) * size * 1.4, 2, 2); }
    c.globalAlpha = 1;
  }
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => { if (!last.current) return; const { x, y } = at(e); line(last.current.x, last.current.y, x, y); last.current = { x, y }; };
  const up = () => { if (last.current) { last.current = null; snap(); } };
  const undo = () => { const r = popUndo(stack.current); if (r.state) { stack.current = r.stack; ctx().putImageData(r.state, 0, 0); setUndoLeft(r.stack.length - 1); } };
  const clear = () => { if (!window.confirm(t({ te: "అంతా తుడిచేయాలా?", en: "Clear the whole picture?" }))) return; const c = ctx(); c.fillStyle = "#ffffff"; c.fillRect(0, 0, SIZE, SIZE); snap(); setDirty(false); };
  const save = () => cv.current!.toBlob((b) => { if (b) onSave(b); }, "image/png");

  const pill = "min-h-12 rounded-2xl px-3 text-base font-extrabold shadow-sm";
  return (
    <div className="space-y-3">
      <canvas ref={cv} width={SIZE} height={SIZE} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        aria-label={t({ te: "బొమ్మ గీసే కాగితం", en: "Painting paper" })} className="aspect-square w-full touch-none rounded-3xl border-4 border-white bg-white shadow-lg" style={{ cursor: "crosshair" }} />
      <div className="flex flex-wrap gap-2" role="toolbar" aria-label="Tools">
        {TOOLS.map((x) => (
          <button key={x.id} type="button" aria-pressed={tool === x.id} onClick={() => setTool(x.id)}
            className={`${pill} flex flex-col items-center leading-tight ${tool === x.id ? "bg-violet-600 text-white" : "bg-white text-violet-900"}`}><span className="text-xl" aria-hidden>{x.icon}</span><span className="text-xs">{t({ te: x.te, en: x.en })}</span></button>
        ))}
      </div>
      {tool === "shape" && <div className="flex gap-2" aria-label="Shapes">{SHAPES.map((s) => <button key={s} type="button" aria-pressed={shape === s} aria-label={s} onClick={() => setShape(s)} className={`${pill} w-14 text-2xl ${shape === s ? "bg-fuchsia-600 text-white" : "bg-white"}`}>{SHAPE_ICON[s]}</button>)}</div>}
      {tool === "stamp" && <div className="flex flex-wrap gap-2" aria-label="Stamps">{STAMPS.map((s) => <button key={s} type="button" aria-pressed={stamp === s} onClick={() => setStamp(s)} className={`${pill} w-14 text-2xl ${stamp === s ? "bg-fuchsia-600" : "bg-white"}`}>{s}</button>)}</div>}
      <div className="flex flex-wrap gap-2" aria-label="Colours">
        {PALETTE.map((c) => <button key={c} type="button" aria-label={c} aria-pressed={color === c} onClick={() => { setColor(c); if (tool === "eraser" || tool === "stamp") setTool("brush"); }}
          className={`h-11 w-11 rounded-full border-4 ${color === c ? "border-violet-700" : "border-white"} shadow`} style={{ background: c }} />)}
      </div>
      <div className="flex items-center gap-2" aria-label="Size">
        {BRUSH_SIZES.map((s, i) => <button key={s} type="button" aria-pressed={size === s} aria-label={`size ${i + 1}`} onClick={() => setSize(s)} className={`grid h-12 w-12 place-items-center rounded-full ${size === s ? "bg-violet-600" : "bg-white"} shadow`}><span className="rounded-full" style={{ width: 8 + i * 8, height: 8 + i * 8, background: size === s ? "#fff" : "#1c1233" }} /></button>)}
        <span className="flex-1" />
        <button type="button" onClick={undo} disabled={undoLeft === 0} className={`${pill} bg-white text-violet-900 disabled:opacity-40`}>↩️ {t({ te: "రద్దు", en: "Undo" })}</button>
        <button type="button" onClick={clear} className={`${pill} bg-white text-rose-700`}>🗑️</button>
      </div>
      <button type="button" disabled={!dirty || saving} onClick={save} className={`${pill} w-full min-h-14 bg-emerald-500 text-lg text-white disabled:opacity-50`}>💾 {t({ te: "నా గ్యాలరీలో దాచు", en: "Save to my gallery" })}</button>
      <button type="button" onClick={onHome} className="mx-auto block min-h-11 px-4 font-bold text-slate-600 underline">{t({ te: "హోమ్", en: "Home" })}</button>
    </div>
  );
}
