<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- All visible landing/role text lives in src/lib/content.ts as {en, te} pairs, read via useLang() — keeps Telugu/English in sync and testable (bun test src/lib).
- Pharmacy Stock (Sai Stock migration) text and statuses live in src/lib/stock-content.ts as fixed values; no DB reads until the owner approves a later stage, so nothing claims to be connected before it is.
- Test files (*.test.ts) are run with bun test and excluded from tsconfig, because bun global types break the Supabase fetch types.
- Role dashboard previews read fixed text from src/lib/dashboard-content.ts; a feature may be marked "working" only after it is verified with secure role access, so previews never overstate what exists.
