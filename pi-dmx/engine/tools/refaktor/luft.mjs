// LUFT I EN TÄT FIL (12-25): en sats och ett fält per rad, klamrar runt allt som inte är en enkel rad. Uttrycken rörs inte.
//   node tools/refaktor/luft.mjs <src/fil.ts>                    skriver om filen
//   node tools/refaktor/luft.mjs --bevis <före.ts> <efter.ts>    säger om bara luft, klamrar, delade deklarationer och kommentarer skiljer
import ts from "typescript"; import { readFileSync, writeFileSync } from "node:fs";
const las = (p) => readFileSync(p, "utf8").replace(/\r\n/g, "\n"), trad = (p, s) => ts.createSourceFile(p, s, ts.ScriptTarget.ES2022, true), K = ts.SyntaxKind, BRED = 130;
if (process.argv[2] === "--bevis") {
  const norm = (p) => { const f = ts.factory, sf = trad("x.ts", las(p)), klam = (s) => ts.isBlock(s) ? s : f.createBlock([s], true);
    const dela = (l) => l.flatMap((s) => ts.isVariableStatement(s) && s.declarationList.declarations.length > 1 ? s.declarationList.declarations.map((d) => f.createVariableStatement(s.modifiers, f.createVariableDeclarationList([d], s.declarationList.flags))) : [s]);
    const t = ts.transform(sf, [(c) => { const v = (n0) => { const n = ts.visitEachChild(n0, v, c);
      if (ts.isIfStatement(n)) return f.updateIfStatement(n, n.expression, klam(n.thenStatement), n.elseStatement && (ts.isIfStatement(n.elseStatement) ? n.elseStatement : klam(n.elseStatement)));
      if (ts.isForStatement(n)) return f.updateForStatement(n, n.initializer, n.condition, n.incrementor, klam(n.statement)); if (ts.isWhileStatement(n)) return f.updateWhileStatement(n, n.expression, klam(n.statement));
      if (ts.isBlock(n)) return f.createBlock(dela([...n.statements]), true); if (ts.isSourceFile(n)) return f.updateSourceFile(n, dela([...n.statements])); return n; }; return (n) => ts.visitNode(n, v); }]);
    const kod = ts.createPrinter({ removeComments: true }).printFile(t.transformed[0]); const q = trad("y.ts", kod), ut = []; const g = (n) => { if (!n.getChildCount(q)) { const x = n.getText(q); if (x) ut.push(x); } else n.getChildren(q).forEach(g); }; g(q); return ut; };
  const a = norm(process.argv[3]), b = norm(process.argv[4]); let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const lika = i === a.length && a.length === b.length; console.log(lika ? `LUFTBEVIS OK: ${a.length} symboler lika` : `LUFTBEVIS FEL vid symbol ${i}: ${a.slice(i - 5, i + 5).join(" ")}  ||  ${b.slice(i - 5, i + 5).join(" ")}`); process.exit(lika ? 0 : 1);
}
const fil = process.argv[2], s = las(fil), sf = trad(fil, s), ut = [], txt = (n) => n.getText(sf), ind = (d) => "  ".repeat(d), rad = (p) => sf.getLineAndCharacterOfPosition(p).line;
const enkel = (n) => ts.isExpressionStatement(n) || ts.isReturnStatement(n) || ts.isContinueStatement(n) || ts.isBreakStatement(n);
const fore = (n, d) => {   // kommentarer och tomrader före satsen
  const triv = s.slice(n.getFullStart(), n.getStart(sf, false)), c = ts.getLeadingCommentRanges(s, n.getFullStart()) ?? []; let p = n.getFullStart();
  const forst = c.filter((r) => rad(r.pos) > rad(n.getFullStart()) || n.getFullStart() === 0); if (!triv.includes("/") && /\n\s*\n/.test(triv)) ut.push("");
  for (const r of forst) { if (/\n\s*\n/.test(s.slice(p, r.pos))) ut.push(""); ut.push(...s.slice(r.pos, r.end).split("\n").map((x, i) => ind(d) + (i ? " " + x.trim() : x))); p = r.end; } };
const lista = (L, d, skriv) => { for (let i = 0; i < L.length;) {   // satser som stod på samma rad får radens kommentar ovanför
  let j = i; while (j + 1 < L.length && rad(L[j + 1].getStart(sf, false)) === rad(L[j].getEnd())) j++;
  const eft = (ts.getTrailingCommentRanges(s, L[j].getEnd()) ?? []).map((r) => s.slice(r.pos, r.end)).join(" "); fore(L[i], d); const n0 = ut.length;
  for (let k = i; k <= j; k++) skriv(L[k], d); if (eft) { if (ut.length - n0 === 1) ut[n0] += "   " + eft; else ut.splice(n0, 0, ind(d) + eft); } i = j + 1; } };
const kropp = (n, d) => { if (ts.isBlock(n) && !n.statements.length) for (const k of txt(n).match(/\/\/.*|\/\*[\s\S]*?\*\//g) ?? []) ut.push(ind(d) + k); else if (ts.isBlock(n)) lista(n.statements, d, sats); else sats(n, d); };
const oppna = (b) => "{" + (ts.isBlock(b) && b.statements.length ? (ts.getTrailingCommentRanges(s, b.getStart(sf) + 1) ?? []).map((r) => "   " + s.slice(r.pos, r.end)).join("") : "");
const styr = (huvud, n, d, slut = "}") => { if (enkel(n) && slut === "}" && (ind(d) + huvud + " " + txt(n)).length <= BRED) ut.push(ind(d) + huvud + " " + txt(n)); else { ut.push(ind(d) + huvud + " " + oppna(n)); kropp(n, d + 1); ut.push(ind(d) + slut); } };
function sats(n, d) {
  if (ts.isVariableStatement(n)) { const l = n.declarationList, ord = txt(n).match(/^(export )?(const|let|var)/)[0]; if (d > 0) for (const v of l.declarations) ut.push(`${ind(d)}${ord} ${txt(v)};`); else ut.push(txt(n)); }
  else if (ts.isIfStatement(n)) { const h = `if (${txt(n.expression)})`; if (!n.elseStatement) return styr(h, n.thenStatement, d); let e = n, start = h;
    for (;;) { ut.push(ind(d) + start + " " + oppna(e.thenStatement)); kropp(e.thenStatement, d + 1); const x = e.elseStatement; if (!x) { ut.push(ind(d) + "}"); break; } if (ts.isIfStatement(x)) { start = `} else if (${txt(x.expression)})`; e = x; continue; } ut.push(ind(d) + "} else " + oppna(x)); kropp(x, d + 1); ut.push(ind(d) + "}"); break; } }
  else if (ts.isForStatement(n) || ts.isWhileStatement(n)) styr(s.slice(n.getStart(sf), n.statement.getFullStart()).trim(), n.statement, d);
  else if (ts.isBlock(n)) { ut.push(ind(d) + oppna(n)); lista(n.statements, d + 1, sats); ut.push(ind(d) + "}"); }
  else if (ts.isClassDeclaration(n)) { ut.push(s.slice(n.getStart(sf, false), n.members.pos)); lista(n.members, 1, medlem); ut.push("}"); }
  else if (ts.isFunctionDeclaration(n)) medlem(n, d);
  else ut.push(ind(d) + txt(n)); }
function medlem(n, d) { if (!n.body || !n.body.statements.length) return void ut.push(ind(d) + txt(n)); const h = s.slice(n.getStart(sf, false), n.body.getStart(sf));
  if (rad(n.getStart(sf, false)) === rad(n.getEnd()) && n.body.statements.length === 1 && (ind(d) + txt(n)).length <= BRED) return void ut.push(ind(d) + txt(n)); ut.push(ind(d) + h + oppna(n.body)); lista(n.body.statements, d + 1, sats); ut.push(ind(d) + "}"); }
lista(sf.statements, 0, sats); for (const r of ts.getLeadingCommentRanges(s, sf.endOfFileToken.getFullStart()) ?? []) ut.push(s.slice(r.pos, r.end));
const kom = (x) => (x.match(/\/\/.*|\/\*[\s\S]*?\*\//g) ?? []).length, ny = ut.join("\n") + "\n"; if (kom(ny) !== kom(s)) console.log(`VARNING: ${kom(s)} kommentarer före, ${kom(ny)} efter`);
writeFileSync(fil, ny); console.log(`${fil}: ${s.split("\n").length - 1} -> ${ut.length} rader, längsta ${Math.max(...ut.map((x) => x.length))}`);
