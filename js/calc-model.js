/*
  Модель расчёта из раздела 8.3 ТЗ.
    С_стол = N × P_стол
    С_зона = P_зона
    С0 = С_стол + С_зона
    С1 = С0 × k_класс
    С  = С1, округлённое до шага (100 руб.)
    диапазон: от С × (1 − δ) до С × (1 + δ)
  Все вычисления в целых числах, чтобы 114 750 не превращалось в 114 749,99999.
*/
(function () {
  var K = window.KYN;
  K.calculate = function (tables, zone, cls) {
    var C = K.calc;
    var kPct = Math.round(cls.k * 100);
    var tablesCost = tables * C.tableRate;
    var zoneCost = zone.price;
    var base = tablesCost + zoneCost;
    var step = C.roundStep;
    // округление «от половины вверх» в целых числах
    var total = Math.floor((base * kPct + step * 50) / (step * 100)) * step;
    var low = total * (100 - C.deltaPercent) / 100;
    var high = total * (100 + C.deltaPercent) / 100;
    return {
      tables: tables, tablesCost: tablesCost, zone: zone, zoneCost: zoneCost,
      base: base, cls: cls, adjusted: base * kPct / 100,
      total: total, low: low, high: high
    };
  };
})();
