/* Корзина и оформление заказа. Заказ сохраняется в историю кабинета. */
(function () {
  "use strict";
  var K = window.KYN, A = K.account;
  var root = document.getElementById("cart");
  if (!root) return;
  var esc = K.esc;

  function pageHead() {
    return '<div class="back-row"><a class="back" href="catalog.html">Назад к каталогу</a></div>' +
      '<header class="page-head"><h1>Корзина</h1></header>';
  }

  function renderDone(order, saved) {
    document.title = "Заказ " + order.number + " принят — Kyn Flowers";
    var text = "Здравствуйте! Я оформил(а) на сайте заказ " + order.number + ": " +
      order.items.map(function (it) { return "«" + it.name + "»" + (it.qty > 1 ? " × " + it.qty : ""); }).join(", ") +
      ". " + (order.receive === "pickup" ? "Самовывоз." : "Доставка: " + order.address + ".") +
      (order.when ? " Когда: " + order.when + "." : "");
    root.innerHTML = '<div class="back-row"><a class="back" href="catalog.html">Назад к каталогу</a></div>' +
      '<section class="done" aria-labelledby="done-h">' +
      '<h1 id="done-h">Заказ ' + esc(order.number) + " принят</h1>" +
      "<p>Спасибо! Салон свяжется с вами по телефону " + esc(order.phone) + ", чтобы подтвердить состав, время и стоимость доставки.</p>" +
      (saved
        ? '<p>Заказ сохранён в <a href="account.html#orders">личном кабинете</a>, в разделе «Мои заказы».</p>'
        : '<p>Вы не вошли в кабинет, поэтому в истории заказов он не появится. <a href="account.html">Войдите или зарегистрируйтесь</a>, чтобы хранить историю заказов.</p>') +
      '<p class="done-send">Продублировать заказ салону: <span class="order-links">' + K.orderLinksHtml(K.orderLinks(text, "Заказ " + order.number)) + "</span></p>" +
      '<p class="form-btns"><a class="btn" href="catalog.html">Вернуться в каталог</a>' +
      (saved ? '<a class="btn btn-ghost" href="account.html#orders">Мои заказы</a>' : "") + "</p>" +
      "</section>";
    window.scrollTo(0, 0);
  }

  function render() {
    var items = A.cart();
    document.title = "Корзина — Kyn Flowers";
    if (!items.length) {
      root.innerHTML = pageHead() + '<div class="empty"><p>В корзине пока пусто.</p><p><a class="btn" href="catalog.html">Выбрать букет</a></p></div>';
      return;
    }
    var t = A.cartTotal();
    var user = A.current();
    root.innerHTML = pageHead() +
      '<div class="cart-grid">' +
        '<section class="cart-list" aria-label="Букеты в корзине">' +
          "<ul>" + items.map(function (it) {
            return '<li class="cart-item" data-id="' + it.id + '">' +
              '<a class="cart-photo" href="product.html?id=' + it.id + '" tabindex="-1" aria-hidden="true">' + K.picture(it.image + "-card", it.alt) + "</a>" +
              '<div class="cart-info"><h2><a href="product.html?id=' + it.id + '">' + esc(it.name) + "</a></h2>" +
              '<p class="cart-price">' + (it.price ? K.money(it.price) : "цена по запросу") + "</p>" +
              '<div class="qty" role="group" aria-label="Количество: ' + esc(it.name) + '">' +
                '<button type="button" data-qty="-1" aria-label="Уменьшить количество">−</button>' +
                '<input type="text" inputmode="numeric" value="' + it.qty + '" data-qty-input aria-label="Количество">' +
                '<button type="button" data-qty="1" aria-label="Увеличить количество">+</button>' +
              "</div></div>" +
              '<div class="cart-side"><p class="cart-line">' + (it.price ? K.money(it.price * it.qty) : "—") + "</p>" +
              '<button type="button" class="link-btn" data-remove>Убрать</button></div>' +
            "</li>";
          }).join("") + "</ul>" +
          '<p class="cart-total">Итого: <b>' + (t.known ? K.money(t.sum) : (t.sum ? "от " + K.money(t.sum) + ", остальное по запросу" : "по запросу")) + "</b></p>" +
          (t.known ? "" : '<p class="hint">В корзине есть букет с ценой по запросу, её назовёт флорист при подтверждении.</p>') +
        "</section>" +
        '<form id="checkout" class="acc-form checkout" novalidate>' +
          "<h2>Оформление заказа</h2>" +
          '<p class="form-summary" role="alert" hidden></p>' +
          (user ? '<p class="hint">Контакты и основной адрес подставлены из вашего кабинета.</p>'
                : '<p class="hint">Заказ сохранится в истории, если вы <a href="account.html">войдёте в кабинет</a>.</p>') +
          '<div class="field"><label for="c-name">Имя получателя</label><input id="c-name" name="name" type="text" autocomplete="name" aria-describedby="err-c-name"><p class="err" id="err-c-name" hidden></p></div>' +
          '<div class="field"><label for="c-phone">Телефон</label><input id="c-phone" name="phone" type="tel" autocomplete="tel" placeholder="+7" aria-describedby="err-c-phone"><p class="err" id="err-c-phone" hidden></p></div>' +
          '<fieldset class="field receive"><legend>Как получить</legend>' +
            '<label><input type="radio" name="receive" value="delivery" checked> Доставка по Якутску</label>' +
            '<label><input type="radio" name="receive" value="pickup"> Самовывоз из салона</label>' +
          "</fieldset>" +
          '<div class="field" id="addr-field"><label for="c-address">Адрес доставки</label>' +
            (user && user.addresses.length > 1 ? '<select id="c-saved" aria-label="Сохранённые адреса"><option value="">Выбрать из сохранённых</option>' +
              user.addresses.map(function (a) { return '<option value="' + esc(a.id) + '">' + esc((a.label ? a.label + ": " : "") + A.addressLine(a)) + "</option>"; }).join("") + "</select>" : "") +
            '<textarea id="c-address" name="address" rows="2" aria-describedby="err-c-address"></textarea><p class="err" id="err-c-address" hidden></p></div>' +
          '<p class="pickup-note" id="pickup-note" hidden>Забрать можно в салоне: ' + esc(K.contacts.address) + ".</p>" +
          '<div class="field"><label for="c-when">Дата и время</label><input id="c-when" name="when" type="text" placeholder="Например, 24 декабря после 18:00"></div>' +
          '<div class="field"><label for="c-comment">Комментарий</label><textarea id="c-comment" name="comment" rows="2" placeholder="Текст открытки, пожелания к букету"></textarea></div>' +
          '<p class="form-btns"><button type="submit" class="btn">Оформить заказ</button></p>' +
        "</form>" +
      "</div>";

    if (user) {
      var f0 = document.getElementById("checkout");
      f0.elements.name.value = user.name;
      f0.elements.phone.value = user.phone;
      var m = A.mainAddress();
      if (m) {
        f0.elements.address.value = A.addressLine(m);
        var sel = document.getElementById("c-saved");
        if (sel) sel.value = m.id;
      }
    }

    var list = root.querySelector(".cart-list");
    list.addEventListener("click", function (e) {
      var li = e.target.closest(".cart-item");
      if (!li) return;
      var id = li.getAttribute("data-id");
      var q = li.querySelector("[data-qty-input]");
      if (e.target.closest("[data-remove]")) { A.removeFromCart(id); render(); return; }
      var qb = e.target.closest("[data-qty]");
      if (qb) { A.setQty(id, (+q.value || 1) + (+qb.getAttribute("data-qty"))); render(); }
    });
    list.addEventListener("change", function (e) {
      if (!e.target.matches("[data-qty-input]")) return;
      var li = e.target.closest(".cart-item");
      var v = parseInt(e.target.value, 10);
      A.setQty(li.getAttribute("data-id"), v >= 1 ? v : 1);
      render();
    });

    var form = document.getElementById("checkout");
    var saved = document.getElementById("c-saved");
    if (saved && user) saved.addEventListener("change", function () {
      user.addresses.forEach(function (a) { if (a.id === saved.value) form.elements.address.value = A.addressLine(a); });
    });

    function syncReceive() {
      var pickup = form.elements.receive.value === "pickup";
      document.getElementById("addr-field").hidden = pickup;
      document.getElementById("pickup-note").hidden = !pickup;
    }
    form.addEventListener("change", function (e) { if (e.target.name === "receive") syncReceive(); });
    syncReceive();

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var errors = {};
      var name = form.elements.name.value.trim();
      var phone = form.elements.phone.value.trim();
      var pickup = form.elements.receive.value === "pickup";
      var address = form.elements.address.value.trim();
      if (name.length < 2) errors["c-name"] = "Введите имя получателя";
      if (!K.validPhone(phone)) errors["c-phone"] = "Укажите телефон в виде +7 900 000-00-00";
      if (!pickup && address.length < 5) errors["c-address"] = "Укажите адрес доставки";
      Array.prototype.forEach.call(form.querySelectorAll(".err"), function (x) { x.hidden = true; x.textContent = ""; });
      Array.prototype.forEach.call(form.querySelectorAll(".has-error"), function (x) { x.classList.remove("has-error"); });
      var summary = form.querySelector(".form-summary");
      var keys = Object.keys(errors);
      if (keys.length) {
        keys.forEach(function (k) {
          var el = document.getElementById("err-" + k);
          el.textContent = "Ошибка: " + errors[k]; el.hidden = false;
          document.getElementById(k).closest(".field").classList.add("has-error");
        });
        summary.textContent = "Заказ не оформлен. Проверьте поля, отмеченные ниже."; summary.hidden = false;
        document.getElementById(keys[0]).focus();
        return;
      }
      var wasLogged = A.isLoggedIn();
      var r = A.placeOrder({
        recipient: name, phone: K.formatPhone(phone),
        receive: pickup ? "pickup" : "delivery",
        address: pickup ? "Самовывоз из салона, " + K.contacts.address.charAt(0).toLowerCase() + K.contacts.address.slice(1) : address,
        when: form.elements.when.value.trim(), comment: form.elements.comment.value.trim()
      });
      if (r.ok) renderDone(r.order, wasLogged);
    });
  }

  render();
})();
