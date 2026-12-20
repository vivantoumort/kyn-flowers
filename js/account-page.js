/* Страница личного кабинета: вход, регистрация, профиль, заказы, избранное, адреса. */
(function () {
  "use strict";
  var K = window.KYN, A = K.account;
  var root = document.getElementById("account");
  if (!root) return;

  var TABS = [
    { id: "profile", name: "Профиль" },
    { id: "orders", name: "Мои заказы" },
    { id: "favorites", name: "Избранное" },
    { id: "addresses", name: "Адреса доставки" }
  ];
  var flash = "";      // сообщение после действия
  var authMode = "login";

  function esc(s) { return K.esc(s); }

  function dateText(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" }) + ", " +
      d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
  }
  function birthText(s) {
    if (!s) return "не указана";
    var p = s.split("-");
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return d.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
  }

  function field(id, label, attrs, hint) {
    return '<div class="field"><label for="' + id + '">' + label + "</label>" +
      '<input id="' + id + '" ' + attrs + ' aria-describedby="err-' + id + '">' +
      (hint ? '<p class="hint">' + hint + "</p>" : "") +
      '<p class="err" id="err-' + id + '" hidden></p></div>';
  }

  function showErrors(form, errors, prefix) {
    var first = null;
    Array.prototype.forEach.call(form.querySelectorAll(".err"), function (e) { e.hidden = true; e.textContent = ""; });
    Array.prototype.forEach.call(form.querySelectorAll("[aria-invalid]"), function (e) { e.removeAttribute("aria-invalid"); });
    Array.prototype.forEach.call(form.querySelectorAll(".has-error"), function (e) { e.classList.remove("has-error"); });
    var summary = form.querySelector(".form-summary");
    Object.keys(errors).forEach(function (k) {
      if (k === "form") return;
      var input = form.querySelector("#" + prefix + k);
      var el = form.querySelector("#err-" + prefix + k);
      if (el) { el.textContent = "Ошибка: " + errors[k]; el.hidden = false; }
      if (input) {
        input.setAttribute("aria-invalid", "true");
        var f = input.closest(".field"); if (f) f.classList.add("has-error");
        if (!first) first = input;
      }
    });
    if (summary) {
      var msg = errors.form || (Object.keys(errors).length ? "Проверьте поля, отмеченные ниже." : "");
      summary.textContent = msg; summary.hidden = !msg;
    }
    if (first) first.focus();
  }

  function flashHtml() {
    if (!flash) return "";
    var h = '<p class="notice" role="status">' + flash + "</p>";
    flash = "";
    return h;
  }

  /* ================= вход и регистрация ================= */
  function renderAuth() {
    document.title = "Личный кабинет — Kyn Flowers";
    var login = authMode === "login";
    root.innerHTML =
      '<div class="back-row"><a class="back" href="index.html">На главную</a></div>' +
      '<header class="page-head"><h1>Личный кабинет</h1>' +
      '<p class="page-sub">Здесь хранятся ваши заказы, избранные букеты и адреса доставки. Кабинет работает в этом браузере: данные не уходят на сервер.</p></header>' +
      flashHtml() +
      '<div class="acc-auth">' +
        '<div class="acc-auth-form">' +
          '<div class="auth-switch" role="tablist" aria-label="Вход или регистрация">' +
            '<button type="button" role="tab" id="sw-login" aria-selected="' + login + '" data-mode="login">Вход</button>' +
            '<button type="button" role="tab" id="sw-reg" aria-selected="' + (!login) + '" data-mode="register">Регистрация</button>' +
          "</div>" +
          (login ? loginForm() : regForm()) +
        "</div>" +
        '<aside class="acc-demo">' +
          "<h2>Посмотреть на примере</h2>" +
          "<p>Демо-вход откроет кабинет Айгерим Соколовой из Якутска: с двумя выполненными заказами, избранными букетами и двумя адресами доставки.</p>" +
          '<p><button type="button" class="btn" id="demo-btn">Войти как демо-пользователь</button></p>' +
          '<p class="hint">Данные для ручного входа: <span class="mono">' + esc(A.demoLogin.email) + "</span>, пароль <span class=\"mono\">" + esc(A.demoLogin.password) + "</span></p>" +
        "</aside>" +
      "</div>";

    root.querySelector(".auth-switch").addEventListener("click", function (e) {
      var b = e.target.closest("[data-mode]");
      if (!b) return;
      authMode = b.getAttribute("data-mode");
      renderAuth();
      var f = root.querySelector(".auth-switch [aria-selected=true]");
      if (f) f.focus();
    });

    document.getElementById("demo-btn").addEventListener("click", function () {
      A.loginDemo().then(function () { flash = "Вы вошли как демо-пользователь."; location.hash = "profile"; render(); });
    });

    var lf = document.getElementById("login-form");
    if (lf) lf.addEventListener("submit", function (e) {
      e.preventDefault();
      A.login(lf.elements.login.value, lf.elements.password.value).then(function (r) {
        if (!r.ok) { showErrors(lf, r.errors, "l-"); return; }
        flash = "С возвращением, " + esc(r.user.name) + ".";
        render();
      });
    });

    var rf = document.getElementById("reg-form");
    if (rf) rf.addEventListener("submit", function (e) {
      e.preventDefault();
      A.register({
        name: rf.elements.name.value, phone: rf.elements.phone.value, email: rf.elements.email.value,
        password: rf.elements.password.value, password2: rf.elements.password2.value
      }).then(function (r) {
        if (!r.ok) { showErrors(rf, r.errors, "r-"); return; }
        flash = "Кабинет создан. Здравствуйте, " + esc(r.user.name) + ".";
        location.hash = "profile";
        render();
      });
    });
  }

  function loginForm() {
    return '<form id="login-form" class="acc-form" novalidate>' +
      '<p class="form-summary" role="alert" hidden></p>' +
      field("l-login", "Телефон или почта", 'name="login" type="text" autocomplete="username"') +
      field("l-password", "Пароль", 'name="password" type="password" autocomplete="current-password"') +
      '<p class="form-btns"><button type="submit" class="btn">Войти</button></p>' +
      "</form>";
  }

  function regForm() {
    return '<form id="reg-form" class="acc-form" novalidate>' +
      '<p class="form-summary" role="alert" hidden></p>' +
      field("r-name", "Имя", 'name="name" type="text" autocomplete="name"') +
      field("r-phone", "Телефон", 'name="phone" type="tel" autocomplete="tel" placeholder="+7"', "Достаточно указать телефон или почту: по ним вы будете входить.") +
      field("r-email", "Почта", 'name="email" type="email" autocomplete="email"') +
      field("r-password", "Пароль", 'name="password" type="password" autocomplete="new-password"', "Не меньше 6 символов.") +
      field("r-password2", "Пароль ещё раз", 'name="password2" type="password" autocomplete="new-password"') +
      '<p class="form-btns"><button type="submit" class="btn">Зарегистрироваться</button></p>' +
      "</form>";
  }

  /* ================= кабинет ================= */
  function currentTab() {
    var h = location.hash.replace("#", "");
    for (var i = 0; i < TABS.length; i++) if (TABS[i].id === h) return h;
    return "profile";
  }

  function renderCabinet(user) {
    var tab = currentTab();
    document.title = "Личный кабинет — Kyn Flowers";
    root.innerHTML =
      '<div class="back-row"><a class="back" href="index.html">На главную</a></div>' +
      '<header class="page-head acc-head"><div><h1>Здравствуйте, ' + esc(user.name.split(/\s+/)[0]) + "</h1>" +
      '<p class="page-sub">' + (user.demo ? "Демо-кабинет. " : "") + "Заказы, избранное и адреса хранятся в этом браузере.</p></div>" +
      '<button type="button" class="btn btn-ghost" id="logout-btn">Выйти</button></header>' +
      flashHtml() +
      '<div class="acc-layout">' +
        '<nav class="acc-tabs" aria-label="Разделы кабинета">' +
          TABS.map(function (t) {
            var extra = "";
            if (t.id === "orders" && user.orders.length) extra = user.orders.length;
            if (t.id === "favorites" && user.favorites.length) extra = user.favorites.length;
            return '<a href="#' + t.id + '"' + (t.id === tab ? ' aria-current="page"' : "") + ">" + t.name +
              (extra ? ' <span class="tab-count">' + extra + "</span>" : "") + "</a>";
          }).join("") +
        "</nav>" +
        '<section class="acc-panel" id="acc-panel" aria-live="polite"></section>' +
      "</div>";

    document.getElementById("logout-btn").addEventListener("click", function () {
      A.logout();
      authMode = "login";
      flash = "Вы вышли из кабинета.";
      history.replaceState(null, "", location.pathname);
      render();
    });

    var panel = document.getElementById("acc-panel");
    if (tab === "profile") renderProfile(panel, user);
    else if (tab === "orders") renderOrders(panel, user);
    else if (tab === "favorites") renderFavorites(panel, user);
    else renderAddresses(panel, user);
  }

  /* ---------- профиль ---------- */
  function renderProfile(panel, user) {
    panel.innerHTML =
      '<h2 class="panel-h">Профиль</h2>' +
      '<dl class="profile-view">' +
        "<dt>Имя</dt><dd>" + esc(user.name) + "</dd>" +
        "<dt>Телефон</dt><dd>" + (user.phone ? esc(user.phone) : "не указан") + "</dd>" +
        "<dt>Почта</dt><dd>" + (user.email ? esc(user.email) : "не указана") + "</dd>" +
        "<dt>Дата рождения</dt><dd>" + esc(birthText(user.birth)) + "</dd>" +
      "</dl>" +
      '<form id="profile-form" class="acc-form" novalidate>' +
        "<h3>Изменить данные</h3>" +
        '<p class="form-summary" role="alert" hidden></p>' +
        '<p class="notice" id="profile-ok" role="status" hidden></p>' +
        field("p-name", "Имя", 'name="name" type="text" autocomplete="name"') +
        '<div class="form-row">' +
          field("p-phone", "Телефон", 'name="phone" type="tel" autocomplete="tel"') +
          field("p-email", "Почта", 'name="email" type="email" autocomplete="email"') +
        "</div>" +
        field("p-birth", "Дата рождения", 'name="birth" type="date" autocomplete="bday"') +
        '<p class="form-btns"><button type="submit" class="btn">Сохранить</button></p>' +
      "</form>" +
      '<form id="pass-form" class="acc-form" novalidate>' +
        "<h3>Смена пароля</h3>" +
        '<p class="form-summary" role="alert" hidden></p>' +
        '<p class="notice" id="pass-ok" role="status" hidden></p>' +
        field("w-old", "Текущий пароль", 'name="old" type="password" autocomplete="current-password"') +
        '<div class="form-row">' +
          field("w-new", "Новый пароль", 'name="new" type="password" autocomplete="new-password"') +
          field("w-new2", "Новый пароль ещё раз", 'name="new2" type="password" autocomplete="new-password"') +
        "</div>" +
        '<p class="form-btns"><button type="submit" class="btn">Сменить пароль</button></p>' +
      "</form>";

    var pf = document.getElementById("profile-form");
    pf.elements.name.value = user.name;
    pf.elements.phone.value = user.phone;
    pf.elements.email.value = user.email;
    pf.elements.birth.value = user.birth;

    pf.addEventListener("submit", function (e) {
      e.preventDefault();
      var r = A.updateProfile({
        name: pf.elements.name.value, phone: pf.elements.phone.value,
        email: pf.elements.email.value, birth: pf.elements.birth.value
      });
      var ok = document.getElementById("profile-ok");
      if (!r.ok) { ok.hidden = true; showErrors(pf, r.errors, "p-"); return; }
      flash = "";
      render();
      var ok2 = document.getElementById("profile-ok");
      ok2.textContent = "Данные сохранены."; ok2.hidden = false;
    });

    var wf = document.getElementById("pass-form");
    wf.addEventListener("submit", function (e) {
      e.preventDefault();
      A.changePassword(wf.elements.old.value, wf.elements.new.value, wf.elements.new2.value).then(function (r) {
        var ok = document.getElementById("pass-ok");
        if (!r.ok) { ok.hidden = true; showErrors(wf, r.errors, "w-"); return; }
        showErrors(wf, {}, "w-");
        wf.reset();
        ok.textContent = "Пароль изменён."; ok.hidden = false;
      });
    });
  }

  /* ---------- заказы ---------- */
  function renderOrders(panel, user) {
    var orders = user.orders;
    var html = '<h2 class="panel-h">Мои заказы</h2>';
    if (!orders.length) {
      panel.innerHTML = html + '<div class="empty"><p>Заказов пока нет. Выберите букет в каталоге и оформите заказ в корзине, он появится здесь.</p>' +
        '<p><a class="btn" href="catalog.html">Перейти в каталог</a></p></div>';
      return;
    }
    html += '<ol class="orders">' + orders.map(function (o) {
      var canRepeat = o.items.some(function (it) { return it.id && K.find(it.id); });
      return '<li class="order-card">' +
        '<div class="order-top"><p class="order-num">Заказ ' + esc(o.number) + '</p><p class="status status-' + esc(o.status) + '">' + esc(A.statusText(o.status)) + "</p></div>" +
        '<p class="order-date">' + esc(dateText(o.date)) + "</p>" +
        '<ul class="order-items">' + o.items.map(function (it) {
          var price = it.price ? K.money(it.price * it.qty) : (it.priceText || "цена по запросу");
          return "<li><span>" + esc(it.name) + (it.qty > 1 ? ' <span class="qty-x">× ' + it.qty + "</span>" : "") + "</span><span>" + price + "</span></li>";
        }).join("") + "</ul>" +
        '<dl class="order-meta">' +
          "<dt>" + (o.receive === "pickup" ? "Получение" : "Доставка") + "</dt><dd>" + esc(o.address || "—") + "</dd>" +
          (o.when ? "<dt>Когда</dt><dd>" + esc(o.when) + "</dd>" : "") +
          (o.comment ? "<dt>Комментарий</dt><dd>" + esc(o.comment) + "</dd>" : "") +
          '<dt>Сумма</dt><dd class="order-sum">' + (o.totalKnown ? K.money(o.total) : (o.total ? "от " + K.money(o.total) + ", остальное по запросу" : "по запросу")) + "</dd>" +
        "</dl>" +
        (canRepeat ? '<p class="order-actions"><button type="button" class="btn btn-ghost btn-small" data-repeat="' + esc(o.id) + '">Повторить заказ</button></p>'
                   : (o.kind === "calc" ? '<p class="order-actions"><a class="more" href="calculator.html">Открыть калькулятор</a></p>' : "")) +
      "</li>";
    }).join("") + "</ol>";
    panel.innerHTML = html;
    panel.addEventListener("click", function (e) {
      var b = e.target.closest("[data-repeat]");
      if (!b) return;
      var n = A.repeatOrder(b.getAttribute("data-repeat"));
      if (n) location.href = "cart.html";
    });
  }

  /* ---------- избранное ---------- */
  function renderFavorites(panel, user) {
    var favs = A.favorites();
    var html = '<h2 class="panel-h">Избранное</h2>';
    if (!favs.length) {
      panel.innerHTML = html + '<div class="empty"><p>Здесь будут букеты, которые вы отметили кнопкой «В избранное» в каталоге или на странице букета.</p>' +
        '<p><a class="btn" href="catalog.html">Перейти в каталог</a></p></div>';
      return;
    }
    html += '<ul class="fav-list">' + favs.map(function (id) {
      var b = K.find(id);
      return '<li class="fav-item">' +
        '<a class="fav-photo" href="product.html?id=' + b.id + '" tabindex="-1" aria-hidden="true">' + K.picture(b.image + "-card", b.alt) + "</a>" +
        '<div class="fav-info"><h3><a href="product.html?id=' + b.id + '">' + esc(b.name) + "</a></h3>" +
        '<p class="fav-price">' + (b.price ? K.money(b.price) : "цена по запросу") + "</p>" +
        '<p class="fav-short">' + esc(b.short) + "</p>" +
        '<p class="fav-actions"><button type="button" class="btn btn-small" data-cart-add="' + b.id + '">В корзину</button>' +
        '<button type="button" class="link-btn" data-fav-remove="' + b.id + '">Удалить</button></p>' +
        '<p class="added-note" data-added="' + b.id + '" hidden>Добавлено в корзину. <a href="cart.html">Перейти в корзину</a></p>' +
        "</div></li>";
    }).join("") + "</ul>";
    panel.innerHTML = html;
    panel.addEventListener("click", function (e) {
      var add = e.target.closest("[data-cart-add]");
      if (add) {
        A.addToCart(add.getAttribute("data-cart-add"), 1);
        var note = panel.querySelector('[data-added="' + add.getAttribute("data-cart-add") + '"]');
        if (note) note.hidden = false;
        return;
      }
      var rm = e.target.closest("[data-fav-remove]");
      if (rm) {
        A.toggleFavorite(rm.getAttribute("data-fav-remove"));
        render();
        var h = panel.querySelector(".panel-h"); if (h) { h.setAttribute("tabindex", "-1"); h.focus(); }
      }
    });
  }

  /* ---------- адреса ---------- */
  function renderAddresses(panel, user) {
    var list = user.addresses;
    panel.innerHTML =
      '<h2 class="panel-h">Адреса доставки</h2>' +
      (list.length ? '<ul class="addr-list">' + list.map(function (a) {
        return '<li class="addr-card' + (a.main ? " is-main" : "") + '">' +
          '<p class="addr-label">' + esc(a.label || "Адрес") + (a.main ? ' <span class="addr-main">основной</span>' : "") + "</p>" +
          '<p class="addr-line">' + esc(A.addressLine(a)) + "</p>" +
          (a.comment ? '<p class="addr-comment">' + esc(a.comment) + "</p>" : "") +
          '<p class="addr-actions">' +
            (a.main ? "" : '<button type="button" class="link-btn" data-main="' + esc(a.id) + '">Сделать основным</button>') +
            '<button type="button" class="link-btn" data-del="' + esc(a.id) + '">Удалить</button></p>' +
        "</li>";
      }).join("") + "</ul>" : '<div class="empty"><p>Адресов пока нет. Основной адрес подставится в форму заказа.</p></div>') +
      '<form id="addr-form" class="acc-form" novalidate>' +
        "<h3>Новый адрес</h3>" +
        '<p class="form-summary" role="alert" hidden></p>' +
        '<div class="form-row">' +
          field("a-label", "Название", 'name="label" type="text" placeholder="Дом, работа"') +
          field("a-city", "Город", 'name="city" type="text" value="Якутск"') +
        "</div>" +
        field("a-street", "Улица, дом", 'name="street" type="text" autocomplete="street-address"') +
        field("a-details", "Квартира, подъезд, этаж", 'name="details" type="text"') +
        field("a-comment", "Комментарий для курьера", 'name="comment" type="text"') +
        '<p class="check-row"><label><input type="checkbox" name="main"' + (list.length ? "" : " checked") + "> Сделать основным адресом</label></p>" +
        '<p class="form-btns"><button type="submit" class="btn">Добавить адрес</button></p>' +
      "</form>";

    panel.addEventListener("click", function (e) {
      var m = e.target.closest("[data-main]");
      if (m) { A.setMainAddress(m.getAttribute("data-main")); render(); return; }
      var d = e.target.closest("[data-del]");
      if (d) { A.removeAddress(d.getAttribute("data-del")); render(); }
    });

    var af = document.getElementById("addr-form");
    af.addEventListener("submit", function (e) {
      e.preventDefault();
      var r = A.addAddress({
        label: af.elements.label.value, city: af.elements.city.value, street: af.elements.street.value,
        details: af.elements.details.value, comment: af.elements.comment.value, main: af.elements.main.checked
      });
      if (!r.ok) { showErrors(af, r.errors, "a-"); return; }
      render();
    });
  }

  function render() {
    var user = A.current();
    if (user) renderCabinet(user); else renderAuth();
  }

  window.addEventListener("hashchange", function () { if (A.current()) render(); });
  render();
})();
