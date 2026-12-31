// Edit button for change notes on every page (see src/lib/change-notes.ts). Shown only on a phone where a
// reviewer opened a page with ?edit=on. Notes stay on the phone; "Send" uses the phone's Share list.
import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { useLang } from "@/lib/i18n";
import {
  EDIT_FLAG_KEY,
  MAX_NOTE_LENGTH,
  addNote,
  clearNotes,
  editFlagFromSearch,
  noteTime,
  notesText,
  readNotes,
  removeNote,
  type ChangeNote,
} from "@/lib/change-notes";

const UI = {
  edit: { te: "మార్పు", en: "Edit" },
  title: { te: "ఈ పేజీలో మార్పు", en: "Change on this page" },
  hint: { te: "రాయండి, లేదా కీబోర్డ్ మైక్ నొక్కి చెప్పండి.", en: "Type, or tap the mic on your keyboard to speak." },
  save: { te: "సేవ్", en: "Save" },
  saved: { te: "సేవ్ అయింది", en: "Saved" },
  close: { te: "మూసివేయి", en: "Close" },
  list: { te: "సేవ్ చేసిన మార్పులు", en: "Saved changes" },
  send: { te: "అన్నీ పంపండి", en: "Send all" },
  copied: { te: "కాపీ అయింది. Claude చాట్‌లో పేస్ట్ చేయండి.", en: "Copied. Paste it in the Claude chat." },
  clear: { te: "అన్నీ తీసేయండి", en: "Clear all" },
  sure: { te: "పంపారా? అన్నీ తీసేయాలా?", en: "Sent them? Clear all?" },
  del: { te: "తీసేయి", en: "Remove" },
};

export function ChangeNotes() {
  const { t } = useLang();
  const page = useRouterState({ select: (s) => s.location.pathname });
  const [on, setOn] = useState(false);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [notes, setNotes] = useState<ChangeNote[]>([]);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    try {
      const flag = editFlagFromSearch(window.location.search);
      if (flag === true) localStorage.setItem(EDIT_FLAG_KEY, "on");
      if (flag === false) localStorage.removeItem(EDIT_FLAG_KEY);
      setOn(localStorage.getItem(EDIT_FLAG_KEY) === "on");
      setNotes(readNotes(localStorage));
    } catch {
      setOn(false);
    }
  }, [page]);

  if (!on) return null;

  const save = () => {
    if (!text.trim()) return;
    setNotes(addNote(localStorage, page, text));
    setText("");
    setMsg(t(UI.saved));
  };
  const send = async () => {
    const body = notesText(notes);
    if (!body) return;
    try {
      if (navigator.share) {
        await navigator.share({ text: body });
        return;
      }
    } catch {
      return; // person closed the Share list
    }
    try {
      await navigator.clipboard.writeText(body);
      setMsg(t(UI.copied));
    } catch {
      setMsg("");
    }
  };
  const clearAll = () => {
    if (!window.confirm(t(UI.sure))) return;
    clearNotes(localStorage);
    setNotes([]);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setMsg("");
        }}
        className="fixed bottom-4 left-4 z-[60] rounded-full bg-amber-500 px-4 py-2 text-sm font-semibold text-black shadow-lg"
        aria-label={t(UI.edit)}
      >
        ✏️ {t(UI.edit)}
        {notes.length > 0 ? ` · ${notes.length}` : ""}
      </button>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50" role="dialog" aria-modal="true">
          <div className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-4 text-slate-900">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{t(UI.title)}</h2>
              <button type="button" onClick={() => setOpen(false)} className="text-sm underline">
                {t(UI.close)}
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500">{page}</p>
            <textarea
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setMsg("");
              }}
              maxLength={MAX_NOTE_LENGTH}
              rows={4}
              placeholder={t(UI.hint)}
              className="mt-2 w-full rounded-lg border border-slate-300 p-2 text-base"
            />
            <div className="mt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={save}
                disabled={!text.trim()}
                className="rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-white disabled:opacity-40"
              >
                {t(UI.save)}
              </button>
              {msg && <span className="text-sm text-emerald-700">{msg}</span>}
            </div>
            {notes.length > 0 && (
              <div className="mt-4 border-t pt-3">
                <h3 className="font-semibold">
                  {t(UI.list)} ({notes.length})
                </h3>
                <ol className="mt-2 space-y-2">
                  {notes.map((n, i) => (
                    <li key={`${n.at}-${i}`} className="rounded-lg bg-slate-100 p-2 text-sm">
                      <div className="text-xs text-slate-500">
                        {n.page} · {noteTime(n.at)}
                      </div>
                      <div className="whitespace-pre-wrap">{n.text}</div>
                      <button
                        type="button"
                        onClick={() => setNotes(removeNote(localStorage, i))}
                        className="mt-1 text-xs text-red-700 underline"
                      >
                        {t(UI.del)}
                      </button>
                    </li>
                  ))}
                </ol>
                <div className="mt-3 flex gap-3">
                  <button type="button" onClick={send} className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white">
                    {t(UI.send)}
                  </button>
                  <button type="button" onClick={clearAll} className="px-2 py-2 text-sm text-red-700 underline">
                    {t(UI.clear)}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
