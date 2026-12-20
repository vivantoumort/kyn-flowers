(function () {
  var K = window.KYN, A = K.account;
  var list = document.getElementById("catalog-list");
  var sel = document.getElementById("sort");
  var count = document.getElementById("catalog-count");
  if (!list) return;

  function word(n) {
    var m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return n + " букет";
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return n + " букета";
    return n + " букетов";
  }

  function sorted(mode) {
    var a = K.catalog.slice();
    if (mode === "cheap" || mode === "dear") {
      a.sort(function (x, y) {
        // букет без цены всегда в конце
        if (x.price === null) return 1;
        if (y.price === null) return -1;
        return mode === "cheap" ? x.price - y.price : y.price - x.price;
      });
    }
    return a;
  }

  function render() {
    var items = sorted(sel ? sel.value : "");
    list.innerHTML = items.map(function (b) {
      var href = "product.html?id=" + b.id;
      return '<article class="card">' +
        '<a class="card-photo" href="' + href + '" tabindex="-1" aria-hidden="true">' + K.picture(b.image + "-card", b.alt) + "</a>" +
        '<h2 class="card-name"><a href="' + href + '">' + b.name + "</a></h2>" +
        '<p class="card-price">' + (b.price ? K.money(b.price) : "цена по запросу") + "</p>" +
        '<p class="card-short">' + b.short + "</p>" +
        '<p class="card-actions"><a class="more" href="' + href + '">Подробнее</a>' +
        (A ? A.favButtonHtml(b.id) : "") + "</p></article>";
    }).join("");
    if (count) count.textContent = word(items.length);
  }

  if (sel) sel.addEventListener("change", render);
  render();
})();
