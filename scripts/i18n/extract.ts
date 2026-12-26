// Lists every English source text the app shows through t({en, te}) so Tamil / Kannada catalogs can be checked.
// Run: bun scripts/i18n/extract.ts [--missing ta|kn] [--by-file]
import ts from "typescript";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

export type Found = Map<string, Set<string>>; // english text -> files

function files(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) files(p, out);
    else if (/\.(ts|tsx)$/.test(n) && !/\.test\.ts$/.test(n) && !/\.gen\.ts$/.test(n) && !p.includes("/i18n/")) out.push(p);
  }
  return out;
}
const str = (e: ts.Expression | undefined): string | null =>
  e && (ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e)) ? e.text : null;

function scan(file: string, found: Found) {
  const src = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
  const add = (en: string | null) => { if (en && en.trim()) (found.get(en) ?? found.set(en, new Set()).get(en)!).add(file); };
  // local helpers like  const p = (en: string, te: string) => ({ en, te })
  const helpers = new Map<string, number>(); // name -> index of the en argument
  const visitDecl = (n: ts.Node) => {
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer && ts.isArrowFunction(n.initializer)) {
      const ps = n.initializer.parameters.map((x) => x.name.getText());
      const body = n.initializer.body.getText();
      if (ps.includes("en") && ps.includes("te") && /\ben\b/.test(body) && /\bte\b/.test(body)) helpers.set(n.name.text, ps.indexOf("en"));
    }
    if (ts.isFunctionDeclaration(n) && n.name) {
      const ps = n.parameters.map((x) => x.name.getText());
      if (ps.includes("en") && ps.includes("te")) helpers.set(n.name.text, ps.indexOf("en"));
    }
    ts.forEachChild(n, visitDecl);
  };
  visitDecl(src);
  const visit = (n: ts.Node) => {
    if (ts.isObjectLiteralExpression(n)) {
      let en: string | null = null, te = false;
      for (const p of n.properties) if (ts.isPropertyAssignment(p)) {
        const k = p.name.getText().replace(/['"]/g, "");
        if (k === "en") en = str(p.initializer);
        if (k === "te") te = true;
      }
      if (te) add(en);
    }
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && helpers.has(n.expression.text))
      add(str(n.arguments[helpers.get(n.expression.text)!]));
    ts.forEachChild(n, visit);
  };
  visit(src);
}

export function extract(): Found {
  const found: Found = new Map();
  for (const f of files("src")) scan(f, found);
  return found;
}

if (import.meta.main) {
  const found = extract();
  const arg = process.argv.indexOf("--missing");
  if (arg > 0) {
    const loc = process.argv[arg + 1];
    const cat = (await import(`../../src/lib/i18n/${loc}.ts`)).default as Record<string, string>;
    const missing = [...found.keys()].filter((k) => !(k in cat));
    console.log(JSON.stringify(missing, null, 0));
    console.error(`${loc}: ${found.size - missing.length} of ${found.size} translated, ${missing.length} missing`);
  } else if (process.argv.includes("--by-file")) {
    const per = new Map<string, number>();
    for (const fs of found.values()) for (const f of fs) per.set(f, (per.get(f) ?? 0) + 1);
    for (const [f, n] of [...per].sort((a, b) => b[1] - a[1])) console.log(n, f);
  } else console.log(found.size, "texts,", [...found.keys()].reduce((s, k) => s + k.length, 0), "characters");
}
