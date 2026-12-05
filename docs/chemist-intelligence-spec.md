# Chemist business intelligence
Not daily bookkeeping. Reuse existing authenticated chemist routes, OCR and Rx Desk. No new paid services.
## Input contract
Shop-scoped, owner-authorized confirmed summaries; period, source, coverage, metric, amount in paise, optional category. Unknown is null, never zero. Separate monthly totals from daily or product detail; never add overlapping sources. Corrections replace confirmed versions. Keep provenance. No patient identifiers needed.
## Modules
Sales: DoD, MoM, YoY, daily averages, seasonality, targets, comparable elapsed periods.
Expenses: independent category totals, MoM/YoY, recurring costs, expense ratio only with sales.
Profit: reported profit separate from computed gross and operating profit. Net sales minus confirmed COGS minus complete operating expenses. Never use purchases alone as COGS. Negative profits supported.
Products: mutually exclusive primary categories (branded, generic, surgical, consumer, other); independent cold-chain and therapy tags. Unclassified visible. Category sales, growth, share, margin only with cost, purchase trends, inventory turnover only with stock and COGS.
Additional: supplier concentration, effective purchase cost including free units, returns/credit recovery, blocked capital, break-even, branch comparisons, data coverage and actual benefits. Each requires appropriate inputs; no inferred facts.
## UI
Telugu/English owner-facing intelligence entry under Rx Desk; select any module independently. Manual monthly summaries first, optional daily sales book photos and existing Excel import with review. Show missing data and provenance, comparisons and evidence-based consultation; no forced accounting.
## Acceptance before release
Test missing versus zero, zero prior period, negative profit, year boundary, incomplete months, duplicate imports, category overlap, returns and costs, expense-only user, sales-only user, shop isolation, owner authorization, mobile Telugu layout. Existing screens must not regress. Add persistent storage only with RLS and reviewed migration; no live migration or deployment from this draft.
