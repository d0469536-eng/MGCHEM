/* ROLLEX — يفرض الأرقام الإنجليزية (0-9) في كل الصفحات
   الأرقام والمبالغ: en-US  |  التواريخ والأوقات: نفس اللغة لكن بأرقام لاتينية (أسماء الأيام والشهور تبقى بالعربي)
   يُحمَّل في <head> قبل أي سكربت آخر. */
(function () {
    'use strict';
    if (window.__rlxLatinDigits) return;
    window.__rlxLatinDigits = true;

    function dateLocale(loc) {
        if (loc === undefined || loc === null || loc === '') return 'ar-EG-u-nu-latn';
        if (Array.isArray(loc)) loc = loc[0];
        if (typeof loc !== 'string') return loc;
        if (/-u-/.test(loc)) return /-nu-/.test(loc) ? loc : loc + '-nu-latn';
        return loc + '-u-nu-latn';
    }
    function numLocale(loc) {
        if (loc === undefined || loc === null || loc === '') return 'en-US';
        if (Array.isArray(loc)) loc = loc[0];
        if (typeof loc === 'string' && /^ar/i.test(loc)) return 'en-US';
        return loc;
    }

    var nTS = Number.prototype.toLocaleString;
    Number.prototype.toLocaleString = function (loc, opts) { return nTS.call(this, numLocale(loc), opts); };

    ['toLocaleString', 'toLocaleDateString', 'toLocaleTimeString'].forEach(function (name) {
        var orig = Date.prototype[name];
        Date.prototype[name] = function (loc, opts) { return orig.call(this, dateLocale(loc), opts); };
    });

    if (window.Intl && Intl.NumberFormat) {
        var NF = Intl.NumberFormat;
        var PNF = function (loc, opts) { return new NF(numLocale(loc), opts); };
        PNF.prototype = NF.prototype; PNF.supportedLocalesOf = NF.supportedLocalesOf;
        Intl.NumberFormat = PNF;
    }
    if (window.Intl && Intl.DateTimeFormat) {
        var DF = Intl.DateTimeFormat;
        var PDF = function (loc, opts) { return new DF(dateLocale(loc), opts); };
        PDF.prototype = DF.prototype; PDF.supportedLocalesOf = DF.supportedLocalesOf;
        Intl.DateTimeFormat = PDF;
    }
})();
