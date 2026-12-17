// 운동 루틴 규칙 처리 — 화면(docs/index.html)과 검사(tests/check.js)가 함께 쓴다.
// 규칙의 정본은 docs/data/RULES.md 이다. 규칙을 바꾸면 RULES.md와 이 파일을 같이 고친다.
(function (root) {
  var DAYS = ["월", "화", "수", "목", "금", "토", "일"];
  var PARTS = ["상체", "하체", "어깨", "등", "전신", "유산소"];
  var GOALS = ["감량", "근력", "스트레칭"];

  // lines: 칸 이름 줄을 뺀 CSV 줄들, firstNo: 첫 줄의 파일 줄 번호(칸 이름이 1줄이면 2)
  function judge(lines, firstNo) {
    var kept = [], skipped = [], status = [], seen = {};
    lines.forEach(function (line, i) {
      var c = line.split(",").map(function (s) { return s.trim(); });
      var no = i + firstNo;
      var reason = "";
      if (c.length < 4 || !c[0] || !c[1] || !c[2] || !c[3]) reason = "필수 칸이 비어 있음";
      else if (DAYS.indexOf(c[0]) < 0) reason = "요일 형식 틀림";
      else if (PARTS.indexOf(c[1]) < 0) reason = "부위가 보기에 없음";
      else if (GOALS.indexOf(c[2]) < 0) reason = "목표가 보기에 없음";
      if (reason) {
        skipped.push({ kind: "제외", text: no + "줄 제외: " + line + " (" + reason + ")" });
        status.push("제외");
        return;
      }
      var key = c[0] + "|" + c[3].toLowerCase();
      if (seen[key]) {
        skipped.push({ kind: "중복", text: no + "줄 중복: " + line + " (요일과 기구가 같음, " + seen[key] + "줄을 남김)" });
        status.push("중복");
        return;
      }
      seen[key] = no;
      status.push("표시");
      kept.push({ cells: c, order: kept.length });
    });
    kept.sort(function (a, b) {
      return DAYS.indexOf(a.cells[0]) - DAYS.indexOf(b.cells[0]) ||
             PARTS.indexOf(a.cells[1]) - PARTS.indexOf(b.cells[1]) ||
             a.order - b.order; // 값이 같으면 파일 순서
    });
    var excluded = skipped.filter(function (s) { return s.kind === "제외"; }).length;
    return {
      total: lines.length,
      kept: kept.map(function (k) { return k.cells; }),
      skipped: skipped.map(function (s) { return s.text; }),
      status: status,
      excluded: excluded,
      dup: skipped.length - excluded
    };
  }

  var api = { judge: judge, DAYS: DAYS, PARTS: PARTS, GOALS: GOALS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.RoutineRules = api;
})(typeof window !== "undefined" ? window : this);
