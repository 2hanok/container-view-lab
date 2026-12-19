// 선적일별 품목 규칙 처리 — 화면(docs/index.html)과 검사(tests/check.js)가 함께 쓴다.
// 규칙의 정본은 docs/data/RULES.md 이다. 규칙을 바꾸면 RULES.md와 이 파일을 같이 고친다.
(function (root) {
  var READY = "준비완료", WAIT = "준비중", CHECK = "확인 필요";

  // YYYY-MM-DD 형식이고 달력에 있는 날짜인가
  function validDate(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    var d = new Date(s + "T00:00:00Z");
    return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
  }

  function cmp(a, b) { return a.localeCompare(b, "en", { numeric: true }); }

  // lines: 칸 이름 줄을 뺀 CSV 줄들 (선적일, 컨테이너, 품목, 준비 상태)
  function build(lines) {
    var byDate = {}, review = [];
    lines.forEach(function (line, i) {
      var c = line.split(",").map(function (s) { return s.trim(); });
      var no = i + 1;
      if (c.length < 4 || !c[0] || !c[1] || !c[2]) {
        review.push({ no: no, text: line, reason: "칸이 비었거나 모자람" });
        return;
      }
      if (!validDate(c[0])) {
        review.push({ no: no, text: line, reason: "선적일이 날짜가 아님" });
        return;
      }
      var status = (c[3] === READY || c[3] === WAIT) ? c[3] : CHECK;
      if (status === CHECK) {
        review.push({ no: no, text: line, reason: c[3] ? "준비 상태가 보기에 없음" : "준비 상태가 비어 있음" });
      }
      if (!byDate[c[0]]) byDate[c[0]] = { date: c[0], map: {} };
      var g = byDate[c[0]];
      if (!g.map[c[1]]) g.map[c[1]] = { ct: c[1], items: [] };
      g.map[c[1]].items.push({ item: c[2], status: status });
    });
    var groups = Object.keys(byDate).sort(cmp).map(function (d) {
      var g = byDate[d];
      return {
        date: d,
        containers: Object.keys(g.map).sort(cmp).map(function (k) { return g.map[k]; })
      };
    });
    return { groups: groups, review: review, total: lines.length };
  }

  // 검사표의 기대 결과와 같은 글자로 풀어 쓴다.
  function describe(res) {
    var parts = res.groups.map(function (g) {
      return "날짜 " + g.date + ": " + g.containers.map(function (k) {
        return k.ct + "[" + k.items.map(function (it) { return it.item + " " + it.status; }).join(", ") + "]";
      }).join(" ");
    });
    if (res.review.length) parts.push("확인 필요 " + res.review.length + "줄");
    return parts.join(" / ");
  }

  var api = { build: build, describe: describe, validDate: validDate };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.ShipRules = api;
})(typeof window !== "undefined" ? window : this);
