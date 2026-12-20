/*
  Личный кабинет Kyn Flowers: хранилище на localStorage.
  Здесь лежат пользователи, текущий вход, корзина, избранное и заказы.
  Сервера нет, поэтому всё хранится в браузере посетителя.
*/
(function () {
  "use strict";
  var K = window.KYN;
  var KEYS = {
    users: "kyn.users.v1",
    session: "kyn.session.v1",
    cart: "kyn.cart.v1",
    guestFav: "kyn.favorites.guest.v1",
    counter: "kyn.orderCounter.v1"
  };
  var DEMO = { email: "aigerim.sokolova@example.com", password: "kyn2026" };

  /* ---------- хранилище ---------- */
  function read(key, fallback) {
    try {
      var s = localStorage.getItem(key);
      if (s === null) return fallback;
      var v = JSON.parse(s);
      return v === null || v === undefined ? fallback : v;
    } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (e) { return false; }
  }
  function remove(key) { try { localStorage.removeItem(key); } catch (e) { } }

  K.esc = function (s) {
    return String(s === null || s === undefined ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };

  function uid(prefix) {
    return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  /* Пароль в открытом виде не хранится: соль и SHA-256. */
  function randomSalt() {
    var a = new Uint8Array(12);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(a);
    else for (var i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 256);
    return Array.prototype.map.call(a, function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
  }
  function sha256(text) {
    if (window.crypto && crypto.subtle && window.TextEncoder) {
      return crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)).then(function (buf) {
        return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
      });
    }
    // запасной вариант для страниц, открытых не по http(s)
    var h = 5381;
    for (var i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
    return Promise.resolve("x" + h.toString(16));
  }
  function hashPassword(password, salt) { return sha256(salt + ":" + password); }

  /* ---------- нормализация и проверки ---------- */
  function digits(s) { return String(s || "").replace(/\D/g, ""); }
  K.normalizePhone = function (s) {
    var d = digits(s);
    if (d.length === 11 && (d[0] === "8" || d[0] === "7")) d = "7" + d.slice(1);
    else if (d.length === 10 && d[0] === "9") d = "7" + d;
    return d;
  };
  K.formatPhone = function (s) {
    var d = K.normalizePhone(s);
    if (d.length !== 11) return String(s || "");
    return "+7 (" + d.slice(1, 4) + ") " + d.slice(4, 7) + "-" + d.slice(7, 9) + "-" + d.slice(9);
  };
  K.validPhone = function (s) { var d = K.normalizePhone(s); return d.length === 11 && d[0] === "7"; };
  K.validEmail = function (s) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(s || "").trim()); };
  function normEmail(s) { return String(s || "").trim().toLowerCase(); }

  /* ---------- пользователи ---------- */
  function users() { var u = read(KEYS.users, []); return Array.isArray(u) ? u : []; }
  function saveUsers(list) { return write(KEYS.users, list); }
  function findUser(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function findByLogin(list, login) {
    var l = String(login || "").trim();
    if (!l) return null;
    var isEmail = l.indexOf("@") >= 0;
    var ph = K.normalizePhone(l);
    for (var i = 0; i < list.length; i++) {
      var u = list[i];
      if (isEmail) { if (u.email && normEmail(u.email) === normEmail(l)) return u; }
      else if (ph.length === 11 && u.phone && K.normalizePhone(u.phone) === ph) return u;
    }
    return null;
  }

  function publicUser(u) {
    if (!u) return null;
    return {
      id: u.id, name: u.name, phone: u.phone || "", email: u.email || "", birth: u.birth || "",
      favorites: (u.favorites || []).slice(), addresses: JSON.parse(JSON.stringify(u.addresses || [])),
      orders: JSON.parse(JSON.stringify(u.orders || [])), demo: !!u.demo
    };
  }

  var A = {};
  K.account = A;

  A.current = function () {
    var id = read(KEYS.session, null);
    if (typeof id !== "string") return null;
    return publicUser(findUser(users(), id));
  };
  A.isLoggedIn = function () { return !!A.current(); };

  function notify() {
    try { document.dispatchEvent(new CustomEvent("kyn:change")); } catch (e) { }
    updateHeader();
  }

  A.register = function (data) {
    var errors = {};
    var name = String(data.name || "").trim();
    var phone = String(data.phone || "").trim();
    var email = String(data.email || "").trim();
    var pass = String(data.password || "");
    if (name.length < 2) errors.name = "Введите имя, не меньше двух букв";
    if (!phone && !email) { errors.phone = "Укажите телефон или почту"; errors.email = "Укажите телефон или почту"; }
    if (phone && !K.validPhone(phone)) errors.phone = "Телефон должен быть в виде +7 900 000-00-00";
    if (email && !K.validEmail(email)) errors.email = "Проверьте адрес почты, например name@example.com";
    if (pass.length < 6) errors.password = "Пароль должен быть не короче 6 символов";
    else if (data.password2 !== undefined && pass !== data.password2) errors.password2 = "Пароли не совпадают";
    var list = users();
    if (!errors.email && email && findByLogin(list, email)) errors.email = "На эту почту уже зарегистрирован кабинет";
    if (!errors.phone && phone && findByLogin(list, phone)) errors.phone = "На этот телефон уже зарегистрирован кабинет";
    if (Object.keys(errors).length) return Promise.resolve({ ok: false, errors: errors });

    var salt = randomSalt();
    return hashPassword(pass, salt).then(function (h) {
      list = users();
      var u = {
        id: uid("u"), name: name, phone: phone ? K.formatPhone(phone) : "", email: email,
        salt: salt, hash: h, birth: "", favorites: [], addresses: [], orders: [], created: new Date().toISOString()
      };
      // избранное, отмеченное до входа, переходит в новый кабинет
      var g = guestFav();
      if (g.length) { u.favorites = g; remove(KEYS.guestFav); }
      list.push(u);
      if (!saveUsers(list)) return { ok: false, errors: { form: "Браузер не разрешает сохранять данные. Проверьте настройки хранилища." } };
      write(KEYS.session, u.id);
      notify();
      return { ok: true, user: publicUser(u) };
    });
  };

  A.login = function (login, password) {
    var l = String(login || "").trim();
    if (!l) return Promise.resolve({ ok: false, errors: { login: "Введите телефон или почту" } });
    if (!password) return Promise.resolve({ ok: false, errors: { password: "Введите пароль" } });
    var u = findByLogin(users(), l);
    if (!u) return Promise.resolve({ ok: false, errors: { form: "Кабинет с таким телефоном или почтой не найден" } });
    return hashPassword(String(password), u.salt).then(function (h) {
      if (h !== u.hash) return { ok: false, errors: { password: "Неверный пароль" } };
      var list = users(), cur = findUser(list, u.id);
      var g = guestFav();
      if (g.length) {
        g.forEach(function (id) { if (cur.favorites.indexOf(id) < 0) cur.favorites.push(id); });
        saveUsers(list); remove(KEYS.guestFav);
      }
      write(KEYS.session, u.id);
      notify();
      return { ok: true, user: publicUser(cur) };
    });
  };

  A.logout = function () { remove(KEYS.session); notify(); };

  function updateCurrent(fn) {
    var id = read(KEYS.session, null);
    var list = users(), u = typeof id === "string" ? findUser(list, id) : null;
    if (!u) return { ok: false, errors: { form: "Сначала войдите в кабинет" } };
    var res = fn(u, list) || { ok: true };
    if (res.ok !== false) { saveUsers(list); notify(); }
    res.user = publicUser(u);
    return res;
  }

  A.updateProfile = function (data) {
    return updateCurrent(function (u, list) {
      var errors = {};
      var name = String(data.name || "").trim();
      var phone = String(data.phone || "").trim();
      var email = String(data.email || "").trim();
      var birth = String(data.birth || "").trim();
      if (name.length < 2) errors.name = "Введите имя, не меньше двух букв";
      if (!phone && !email) { errors.phone = "Оставьте телефон или почту для входа"; }
      if (phone && !K.validPhone(phone)) errors.phone = "Телефон должен быть в виде +7 900 000-00-00";
      if (email && !K.validEmail(email)) errors.email = "Проверьте адрес почты";
      if (birth) {
        var d = new Date(birth + "T00:00:00");
        if (!/^\d{4}-\d{2}-\d{2}$/.test(birth) || isNaN(d.getTime())) errors.birth = "Проверьте дату рождения";
        else if (d.getTime() > Date.now()) errors.birth = "Дата рождения не может быть в будущем";
        else if (d.getFullYear() < 1900) errors.birth = "Проверьте год рождения";
      }
      list.forEach(function (o) {
        if (o.id === u.id) return;
        if (email && o.email && normEmail(o.email) === normEmail(email)) errors.email = "Эта почта уже указана в другом кабинете";
        if (phone && o.phone && K.normalizePhone(o.phone) === K.normalizePhone(phone)) errors.phone = "Этот телефон уже указан в другом кабинете";
      });
      if (Object.keys(errors).length) return { ok: false, errors: errors };
      u.name = name; u.phone = phone ? K.formatPhone(phone) : ""; u.email = email; u.birth = birth;
      return { ok: true };
    });
  };

  A.changePassword = function (oldPass, newPass, newPass2) {
    var id = read(KEYS.session, null);
    var u = typeof id === "string" ? findUser(users(), id) : null;
    if (!u) return Promise.resolve({ ok: false, errors: { form: "Сначала войдите в кабинет" } });
    var errors = {};
    if (!oldPass) errors.old = "Введите текущий пароль";
    if (String(newPass || "").length < 6) errors.new = "Новый пароль должен быть не короче 6 символов";
    else if (newPass !== newPass2) errors.new2 = "Новые пароли не совпадают";
    if (Object.keys(errors).length) return Promise.resolve({ ok: false, errors: errors });
    return hashPassword(String(oldPass), u.salt).then(function (h) {
      if (h !== u.hash) return { ok: false, errors: { old: "Текущий пароль указан неверно" } };
      var salt = randomSalt();
      return hashPassword(String(newPass), salt).then(function (nh) {
        return updateCurrent(function (cur) { cur.salt = salt; cur.hash = nh; return { ok: true }; });
      });
    });
  };

  /* ---------- демо-пользователь ---------- */
  A.demoLogin = DEMO;

  function daysAgo(n, hour) {
    var d = new Date();
    d.setDate(d.getDate() - n);
    d.setHours(hour || 12, 15, 0, 0);
    return d.toISOString();
  }

  A.loginDemo = function () {
    var list = users();
    var u = findByLogin(list, DEMO.email);
    var salt = randomSalt();
    return hashPassword(DEMO.password, salt).then(function (h) {
      list = users();
      u = findByLogin(list, DEMO.email);
      if (!u) {
        u = {
          id: uid("u"), demo: true, name: "Айгерим Соколова",
          phone: "+7 (924) 361-48-20", email: DEMO.email, birth: "1993-04-17",
          salt: salt, hash: h, created: daysAgo(120),
          favorites: ["pionovidnye-rozy", "nezhny-miks"],
          addresses: [
            { id: "a-home", label: "Дом", city: "Якутск", street: "проспект Ленина, 32", details: "кв. 48, 5 этаж, домофон 48", comment: "Позвонить за 15 минут до приезда", main: true },
            { id: "a-work", label: "Работа", city: "Якутск", street: "улица Орджоникидзе, 38", details: "офис 214, 2 этаж", comment: "Передать на ресепшен", main: false }
          ],
          orders: [
            {
              id: "o-demo1", number: "KF-2609-0142", date: daysAgo(74, 11), status: "done",
              items: [{ id: "nezhny-miks", name: "Свободный нежный микс", price: 4950, qty: 1 },
                      { id: "francuzskie-rozy", name: "Букет из французских роз", price: 2750, qty: 1 }],
              total: 7700, totalKnown: true, receive: "delivery",
              address: "Якутск, проспект Ленина, 32, кв. 48", recipient: "Айгерим Соколова", phone: "+7 (924) 361-48-20",
              comment: "Открытка: «С днём рождения, мама!»"
            },
            {
              id: "o-demo2", number: "KF-2611-0237", date: daysAgo(26, 16), status: "done",
              items: [{ id: "pionovidnye-rozy", name: "Букет из пионовидных роз", price: 4750, qty: 2 }],
              total: 9500, totalKnown: true, receive: "pickup",
              address: "Самовывоз из салона, улица Каландарашвили, 12", recipient: "Айгерим Соколова", phone: "+7 (924) 361-48-20",
              comment: ""
            }
          ]
        };
        list.push(u);
        saveUsers(list);
      }
      var g = guestFav();
      if (g.length) {
        u.favorites = u.favorites || [];
        g.forEach(function (id) { if (u.favorites.indexOf(id) < 0) u.favorites.push(id); });
        saveUsers(list); remove(KEYS.guestFav);
      }
      write(KEYS.session, u.id);
      notify();
      return publicUser(u);
    });
  };

  /* ---------- корзина ---------- */
  function cartRaw() {
    var c = read(KEYS.cart, []);
    if (!Array.isArray(c)) return [];
    return c.filter(function (it) { return it && K.find(it.id); }).map(function (it) {
      var q = parseInt(it.qty, 10);
      return { id: it.id, qty: q >= 1 && q <= 99 ? q : 1 };
    });
  }
  A.cart = function () {
    return cartRaw().map(function (it) {
      var b = K.find(it.id);
      return { id: b.id, name: b.name, price: b.price, image: b.image, alt: b.alt, qty: it.qty };
    });
  };
  A.cartCount = function () { return cartRaw().reduce(function (s, it) { return s + it.qty; }, 0); };
  A.cartTotal = function () {
    var known = true, sum = 0;
    A.cart().forEach(function (it) { if (it.price) sum += it.price * it.qty; else known = false; });
    return { sum: sum, known: known };
  };
  A.addToCart = function (id, qty) {
    if (!K.find(id)) return false;
    var c = cartRaw(), found = false;
    qty = qty || 1;
    c.forEach(function (it) { if (it.id === id) { it.qty = Math.min(99, it.qty + qty); found = true; } });
    if (!found) c.push({ id: id, qty: qty });
    write(KEYS.cart, c);
    notify();
    return true;
  };
  A.setQty = function (id, qty) {
    qty = parseInt(qty, 10);
    var c = cartRaw();
    if (!(qty >= 1)) c = c.filter(function (it) { return it.id !== id; });
    else c.forEach(function (it) { if (it.id === id) it.qty = Math.min(99, qty); });
    write(KEYS.cart, c);
    notify();
  };
  A.removeFromCart = function (id) {
    write(KEYS.cart, cartRaw().filter(function (it) { return it.id !== id; }));
    notify();
  };
  A.clearCart = function () { remove(KEYS.cart); notify(); };

  /* ---------- избранное ---------- */
  function guestFav() {
    var g = read(KEYS.guestFav, []);
    return Array.isArray(g) ? g.filter(function (id) { return K.find(id); }) : [];
  }
  A.favorites = function () {
    var cur = A.current();
    var f = cur ? cur.favorites : guestFav();
    return f.filter(function (id) { return K.find(id); });
  };
  A.isFavorite = function (id) { return A.favorites().indexOf(id) >= 0; };
  A.toggleFavorite = function (id) {
    if (!K.find(id)) return false;
    var sid = read(KEYS.session, null);
    var list = users(), u = typeof sid === "string" ? findUser(list, sid) : null;
    var arr, on;
    if (u) {
      u.favorites = u.favorites || [];
      arr = u.favorites;
    } else arr = guestFav();
    var i = arr.indexOf(id);
    if (i >= 0) { arr.splice(i, 1); on = false; } else { arr.push(id); on = true; }
    if (u) saveUsers(list); else write(KEYS.guestFav, arr);
    notify();
    return on;
  };

  /* ---------- адреса ---------- */
  function cleanAddr(a) {
    return {
      label: String(a.label || "").trim().slice(0, 40),
      city: String(a.city || "").trim().slice(0, 60),
      street: String(a.street || "").trim().slice(0, 120),
      details: String(a.details || "").trim().slice(0, 120),
      comment: String(a.comment || "").trim().slice(0, 200)
    };
  }
  A.addressLine = function (a) {
    return [a.city, a.street, a.details].filter(Boolean).join(", ");
  };
  A.addAddress = function (a) {
    return updateCurrent(function (u) {
      var c = cleanAddr(a), errors = {};
      if (!c.street) errors.street = "Укажите улицу и номер дома";
      if (!c.city) c.city = "Якутск";
      if (Object.keys(errors).length) return { ok: false, errors: errors };
      u.addresses = u.addresses || [];
      c.id = uid("a");
      c.main = !!a.main || u.addresses.length === 0;
      if (c.main) u.addresses.forEach(function (x) { x.main = false; });
      u.addresses.push(c);
      return { ok: true };
    });
  };
  A.removeAddress = function (id) {
    return updateCurrent(function (u) {
      var wasMain = false;
      u.addresses = (u.addresses || []).filter(function (x) { if (x.id === id && x.main) wasMain = true; return x.id !== id; });
      if (wasMain && u.addresses.length) u.addresses[0].main = true;
      return { ok: true };
    });
  };
  A.setMainAddress = function (id) {
    return updateCurrent(function (u) {
      (u.addresses || []).forEach(function (x) { x.main = x.id === id; });
      return { ok: true };
    });
  };
  A.mainAddress = function () {
    var cur = A.current();
    if (!cur) return null;
    for (var i = 0; i < cur.addresses.length; i++) if (cur.addresses[i].main) return cur.addresses[i];
    return null;
  };

  /* ---------- заказы ---------- */
  function nextNumber() {
    var d = new Date();
    var ym = String(d.getFullYear()).slice(2) + ("0" + (d.getMonth() + 1)).slice(-2);
    var n = read(KEYS.counter, 300);
    n = (typeof n === "number" ? n : 300) + 1;
    write(KEYS.counter, n);
    return "KF-" + ym + "-" + ("0000" + n).slice(-4);
  }

  /*
    Оформление заказа из корзины или заявки из калькулятора.
    Заказ записывается вошедшему пользователю; без входа он хранится
    среди заказов без кабинета и не показывается никому.
  */
  A.placeOrder = function (data) {
    var items = data.items || A.cart();
    if (!items.length) return { ok: false, error: "Корзина пуста" };
    var total = 0, known = true;
    items = items.map(function (it) {
      if (it.price) total += it.price * (it.qty || 1); else if (!it.priceText) known = false;
      return { id: it.id || "", name: it.name, price: it.price || null, priceText: it.priceText || "", qty: it.qty || 1 };
    });
    if (data.totalKnown === false) known = false;
    var order = {
      id: uid("o"), number: nextNumber(), date: new Date().toISOString(), status: "new",
      kind: data.kind || "cart", items: items, total: total, totalKnown: known,
      receive: data.receive || "delivery", address: String(data.address || ""),
      recipient: String(data.recipient || ""), phone: String(data.phone || ""),
      comment: String(data.comment || ""), when: String(data.when || "")
    };
    var sid = read(KEYS.session, null);
    var list = users(), u = typeof sid === "string" ? findUser(list, sid) : null;
    if (u) { u.orders = u.orders || []; u.orders.unshift(order); saveUsers(list); }
    if (data.kind !== "calc") remove(KEYS.cart);
    notify();
    return { ok: true, order: order, saved: !!u };
  };

  A.orders = function () {
    var cur = A.current();
    return cur ? cur.orders : [];
  };

  A.repeatOrder = function (orderId) {
    var list = A.orders(), o = null;
    list.forEach(function (x) { if (x.id === orderId) o = x; });
    if (!o) return 0;
    var n = 0;
    o.items.forEach(function (it) {
      if (it.id && K.find(it.id)) { A.addToCart(it.id, it.qty || 1); n += it.qty || 1; }
    });
    return n;
  };

  A.statusText = function (s) {
    return { "new": "Принят", work: "Собирается", delivery: "Передан курьеру", done: "Выполнен", cancel: "Отменён" }[s] || s;
  };

  /* ---------- шапка: «Кабинет» и «Корзина» на всех страницах ---------- */
  function firstName(name) { return String(name || "").trim().split(/\s+/)[0]; }

  function updateHeader() {
    var cur = A.current();
    Array.prototype.forEach.call(document.querySelectorAll("[data-account-link]"), function (a) {
      if (cur) {
        a.innerHTML = '<span class="nav-dot" aria-hidden="true"></span><span class="nav-acc-name">' + K.esc(firstName(cur.name)) + "</span>";
        a.setAttribute("aria-label", "Кабинет, вы вошли как " + cur.name);
        a.classList.add("is-logged");
      } else {
        a.textContent = "Кабинет";
        a.removeAttribute("aria-label");
        a.classList.remove("is-logged");
      }
    });
    var n = A.cartCount();
    Array.prototype.forEach.call(document.querySelectorAll("[data-cart-link]"), function (a) {
      a.innerHTML = 'Корзина' + (n ? '<span class="nav-count">' + n + "</span>" : "");
      a.setAttribute("aria-label", n ? "Корзина, букетов: " + n : "Корзина, пусто");
    });
  }
  A.updateHeader = updateHeader;

  /* кнопки «В избранное»: состояние берётся из хранилища */
  A.favButtonHtml = function (id, cls) {
    var on = A.isFavorite(id);
    var b = K.find(id);
    return '<button type="button" class="fav-btn' + (cls ? " " + cls : "") + (on ? " is-on" : "") + '" data-fav="' + id + '" aria-pressed="' + on + '">' +
      '<span class="fav-mark" aria-hidden="true"></span><span class="fav-text">' + (on ? "В избранном" : "В избранное") + "</span>" +
      '<span class="visually-hidden">: ' + K.esc(b ? b.name : "") + "</span></button>";
  };
  function refreshFavButtons() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-fav]"), function (btn) {
      var on = A.isFavorite(btn.getAttribute("data-fav"));
      btn.classList.toggle("is-on", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      var t = btn.querySelector(".fav-text");
      if (t) t.textContent = on ? "В избранном" : "В избранное";
    });
  }
  A.refreshFavButtons = refreshFavButtons;

  document.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest("[data-fav]") : null;
    if (!btn) return;
    e.preventDefault();
    A.toggleFavorite(btn.getAttribute("data-fav"));
  });
  document.addEventListener("kyn:change", refreshFavButtons);
  window.addEventListener("storage", function () { updateHeader(); refreshFavButtons(); });

  updateHeader();
  refreshFavButtons();
})();
