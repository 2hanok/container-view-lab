// 자동 검사 — tests/cases.md 의 검사표를 docs/process.js 로 돌려 기대와 비교한다.
// 하나라도 다르면 실패(종료 코드 1)로 끝난다.
// 실행: node tests/check.js        (사람이 읽는 결과)
//       node tests/check.js --json  (예: {"passed":8,"total":8})
var fs = require("fs");
var path = require("path");
var rules = require(path.join(__dirname, "..", "docs", "process.js"));
var text = fs.readFileSync(path.join(__dirname, "cases.md"), "utf8");

var cases = [];
text.split(/\r?\n/).forEach(function (line) {
  if (!/^\|\s*\d+\s*\|/.test(line)) return;
  var cells = line.split("|").slice(1, -1).map(function (s) { return s.trim(); });
  if (cells.length < 4) return;
  var inputs = [];
  cells[1].replace(/`([^`]*)`/g, function (_, v) { inputs.push(v); return ""; });
  var m = cells[2].match(/`([^`]*)`/);
  cases.push({ no: cells[0], inputs: inputs, expected: m ? m[1] : null });
});

var passed = 0, failures = [];
cases.forEach(function (c) {
  if (c.expected === null) { failures.push(c.no + "번 줄 · 기대 결과를 읽을 수 없음"); return; }
  var got = rules.describe(rules.build(c.inputs));
  if (got === c.expected) passed++;
  else failures.push(c.no + "번 줄 · 기대 «" + c.expected + "» · 실제 «" + got + "»");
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
