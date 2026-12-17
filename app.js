/* 시술사이클 · 피부과 시술 리터치 주기 계산기 */
(function () {
  "use strict";

  var DAY = 86400000;

  // first / maintain: 다음 시술까지 권장 간격(일). cautions: [최소, 권장] 일 단위(시간은 소수).
  var PROCS = {
    botox: {
      name: "보톡스", emoji: "💉",
      hint: "얼굴 주름·사각턱 등에 맞는 보툴리눔 톡신 시술 기준입니다.",
      first: [84, 112], maintain: [84, 112], hold: "3~6개월", downtime: "거의 없음",
      cautions: { alcohol: [3, 7], sauna: [3, 7], exercise: [1, 1], makeup: [0.17, 0.17] },
      tip: "시술 후 4시간은 눕지 말고, 24시간은 시술 부위를 문지르거나 마사지하지 마세요. 약효가 주변으로 퍼질 수 있습니다."
    },
    filler: {
      name: "필러", emoji: "💧",
      hint: "히알루론산 필러 기준입니다. 부위(입술·볼·이마)에 따라 유지 기간이 조금씩 다릅니다.",
      first: [180, 270], maintain: [180, 270], hold: "6~12개월", downtime: "3~7일(멍·붓기)",
      cautions: { alcohol: [1, 3], sauna: [3, 7], exercise: [1, 3], makeup: [0.5, 1] },
      tip: "붓기가 가장 심한 때는 시술 후 2~3일입니다. 냉찜질은 10분씩, 하루 여러 번 나눠서 하세요."
    },
    toning: {
      name: "레이저 토닝", emoji: "✨",
      hint: "IPL·피코 토닝처럼 색소와 톤을 나눠서 개선하는 시술 기준입니다.",
      first: [14, 28], maintain: [28, 56], hold: "회차 누적(5~10회)", downtime: "1~3일",
      cautions: { alcohol: [1, 3], sauna: [1, 3], exercise: [0.17, 1], makeup: [0.5, 1] },
      tip: "가장 중요한 건 자외선 차단입니다. 시술 후 4주는 SPF 50 이상을 2~3시간마다 덧바르세요."
    },
    fractional: {
      name: "프락셔널 레이저", emoji: "🔴",
      hint: "프락셔널·점(Fraxel) 계열처럼 피부에 미세한 자극을 주는 시술 기준입니다.",
      first: [28, 42], maintain: [42, 84], hold: "6개월~1년", downtime: "5~7일",
      cautions: { alcohol: [3, 7], sauna: [7, 14], exercise: [3, 5], makeup: [2, 4] },
      tip: "각질이 일어나도 절대 뜯지 마세요. 보습제를 하루 3~4번 얇게 덧바르는 것이 회복을 앞당깁니다."
    },
    lifting: {
      name: "리프팅", emoji: "🪄",
      hint: "울쎄라·슈링크·써마지 등 초음파·고주파 리프팅 기준입니다.",
      first: [180, 365], maintain: [365, 545], hold: "6~12개월", downtime: "2~7일",
      cautions: { alcohol: [1, 3], sauna: [3, 7], exercise: [2, 5], makeup: [0.17, 1] },
      tip: "효과는 보통 4~8주에 걸쳐 서서히 나타납니다. 시술 직후의 당김이나 뻐근함은 일시적입니다."
    },
    booster: {
      name: "스킨부스터", emoji: "💦",
      hint: "물광·리쥬란·연어주사처럼 피부에 수분·재생 성분을 넣는 시술 기준입니다.",
      first: [14, 28], maintain: [84, 180], hold: "3~6개월", downtime: "1~3일",
      cautions: { alcohol: [1, 2], sauna: [1, 3], exercise: [0.5, 1], makeup: [0.25, 1] },
      tip: "주사 자국이 남을 수 있어 2~3일은 세안을 부드럽게, 스킨케어는 저자극 제품으로 바꾸세요."
    },
    spot: {
      name: "점·잡티 제거", emoji: "⚪",
      hint: "레이저·전기소작으로 점이나 잡티를 제거한 경우의 기준입니다.",
      first: [14, 28], maintain: [14, 28], hold: "반영구", downtime: "5~14일",
      cautions: { alcohol: [3, 7], sauna: [7, 14], exercise: [1, 3], makeup: [2, 3] },
      tip: "딱지가 떨어지기 전까지는 물이 닿지 않게 하고, 자외선을 피해야 재발과 흉터를 줄일 수 있습니다."
    },
    hair: {
      name: "제모", emoji: "🪒",
      hint: "레이저 제모 기준입니다. 부위와 털 주기에 따라 4~6주 간격으로 반복합니다.",
      first: [28, 42], maintain: [42, 56], hold: "회차 누적(5~8회)", downtime: "1~2일",
      cautions: { alcohol: [1, 2], sauna: [1, 2], exercise: [0.17, 1], makeup: [0.25, 1] },
      tip: "시술 전후 2주는 왁싱·뽑기를 피하세요. 모근이 있어야 레이저가 반응합니다."
    }
  };

  var state = { proc: "botox", round: "first", date: "" };

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function today() {
    var d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }
  function parseDate(v) {
    var p = String(v).split("-").map(Number);
    return new Date(p[0], p[1] - 1, p[2]);
  }
  function addDays(d, n) {
    var x = new Date(d.getTime());
    x.setDate(x.getDate() + Math.round(n));
    return x;
  }
  function diffDays(a, b) {
    return Math.round((b.getTime() - a.getTime()) / DAY);
  }
  function fmt(d) {
    var w = "일월화수목금토"[d.getDay()];
    return d.getFullYear() + ". " + (d.getMonth() + 1) + ". " + d.getDate() + ". (" + w + ")";
  }
  function fmtShort(d) { return (d.getMonth() + 1) + "월 " + d.getDate() + "일"; }
  function nf(n) { return Math.round(n).toLocaleString("ko-KR"); }

  function cautionText(range, procDate) {
    var min = addDays(procDate, range[0]);
    var rec = addDays(procDate, range[1]);
    var hours = range[1] < 1;
    if (hours) {
      var h = Math.round(range[1] * 24);
      var base = new Date(procDate.getTime());
      base.setHours(9, 0, 0, 0);
      base.setHours(base.getHours() + h);
      return { main: "약 " + h + "시간 후", sub: fmtShort(base) + "부터" };
    }
    if (range[0] === range[1]) {
      return { main: fmtShort(rec) + "부터", sub: "약 " + range[0] + "일 후" };
    }
    return { main: fmtShort(rec) + "부터", sub: "빠르면 " + fmtShort(min) };
  }

  function render() {
    var p = PROCS[state.proc];
    var procDate = state.date ? parseDate(state.date) : today();
    var interval = state.round === "first" ? p.first : p.maintain;
    var now = today();

    var minDate = addDays(procDate, interval[0]);
    var maxDate = addDays(procDate, interval[1]);
    var target = addDays(procDate, (interval[0] + interval[1]) / 2);
    var dday = diffDays(now, target);
    var elapsed = Math.max(0, diffDays(procDate, now));

    var pill = $("#resPill");
    if (dday > 0) {
      pill.className = "pill pill--brand";
      pill.textContent = "D-" + dday;
    } else if (dday === 0) {
      pill.className = "pill pill--ok";
      pill.textContent = "오늘이 적기";
    } else {
      pill.className = "pill pill--warn";
      pill.textContent = Math.abs(dday) + "일 지남";
    }

    var big, sub;
    if (dday > 0) {
      big = dday + "<small>일 남음</small>";
      sub = fmt(target) + "까지가 가장 무난한 다음 시술 시기입니다.";
    } else if (dday === 0) {
      big = "오늘<small>이 적기</small>";
      sub = "지금이 권장 시기 한가운데입니다. 다음 예약을 잡기 좋은 때예요.";
    } else {
      big = Math.abs(dday) + "<small>일 지남</small>";
      sub = "권장 시기(" + fmt(target) + ")가 지났습니다. 늦어질수록 효과가 줄어듭니다.";
    }

    var c = p.cautions;
    var rows = [
      ["🍷", "음주", cautionText(c.alcohol, procDate)],
      ["♨️", "사우나·찜질", cautionText(c.sauna, procDate)],
      ["🏃", "운동", cautionText(c.exercise, procDate)],
      ["💄", "화장·세안", cautionText(c.makeup, procDate)]
    ];

    $("#resTitle").textContent = p.name + " · 다음 권장 시술일";
    $("#resBody").innerHTML =
      '<div class="result__big">' + big + "</div>" +
      '<p class="result__sub">' + sub + "</p>" +
      '<ul class="kv">' +
        '<li><span class="k">시술일</span><span class="v">' + fmt(procDate) + "</span></li>" +
        '<li><span class="k">가장 빠른 날</span><span class="v">' + fmt(minDate) + " <em>" + interval[0] + "일</em></span></li>" +
        '<li><span class="k">가장 늦은 날</span><span class="v">' + fmt(maxDate) + " <em>" + interval[1] + "일</em></span></li>" +
        '<li><span class="k">효과 유지</span><span class="v">' + p.hold + "</span></li>" +
        '<li><span class="k">회복 기간</span><span class="v">' + p.downtime + "</span></li>" +
      "</ul>" +
      '<div class="divider" style="margin:18px 0 4px"></div>' +
      '<ul class="rows">' +
        rows.map(function (r) {
          return '<li><span class="rows__label"><i>' + r[0] + "</i>" + r[1] + "</span>" +
            '<span class="rows__value">' + r[2].main + "<em>" + r[2].sub + "</em></span></li>";
        }).join("") +
      "</ul>" +
      '<div class="box">' + p.tip + "</div>";

    $("#resFoot").innerHTML =
      "시술일 " + fmt(procDate) + " · " + elapsed + "일 경과 · " + nf(Math.min(100, (elapsed / ((interval[0] + interval[1]) / 2)) * 100)) + "% 진행<br>" +
      "개인차·장비·주입량에 따라 달라지는 참고값입니다. 실제 일정은 병원 안내를 따르세요.";
  }

  function setProc(key) {
    state.proc = key;
    $$("#procChips .chip").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-proc") === key));
    });
    $("#procHint").textContent = PROCS[key].hint;
    render();
  }

  function setRound(key) {
    state.round = key;
    $$("#roundSeg button").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-round") === key));
    });
    render();
  }

  function init() {
    var d = today();
    state.date = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    $("#procDate").value = state.date;
    $("#procDate").max = state.date;

    $$("#procChips .chip").forEach(function (b) {
      b.addEventListener("click", function () { setProc(b.getAttribute("data-proc")); });
    });
    $$("#roundSeg button").forEach(function (b) {
      b.addEventListener("click", function () { setRound(b.getAttribute("data-round")); });
    });
    $("#procDate").addEventListener("change", function (e) {
      if (!e.target.value) return;
      state.date = e.target.value;
      render();
    });
    $("#calcForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var v = $("#procDate").value;
      if (v) state.date = v;
      render();
      $("#result").scrollIntoView({ behavior: "smooth", block: "start" });
    });

    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
