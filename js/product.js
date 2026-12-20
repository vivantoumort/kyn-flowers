(function () {
  var K = window.KYN, A = K.account;
  var root = document.getElementById("product");
  if (!root) return;

  var id = new URLSearchParams(location.search).get("id");
  var b = K.find(id);

  if (!b) {
    document.title = "Букет не найден — Kyn Flowers";
    root.innerHTML = '<div class="notfound"><h1>Такого букета нет</h1>' +
      '<p>Возможно, ссылка устарела. Все букеты, которые сейчас есть на сайте, собраны в каталоге.</p>' +
      '<p><a class="btn" href="catalog.html">Перейти в каталог</a></p></div>';
    return;
  }

  document.title = b.name + " — Kyn Flowers";
  var md = document.querySelector('meta[name="description"]');
  if (md) md.content = b.name + (b.price ? ", " + K.money(b.price) : "") + ". Состав: " + b.composition.join(", ").toLowerCase() + ". Цветочный салон Kyn Flowers.";

  var priceText = b.price ? K.money(b.price) : "цена по запросу";
  var msg = "Здравствуйте! Хочу заказать букет «" + b.name + "»" +
    (b.price ? " (" + K.money(b.price) + ")" : "") + "." +
    (b.price ? " Подскажите, когда можно забрать?" : " Подскажите, пожалуйста, цену и когда можно забрать?");
  var links = K.orderLinks(msg, "Заказ букета: " + b.name);

  var views = [
    { img: b.image + "-full", label: "Общий вид" },
    { img: b.image + "-detail", label: "Крупнее" }
  ];

  root.innerHTML =
    '<div class="back-row"><a class="back" href="catalog.html">Назад к каталогу</a></div>' +
    '<div class="product-grid">' +
      '<div class="gallery">' +
        '<div class="gallery-main" id="g-main">' + K.picture(views[0].img, b.alt) + "</div>" +
        '<div class="gallery-thumbs" id="g-thumbs">' +
          views.map(function (v, i) {
            return '<button type="button" class="thumb' + (i === 0 ? " is-on" : "") + '" data-i="' + i + '" aria-label="Фото: ' + v.label + '">' +
              K.picture(v.img, b.alt) + "<span>" + v.label + "</span></button>";
          }).join("") +
        "</div>" +
      "</div>" +
      '<div class="info">' +
        "<h1>" + b.name + "</h1>" +
        '<p class="price-big">' + priceText + "</p>" +
        '<h2 class="mini">Состав</h2>' +
        '<ul class="comp">' + b.composition.map(function (c) { return "<li>" + c + "</li>"; }).join("") + "</ul>" +
        '<p class="wrap-line"><span>Упаковка</span> ' + b.wrap + "</p>" +
        '<p class="desc">' + b.text + "</p>" +
        '<div class="buy-row">' +
          '<button type="button" class="btn" id="cart-add">В корзину</button>' +
          (A ? A.favButtonHtml(b.id, "fav-btn-lg") : "") +
        "</div>" +
        '<p class="added-note" id="cart-note" role="status" hidden>Букет добавлен в корзину. <a href="cart.html">Перейти к оформлению</a></p>' +
        '<div class="order">' +
          '<button type="button" class="btn btn-ghost" id="order-btn" aria-expanded="false" aria-controls="order-box">Заказать</button>' +
          '<div class="order-box" id="order-box" hidden>' +
            '<p class="order-hint">Сообщение уже написано. Выберите, куда отправить:</p>' +
            '<p class="order-links">' + K.orderLinksHtml(links) + "</p>" +
            '<blockquote class="order-text">' + msg + "</blockquote>" +
          "</div>" +
        "</div>" +
      "</div>" +
    "</div>" +
    '<section class="others" aria-labelledby="others-h"><h2 id="others-h">Ещё из каталога</h2><div class="others-grid" id="others"></div></section>';

  /* галерея */
  var main = document.getElementById("g-main");
  document.getElementById("g-thumbs").addEventListener("click", function (e) {
    var t = e.target.closest(".thumb");
    if (!t) return;
    var v = views[+t.getAttribute("data-i")];
    main.innerHTML = K.picture(v.img, b.alt);
    Array.prototype.forEach.call(this.children, function (x) { x.classList.remove("is-on"); });
    t.classList.add("is-on");
  });

  /* кнопка «Заказать» */
  var ob = document.getElementById("order-btn"), box = document.getElementById("order-box");
  ob.addEventListener("click", function () {
    var open = box.hidden;
    box.hidden = !open;
    ob.setAttribute("aria-expanded", open ? "true" : "false");
  });

  /* кнопка «В корзину» */
  document.getElementById("cart-add").addEventListener("click", function () {
    if (!A) return;
    A.addToCart(b.id, 1);
    document.getElementById("cart-note").hidden = false;
  });

  /* другие букеты */
  var others = K.catalog.filter(function (x) { return x.id !== b.id; }).slice(0, 3);
  document.getElementById("others").innerHTML = others.map(function (o) {
    return '<a class="pick" href="product.html?id=' + o.id + '"><span class="pick-photo">' + K.picture(o.image + "-card", o.alt) + "</span>" +
      '<span class="pick-name">' + o.name + '</span><span class="pick-price">' + (o.price ? K.money(o.price) : "цена по запросу") + "</span></a>";
  }).join("");

  /* микроразметка: только Product с ценой, без обещаний оферты */
  if (b.price) {
    var ld = document.createElement("script");
    ld.type = "application/ld+json";
    ld.textContent = JSON.stringify({
      "@context": "https://schema.org", "@type": "Product", name: b.name,
      description: b.text, image: new URL("img/" + b.image + "-full.jpg", location.href).href,
      brand: { "@type": "Brand", name: "Kyn Flowers" },
      offers: { "@type": "Offer", price: String(b.price), priceCurrency: "RUB" }
    });
    document.head.appendChild(ld);
  }
})();

