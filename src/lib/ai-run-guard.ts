// Guards optional cloud (Gemma) reading on the capture screen against late answers.
// Every start gets a new monotonic token + AbortController; any save, navigation, reset, open, unmount,
// photo change or scope change cancels it synchronously. A response is applied only when its token is still
// current AND the draft/shop/user/photo snapshot is unchanged AND the draft is unrecorded on the details step.
export type AiScope = { draft: string; biz: string; user: string; photos: string; step: string; recorded: boolean };
export const photoSnapshot = (photos: { path: string }[]) => photos.map((p) => p.path).join("|");

export class AiRunGuard {
  private token = 0;
  private controller: AbortController | null = null;
  private scope: AiScope | null = null;

  start(scope: AiScope): { token: number; signal: AbortSignal } {
    this.cancel();
    this.controller = new AbortController();
    this.scope = { ...scope };
    return { token: this.token, signal: this.controller.signal };
  }
  /** Synchronous: the pending request is aborted and its answer can never be applied. */
  cancel(): void {
    this.token += 1;
    this.controller?.abort();
    this.controller = null;
    this.scope = null;
  }
  get pending(): boolean { return this.controller !== null; }
  /** True only if this exact run is still current and nothing that matters changed. Finishes the run. */
  accept(token: number, now: AiScope): boolean {
    const s = this.scope;
    const ok = token === this.token && !!s && !now.recorded && now.step === "details" &&
      s.draft === now.draft && s.biz === now.biz && s.user === now.user && s.photos === now.photos;
    if (token === this.token) { this.controller = null; this.scope = null; }
    return ok;
  }
}
