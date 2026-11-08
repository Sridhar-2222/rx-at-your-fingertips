import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Pencil, Plus, Send, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { UploadChoices } from "@/components/upload-choices";
import {
  commandText,
  LANG_LABEL,
  STARTERS,
  tcUi as u,
  type AnswerLang,
  type Starter,
  type TeamCommand,
} from "@/lib/team-commands";

// New table (20261108075106), not in the generated types yet.
const db = () => supabase as unknown as SupabaseClient;
const input = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";
const btn =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 font-bold disabled:opacity-50";
const chip = (on: boolean) =>
  `min-h-11 rounded-full border-2 px-3 text-sm font-semibold ${on ? "border-primary bg-primary text-primary-foreground" : "border-primary text-primary"}`;

export function useTeamCommands(businessId: string | null | undefined) {
  return useQuery({
    queryKey: ["team-commands", businessId],
    enabled: !!businessId,
    queryFn: async () => {
      const { data, error } = await db()
        .from("team_commands")
        .select("id,name,instruction,needs_photos,answer_lang")
        .eq("business_id", businessId!)
        .order("name");
      if (error) throw error;
      return (data ?? []) as TeamCommand[];
    },
  });
}

/** One command, ready to send: optional details, photos when the command needs them, then the Share list. */
export function CommandRunner({
  cmd,
  initialDetails = "",
  onDone,
}: {
  cmd: TeamCommand;
  initialDetails?: string;
  onDone?: () => void;
}) {
  const { t } = useLang();
  const [details, setDetails] = useState(initialDetails);
  const [photos, setPhotos] = useState<File[]>([]);
  const [msg, setMsg] = useState<{ en: string; te: string } | null>(null);
  const text = commandText(cmd, details);
  async function send() {
    if (cmd.needs_photos && photos.length === 0) {
      setMsg(u.needPhotos);
      return;
    }
    const files = photos.slice(0, 10);
    try {
      const data: ShareData = files.length ? { files, text } : { text };
      if (typeof navigator.share === "function" && (!files.length || navigator.canShare?.(data))) {
        await navigator.share(data);
        setMsg(u.sent);
        onDone?.();
        return;
      }
      throw new Error("no_share");
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        /* clipboard blocked */
      }
      setMsg(u.copied);
    }
  }
  return (
    <div className="space-y-3 rounded-xl border-2 border-accent bg-accent/10 p-3">
      <p className="text-lg font-bold">{cmd.name}</p>
      <label className="block text-sm font-semibold">
        {t(u.details)}
        <textarea
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          rows={2}
          maxLength={600}
          className="mt-1 w-full min-w-0 rounded-lg border-2 border-input bg-background p-2 font-normal"
        />
      </label>
      {cmd.needs_photos && (
        <div className="space-y-1">
          <p className="font-semibold">{t(u.addPhotos)}</p>
          <UploadChoices
            multiple
            onFiles={(files) => {
              const all = [
                ...photos,
                ...files.filter((f) => f.type.startsWith("image/") || f.type === "application/pdf"),
              ];
              setPhotos(all.slice(0, 10));
              setMsg(all.length > 10 ? u.tooMany : null);
            }}
          />
          {photos.length > 0 && (
            <p className="text-sm">
              📷 {photos.length} {t(u.photosAdded)}{" "}
              <button type="button" className="underline" onClick={() => setPhotos([])}>
                ×
              </button>
            </p>
          )}
        </div>
      )}
      <button
        type="button"
        onClick={() => void send()}
        className={`${btn} w-full bg-primary text-primary-foreground`}
      >
        <Send aria-hidden className="h-5 w-5" /> {t(u.send)}
      </button>
      <details className="text-sm">
        <summary className="cursor-pointer font-semibold">{t(u.preview)}</summary>
        <pre className="mt-1 whitespace-pre-wrap font-sans">{text}</pre>
      </details>
      {msg && (
        <p role="status" className="font-semibold">
          {t(msg)}
        </p>
      )}
      <p className="text-xs text-muted-foreground">{t(u.privacy)}</p>
    </div>
  );
}

/** The team's command list: everyone can use; the owner or an admin adds, edits and deletes. */
export function TeamCommands({
  businessId,
  kind,
  canManage,
  runId,
}: {
  businessId: string;
  kind: string;
  canManage: boolean;
  runId?: string | undefined;
}) {
  const { t } = useLang();
  const qc = useQueryClient();
  const cmds = useTeamCommands(businessId);
  const [open, setOpen] = useState<string | null>(runId ?? null);
  const [form, setForm] = useState<(Starter & { id?: string }) | null>(null);
  const [err, setErr] = useState<{ en: string; te: string } | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ["team-commands", businessId] });
  const save = useMutation({
    mutationFn: async (c: Starter & { id?: string }) => {
      const row = {
        name: c.name.trim(),
        instruction: c.instruction.trim(),
        needs_photos: c.needs_photos,
        answer_lang: c.answer_lang,
      };
      const { error } = c.id
        ? await db().from("team_commands").update(row).eq("id", c.id).eq("business_id", businessId)
        : await db()
            .from("team_commands")
            .insert({ ...row, business_id: businessId });
      if (error) throw new Error(error.code === "23505" ? "duplicate" : "failed");
    },
    onSuccess: () => {
      setForm(null);
      setErr(null);
      void refresh();
    },
    onError: (e) => setErr((e as Error).message === "duplicate" ? u.duplicate : u.failed),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await db()
        .from("team_commands")
        .delete()
        .eq("id", id)
        .eq("business_id", businessId);
      if (error) throw error;
    },
    onSuccess: () => void refresh(),
  });
  const have = new Set((cmds.data ?? []).map((c) => c.name.toLowerCase()));
  const starters = (STARTERS[kind] ?? []).filter((s) => !have.has(s.name.toLowerCase()));

  return (
    <div className="space-y-4">
      {cmds.data?.length === 0 && <p>{t(u.none)}</p>}
      <ul className="space-y-2">
        {(cmds.data ?? []).map((c) => (
          <li key={c.id} className="space-y-2 rounded-xl border bg-card p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-bold">
                {c.name}
                {c.needs_photos ? " 📷" : ""}
                {c.answer_lang ? (
                  <span className="font-normal text-muted-foreground">
                    {" "}
                    · {t(LANG_LABEL[c.answer_lang])}
                  </span>
                ) : null}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(open === c.id ? null : c.id)}
                  className={`${btn} bg-primary text-primary-foreground`}
                >
                  {t(u.run)}
                </button>
                {canManage && (
                  <button
                    type="button"
                    aria-label={t(u.edit)}
                    onClick={() => setForm({ ...c })}
                    className={`${btn} border-2 border-primary px-3 text-primary`}
                  >
                    <Pencil aria-hidden className="h-4 w-4" />
                  </button>
                )}
                {canManage && (
                  <button
                    type="button"
                    aria-label={t(u.remove)}
                    onClick={() => {
                      if (window.confirm(t(u.removeAsk))) remove.mutate(c.id);
                    }}
                    className={`${btn} border-2 border-destructive px-3 text-destructive`}
                  >
                    <Trash2 aria-hidden className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
            {open === c.id && <CommandRunner cmd={c} />}
          </li>
        ))}
      </ul>

      {canManage ? (
        <>
          {starters.length > 0 && (
            <div className="space-y-2">
              <p className="font-semibold">{t(u.suggested)}</p>
              <div className="flex flex-wrap gap-2">
                {starters.map((s) => (
                  <button
                    key={s.name}
                    type="button"
                    onClick={() => setForm({ ...s })}
                    className={chip(false)}
                  >
                    + {s.name}
                  </button>
                ))}
              </div>
            </div>
          )}
          {!form && (
            <button
              type="button"
              onClick={() =>
                setForm({ name: "", instruction: "", needs_photos: false, answer_lang: "te+en" })
              }
              className={`${btn} w-full border-2 border-primary text-primary`}
            >
              <Plus aria-hidden className="h-5 w-5" /> {t(u.add)}
            </button>
          )}
          {form && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                save.mutate(form);
              }}
              className="space-y-3 rounded-2xl border-2 border-primary p-4"
            >
              <label className="block font-semibold">
                {t(u.name)}
                <input
                  required
                  maxLength={60}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className={input}
                />
              </label>
              <label className="block font-semibold">
                {t(u.instruction)}
                <textarea
                  required
                  maxLength={2000}
                  rows={6}
                  value={form.instruction}
                  onChange={(e) => setForm({ ...form, instruction: e.target.value })}
                  className="mt-1 w-full min-w-0 rounded-lg border-2 border-input bg-background p-2 font-normal"
                />
              </label>
              <label className="flex items-center gap-3 font-semibold">
                <input
                  type="checkbox"
                  className="h-6 w-6"
                  checked={form.needs_photos}
                  onChange={(e) => setForm({ ...form, needs_photos: e.target.checked })}
                />{" "}
                {t(u.photos)}
              </label>
              <fieldset className="space-y-2">
                <legend className="font-semibold">{t(u.language)}</legend>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(LANG_LABEL) as AnswerLang[]).map((l) => (
                    <button
                      key={l}
                      type="button"
                      aria-pressed={form.answer_lang === l}
                      onClick={() => setForm({ ...form, answer_lang: l })}
                      className={chip(form.answer_lang === l)}
                    >
                      {t(LANG_LABEL[l])}
                    </button>
                  ))}
                </div>
              </fieldset>
              <div className="grid grid-cols-2 gap-2">
                <button
                  disabled={save.isPending}
                  className={`${btn} bg-accent text-accent-foreground`}
                >
                  {t(u.save)}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setForm(null);
                    setErr(null);
                  }}
                  className={`${btn} border-2`}
                >
                  ×
                </button>
              </div>
              {err && (
                <p role="alert" className="font-semibold text-destructive">
                  {t(err)}
                </p>
              )}
            </form>
          )}
        </>
      ) : (
        <p className="text-sm text-muted-foreground">{t(u.ownerOnly)}</p>
      )}
    </div>
  );
}
