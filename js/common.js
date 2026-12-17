/* Общие функции: форматирование, ссылки для заказа, меню на телефоне. */
(function () {
  var K = window.KYN;

  K.money = function (n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0") + "\u00A0\u20BD";
  };

  K.find = function (id) {
    for (var i = 0; i < K.catalog.length; i++) if (K.catalog[i].id === id) return K.catalog[i];
    return null;
  };

  /* Картинка с запасным JPG, если браузер не знает WebP. */
  K.picture = function (name, alt, sizes, cls) {
    return '<picture><source type="image/webp" srcset="img/' + name + '.webp">' +
      '<img src="img/' + name + '.jpg" alt="' + alt.replace(/"/g, "&quot;") + '"' +
      (cls ? ' class="' + cls + '"' : "") + ' loading="lazy" decoding="async"></picture>';
  };

  /*
    Ссылки для связи с салоном. Текст сообщения уже заполнен.
    Если в data.js нет telegram/whatsapp, открывается общий диалог «поделиться»,
    и получателя клиент выбирает сам.
  */
  K.orderLinks = function (text, subject) {
    var c = K.contacts, t = encodeURIComponent(text), out = [];
    var page = /^https?:/.test(location.href) ? location.href.split("#")[0] : "";
    out.push({
      name: "Telegram",
      href: c.telegram
        ? "https://t.me/" + c.telegram + "?text=" + t
        : "https://t.me/share/url?url=" + encodeURIComponent(page || " ") + "&text=" + t,
      external: true
    });
    out.push({
      name: "WhatsApp",
      href: "https://wa.me/" + (c.whatsapp || "") + "?text=" + t,
      external: true
    });
    out.push({
      name: "Почта",
      href: "mailto:" + c.email + "?subject=" + encodeURIComponent(subject) + "&body=" + t
    });
    out.push({ name: "Позвонить", href: "tel:" + c.phoneHref });
    return out;
  };

  K.orderLinksHtml = function (links) {
    return links.map(function (l) {
      return '<a href="' + l.href + '"' + (l.external ? ' target="_blank" rel="noopener"' : "") + ">" + l.name + "</a>";
    }).join("");
  };

  /* Меню на узком экране */
  var btn = document.getElementById("menu-btn");
  var nav = document.getElementById("site-nav");
  if (btn && nav) {
    btn.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.textContent = open ? "Закрыть" : "Меню";
    });
    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A" && nav.classList.contains("is-open")) {
        nav.classList.remove("is-open");
        btn.setAttribute("aria-expanded", "false");
        btn.textContent = "Меню";
      }
    });
  }

  /* Контакты в подвале берутся из data.js */
  var box = document.getElementById("footer-contacts");
  if (box) {
    var c = K.contacts;
    box.innerHTML =
      "<dt>Телефон</dt><dd><a href=\"tel:" + c.phoneHref + "\">" + c.phone + "</a></dd>" +
      "<dt>Почта</dt><dd><a href=\"mailto:" + c.email + "\">" + c.email + "</a></dd>" +
      "<dt>Адрес</dt><dd>" + c.address + "</dd>";
  }
})();
