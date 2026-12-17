(function () {
  var K = window.KYN, C = K.calc;

  /* три букета на главной: крупный слева и два справа */
  var picks = ["pionovidnye-rozy", "svobodny-5050", "francuzskie-rozy"];
  var box = document.getElementById("home-picks");
  if (box) {
    box.innerHTML = picks.map(function (id, i) {
      var b = K.find(id);
      return '<a class="pick pick-' + (i + 1) + '" href="product.html?id=' + b.id + '">' +
        '<span class="pick-photo">' + K.picture(b.image + "-card", b.alt) + "</span>" +
        '<span class="pick-name">' + b.name + "</span>" +
        '<span class="pick-price">' + (b.price ? K.money(b.price) : "цена по запросу") + "</span></a>";
    }).join("");
  }

  /* пример расчёта на главной считается той же функцией, что и калькулятор */
  var ex = document.getElementById("home-example");
  if (ex && K.calculate) {
    var r = K.calculate(20, C.zones[1], C.classes[1]);
    ex.textContent = K.money(r.total);
  }
})();
