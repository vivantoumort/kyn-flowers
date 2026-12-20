(function () {
  var K = window.KYN, C = K.calc;
  var form = document.getElementById("calc-form");
  if (!form) return;

  var KEY = "kyn.calc.v1";
  var f = {
    event: form.elements["event"], tables: form.elements["tables"],
    zone: form.elements["zone"], cls: form.elements["cls"]
  };
  var out = document.getElementById("result");
  var summary = document.getElementById("form-summary");

  function fill(sel, items) {
    items.forEach(function (it) {
      var o = document.createElement("option");
      o.value = it.id; o.textContent = it.name;
      sel.appendChild(o);
    });
  }
  fill(f.event, C.events); fill(f.zone, C.zones); fill(f.cls, C.classes);

  function byId(arr, id) { for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i]; return null; }

  /* ---------- проверка ввода (таблица 8.3 ТЗ) ---------- */
  var MESSAGES = {
    tables: "Укажите количество столов числом от " + C.tablesMin + " до " + C.tablesMax,
    event: "Выберите тип мероприятия",
    zone: "Выберите зону декора",
    cls: "Выберите класс цветов"
  };

  function setError(name, text) {
    var el = document.getElementById("err-" + name);
    var input = f[name];
    if (text) {
      el.textContent = "Ошибка: " + text;
      el.hidden = false;
      input.setAttribute("aria-invalid", "true");
      input.closest(".field").classList.add("has-error");
    } else {
      el.textContent = ""; el.hidden = true;
      input.removeAttribute("aria-invalid");
      input.closest(".field").classList.remove("has-error");
    }
  }

  function validate() {
    var bad = [], v = {};
    var raw = f.tables.value.trim();
    if (!/^\d+$/.test(raw) || +raw < C.tablesMin || +raw > C.tablesMax) bad.push("tables");
    else v.tables = +raw;
    ["event", "zone", "cls"].forEach(function (n) { if (!f[n].value) bad.push(n); });
    // порядок как в форме
    var order = ["event", "tables", "zone", "cls"];
    bad.sort(function (a, b) { return order.indexOf(a) - order.indexOf(b); });
    order.forEach(function (n) { setError(n, bad.indexOf(n) >= 0 ? MESSAGES[n] : ""); });
    return { bad: bad, values: v };
  }

  /* ---------- вывод результата ---------- */
  function k2s(k) { return String(k).replace(".", ","); }

  function show() {
    var ev = byId(C.events, f.event.value), zone = byId(C.zones, f.zone.value), cls = byId(C.classes, f.cls.value);
    var r = K.calculate(+f.tables.value.trim(), zone, cls);
    var msg = "Здравствуйте! Хочу обсудить оформление мероприятия: " + ev.name.toLowerCase() + ", " +
      r.tables + " " + plural(r.tables) + ", зона: " + zone.name.toLowerCase() + ", класс цветов: " + cls.name.toLowerCase() +
      ". По калькулятору на сайте получилось около " + K.money(r.total) + " (от " + K.money(r.low) + " до " + K.money(r.high) + ").";
    var links = K.orderLinks(msg, "Оформление мероприятия: " + ev.name);

    out.innerHTML =
      '<p class="res-label">Ориентировочная стоимость</p>' +
      '<p class="res-total">' + K.money(r.total) + "</p>" +
      '<p class="res-range">Возможный диапазон: от <b>' + K.money(r.low) + "</b> до <b>" + K.money(r.high) + "</b></p>" +
      '<table class="res-table"><caption>Из чего сложилась сумма</caption><tbody>' +
        "<tr><th scope=\"row\">Столы: " + r.tables + " × " + K.money(C.tableRate) + "</th><td>" + K.money(r.tablesCost) + "</td></tr>" +
        "<tr><th scope=\"row\">Зона: " + zone.name.toLowerCase() + "</th><td>" + K.money(r.zoneCost) + "</td></tr>" +
        "<tr><th scope=\"row\">Базовая стоимость</th><td>" + K.money(r.base) + "</td></tr>" +
        "<tr><th scope=\"row\">Класс «" + cls.name + "», коэффициент " + k2s(cls.k) + "</th><td>" + K.money(r.adjusted) + "</td></tr>" +
        "<tr class=\"sum\"><th scope=\"row\">Итого, округлено до " + C.roundStep + " ₽</th><td>" + K.money(r.total) + "</td></tr>" +
      "</tbody></table>" +
      '<p class="res-send">Отправить этот расчёт салону: ' + K.orderLinksHtml(links) + "</p>" +
      (K.account ? '<div class="res-save"><button type="button" class="btn btn-ghost btn-small" id="save-request">Сохранить заявку в кабинет</button>' +
        '<p class="added-note" id="save-note" role="status" hidden></p></div>' : "");
    out.classList.add("has-result");

    var sb = document.getElementById("save-request");
    if (sb) sb.addEventListener("click", function () {
      var note = document.getElementById("save-note");
      if (!K.account.isLoggedIn()) {
        note.innerHTML = 'Чтобы заявка попала в историю, <a href="account.html">войдите в кабинет</a> и сохраните расчёт ещё раз.';
        note.hidden = false;
        return;
      }
      var res = K.account.placeOrder({
        kind: "calc",
        items: [{
          id: "", qty: 1, price: r.total,
          name: "Оформление мероприятия: " + ev.name.toLowerCase() + ", " + r.tables + " " + plural(r.tables) +
            ", " + zone.name.toLowerCase() + ", класс «" + cls.name.toLowerCase() + "»"
        }],
        receive: "request",
        address: "Заявка по расчёту калькулятора, от " + K.money(r.low) + " до " + K.money(r.high)
      });
      if (res.ok) {
        note.innerHTML = "Заявка " + res.order.number + ' сохранена в <a href="account.html#orders">«Моих заказах»</a>.';
        note.hidden = false;
        sb.disabled = true;
      }
    });
  }

  function plural(n) {
    var a = n % 10, b = n % 100;
    if (a === 1 && b !== 11) return "стол";
    if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return "стола";
    return "столов";
  }

  function clearResult() {
    out.classList.remove("has-result");
    out.innerHTML = '<p class="res-empty">Здесь появится результат. Заполните форму и нажмите «Рассчитать».</p>';
  }

  /* ---------- хранилище (ФТ-10) ---------- */
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        event: f.event.value, tables: f.tables.value, zone: f.zone.value, cls: f.cls.value
      }));
    } catch (e) { /* приватный режим или запрет: просто не сохраняем */ }
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || "null");
      if (!s || typeof s !== "object") return;
      if (byId(C.events, s.event)) f.event.value = s.event;
      if (byId(C.zones, s.zone)) f.zone.value = s.zone;
      if (byId(C.classes, s.cls)) f.cls.value = s.cls;
      if (typeof s.tables === "string") f.tables.value = s.tables.slice(0, 6);
    } catch (e) { /* битые данные игнорируем */ }
  }

  /* ---------- события ---------- */
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var res = validate();
    if (res.bad.length) {
      clearResult();
      summary.hidden = false;
      summary.textContent = "Расчёт не выполнен. Исправьте " + (res.bad.length === 1 ? "поле" : "поля") + ", отмеченные ниже.";
      f[res.bad[0]].focus();
      return;
    }
    summary.hidden = true; summary.textContent = "";
    save();
    show();
    if (window.matchMedia("(max-width: 899px)").matches) out.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  form.addEventListener("reset", function () {
    // браузер сам очистит поля; всё остальное делаем следом
    setTimeout(function () {
      ["event", "tables", "zone", "cls"].forEach(function (n) { setError(n, ""); });
      summary.hidden = true; summary.textContent = "";
      try { localStorage.removeItem(KEY); } catch (err) { }
      clearResult();
      f.event.focus();
    }, 0);
  });

  form.addEventListener("input", save);
  form.addEventListener("change", save);

  load();
  clearResult();
})();

