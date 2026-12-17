// 자동 검사 — tests/cases.md 의 검사표를 docs/process.js 로 돌려 기대와 비교한다.
// 하나라도 다르면 실패(종료 코드 1)로 끝난다.
// 실행: node tests/check.js        (사람이 읽는 결과)
//       node tests/check.js --json  (예: {"passed":10,"total":10})
var fs = require("fs");
var path = require("path");
var rules = require(path.join(__dirname, "..", "docs", "process.js"));
var text = fs.readFileSync(path.join(__dirname, "cases.md"), "utf8");

var WORDS = ["표시", "제외", "중복"];

// 기대 처리 칸을 줄별 결과 배열로 바꾼다.
// «앞줄 표시, 뒷줄 중복» → ["표시","중복"], 두 줄 입력의 «중복» → ["표시","중복"], 한 줄 입력의 «제외» → ["제외"]
function parseExpected(cell, lineCount) {
  var s = cell.replace(/\s+/g, "");
  var m = s.match(/^앞줄(표시|제외|중복),뒷줄(표시|제외|중복)$/);
  if (m) return [m[1], m[2]];
  if (WORDS.indexOf(s) >= 0) {
    if (lineCount === 1) return [s];
    if (lineCount === 2 && s === "중복") return ["표시", "중복"];
  }
  return null;
}

var cases = [];
text.split(/\r?\n/).forEach(function (line) {
  if (!/^\|\s*\d+\s*\|/.test(line)) return;
  var cells = line.split("|").slice(1, -1).map(function (s) { return s.trim(); });
  if (cells.length < 4) return;
  var inputs = [];
  cells[1].replace(/`([^`]*)`/g, function (_, v) { inputs.push(v); return ""; });
  cases.push({ no: cells[0], inputs: inputs, input: cells[1], expected: cells[2] });
});

var passed = 0, failures = [];
cases.forEach(function (c) {
  var want = parseExpected(c.expected, c.inputs.length);
  if (!want) { failures.push(c.no + "번 줄 · 기대 처리를 읽을 수 없음: «" + c.expected + "»"); return; }
  var res = rules.judge(c.inputs, 1);
  var ok = want.length === res.status.length && want.every(function (w, i) { return w === res.status[i]; });
  var detail = "";
  // 정렬 순서를 보는 줄(입력 칸에 «정렬»이 있고 모두 표시)은 표시되는 순서도 입력 순서와 같아야 한다.
  if (ok && /정렬/.test(c.input) && want.every(function (w) { return w === "표시"; })) {
    var got = res.kept.map(function (k) { return k.join(","); });
    var exp = c.inputs.map(function (l) { return l.split(",").map(function (s) { return s.trim(); }).join(","); });
    if (JSON.stringify(got) !== JSON.stringify(exp)) { ok = false; detail = " · 표시 순서 기대 " + exp.join(" → ") + " · 실제 " + got.join(" → "); }
  }
  if (ok) passed++;
  else failures.push(c.no + "번 줄 · 기대 " + want.join(", ") + " · 실제 " + res.status.join(", ") + detail);
});

var total = cases.length;
if (process.argv.indexOf("--json") >= 0) {
  console.log(JSON.stringify({ passed: passed, total: total }));
} else {
  console.log(total + "줄 중 통과 " + passed);
  failures.forEach(function (f) { console.log("실패: " + f); });
  if (total > 0 && passed === total) console.log("검사 " + passed + "/" + total + " 통과");
}
process.exit(total > 0 && passed === total ? 0 : 1);
