/* PWA — MGCHEM: تسجيل الـ Service Worker + لافتة "تثبيت التطبيق" تلقائيًا على الموبايل
   - أندرويد/كروم: لافتة تظهر تلقائيًا ← «تثبيت» يفتح مربع التثبيت الأصلي.
   - آيفون (Safari): لا يوجد حدث تثبيت في النظام، فتظهر نفس اللافتة بإرشاد «إضافة إلى الشاشة الرئيسية».
   - ديسكتوب: مربع المتصفح الأصلي (أيقونة شريط العنوان) + زر «تثبيت التطبيق» في القائمة الجانبية.
   بعد «لاحقًا» لا تظهر اللافتة أسبوعًا (الزر الجانبي يظل متاحًا). */
(function () {
    "use strict";
    var deferred = null;
    var ua = navigator.userAgent || "";
    var isStandalone = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
    var isIOS = (/iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) && !window.MSStream;
    var isAndroid = /android/i.test(ua);
    var isMobile = isIOS || isAndroid;
    var DISMISS_KEY = "mgchem_pwa_banner_dismissed_at";
    var SNOOZE_MS = 7 * 24 * 3600 * 1000;

    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
        window.addEventListener("load", function () {
            navigator.serviceWorker.register("sw.js").catch(function () {});
        });
    }

    function addStyle() {
        if (document.getElementById("pwa-style")) return;
        var st = document.createElement("style");
        st.id = "pwa-style";
        st.textContent =
            /* لافتة التثبيت: زجاج بنفسجي فاتح شفاف (مختلف عن كحلي/ذهبي النظام) + مرفوعة فوق شريط التنقل */
            ".pwa-banner{position:fixed;inset-inline:14px;bottom:calc(env(safe-area-inset-bottom,0px) + 92px);z-index:10000;max-width:460px;margin-inline:auto;display:flex;align-items:center;gap:12px;padding:14px 16px;border-radius:22px;" +
            "background:linear-gradient(135deg,rgba(243,239,255,.86),rgba(226,219,255,.80));-webkit-backdrop-filter:blur(18px) saturate(160%);backdrop-filter:blur(18px) saturate(160%);" +
            "color:#241658;border:1.5px solid rgba(255,255,255,.75);box-shadow:0 18px 48px rgba(88,60,200,.38),0 2px 0 rgba(255,255,255,.6) inset;" +
            "font-family:Cairo,Tahoma,Arial,sans-serif;direction:rtl;animation:pwaIn .55s cubic-bezier(.2,.9,.3,1.2) both,pwaGlow 2.6s ease-in-out 1s infinite}" +
            "@keyframes pwaIn{from{opacity:0;transform:translateY(40px) scale(.96)}to{opacity:1;transform:none}}" +
            "@keyframes pwaGlow{0%,100%{box-shadow:0 18px 48px rgba(88,60,200,.38),0 2px 0 rgba(255,255,255,.6) inset}50%{box-shadow:0 18px 56px rgba(124,92,255,.62),0 2px 0 rgba(255,255,255,.6) inset}}" +
            "@supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){.pwa-banner,.pwa-tip{background:#efeaff!important}}" +
            ".pwa-banner img{flex:none;width:50px;height:50px;object-fit:contain;filter:drop-shadow(0 2px 4px rgba(36,22,88,.25))}" +
            ".pwa-banner-text{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.5}" +
            ".pwa-banner-text b{font-size:16px;font-weight:900;color:#241658}" +
            ".pwa-banner-text span{font-size:13.5px;font-weight:700;color:#3d2f7a}" +
            ".pwa-banner-actions{display:flex;flex-direction:column;gap:4px;align-items:stretch}" +
            ".pwa-banner-actions button{font:inherit;font-size:14.5px;font-weight:800;border:0;border-radius:12px;padding:9px 20px;cursor:pointer}" +
            ".pwa-yes{background:linear-gradient(135deg,#6a42f5,#8b5cf6);color:#fff;box-shadow:0 6px 16px rgba(106,66,245,.45)}" +
            ".pwa-no{background:transparent;color:#3d2f7a;padding-block:3px!important;font-weight:700!important}" +
            ".pwa-tip{position:fixed;inset-inline:14px;bottom:calc(env(safe-area-inset-bottom,0px) + 92px);z-index:10001;max-width:460px;margin-inline:auto;padding:18px 20px;border-radius:22px;" +
            "background:linear-gradient(135deg,rgba(243,239,255,.90),rgba(226,219,255,.84));-webkit-backdrop-filter:blur(18px) saturate(160%);backdrop-filter:blur(18px) saturate(160%);" +
            "color:#241658;border:1.5px solid rgba(255,255,255,.75);box-shadow:0 18px 48px rgba(88,60,200,.38);font-family:Cairo,Tahoma,Arial,sans-serif;direction:rtl;animation:pwaIn .5s ease both}" +
            ".pwa-tip b{font-size:16px;font-weight:900;color:#241658}" +
            ".pwa-tip p{margin:6px 0 12px;font-size:14.5px;line-height:1.9;font-weight:700;color:#241658}" +
            ".pwa-tip button{font:inherit;font-weight:800;padding:9px 26px;border:0;border-radius:12px;background:linear-gradient(135deg,#6a42f5,#8b5cf6);color:#fff;cursor:pointer}" +
            ".pwa-share{font-weight:900;color:#5b34d6}" +
            ".sidebar .footer .tools{flex-wrap:wrap}#pwaInstallBtn{flex:1 1 100%}" +
            "@media (prefers-reduced-motion:reduce){.pwa-banner,.pwa-tip{animation:none!important}}" +
            "@media (display-mode: standalone){.pwa-banner,.pwa-tip{display:none!important}}";
        document.head.appendChild(st);
    }

    function snoozed() {
        try { return Date.now() - (+localStorage.getItem(DISMISS_KEY) || 0) < SNOOZE_MS; } catch (e) { return false; }
    }
    function removeBanner() { var b = document.getElementById("pwa-banner"); if (b) b.remove(); }

    function showBanner() {
        if (isStandalone || snoozed() || document.getElementById("pwa-banner") || !document.body) return;
        addStyle();
        var d = document.createElement("div");
        d.id = "pwa-banner"; d.className = "pwa-banner"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "تثبيت التطبيق");
        d.innerHTML =
            '<img src="assets/img/icon-192.png" alt="" width="46" height="46" />' +
            '<div class="pwa-banner-text"><b>تثبيت تطبيق MGCHEM</b><span>افتحه من الشاشة الرئيسية مثل أي تطبيق</span></div>' +
            '<div class="pwa-banner-actions"><button type="button" class="pwa-yes">تثبيت</button><button type="button" class="pwa-no">لاحقًا</button></div>';
        d.querySelector(".pwa-yes").onclick = function () { window.PWA.install(); };
        d.querySelector(".pwa-no").onclick = function () {
            try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch (e) {}
            removeBanner();
        };
        document.body.appendChild(d);
    }

    function iosTip() {
        removeBanner();
        if (document.getElementById("pwa-tip")) return;
        addStyle();
        var d = document.createElement("div");
        d.id = "pwa-tip"; d.className = "pwa-tip"; d.setAttribute("role", "dialog");
        d.innerHTML = '<b>تثبيت MGCHEM على الآيفون</b><p>اضغط زر <span class="pwa-share">المشاركة</span> في أسفل Safari، ثم اختر <b>«إضافة إلى الشاشة الرئيسية»</b>.</p><button type="button">حسنًا</button>';
        d.querySelector("button").onclick = function () { d.remove(); };
        document.body.appendChild(d);
    }

    /* زر «تثبيت التطبيق» داخل القائمة الجانبية (تُبنى بعد تحميل الصفحة بواسطة sidebar.js) */
    var menuBtnWanted = false;
    function syncMenuButton() {
        var existing = document.getElementById("pwaInstallBtn");
        if (!menuBtnWanted || isStandalone) { if (existing) existing.hidden = true; return; }
        if (existing) { existing.hidden = false; return; }
        var tools = document.querySelector(".sidebar .footer .tools");
        if (!tools) return;
        var b = document.createElement("button");
        b.type = "button"; b.id = "pwaInstallBtn"; b.className = "tool-btn";
        b.title = "تثبيت النظام كتطبيق على جهازك";
        b.innerHTML = '<i class="fas fa-download"></i><span>تثبيت التطبيق</span>';
        b.onclick = function () { window.PWA.install(); };
        tools.insertBefore(b, tools.firstChild);
    }
    function waitForSidebar() {
        var tries = 0;
        var t = setInterval(function () {
            tries++; syncMenuButton();
            if (document.getElementById("pwaInstallBtn") || tries > 40) clearInterval(t);
        }, 250);
    }

    window.addEventListener("beforeinstallprompt", function (e) {
        deferred = e;
        menuBtnWanted = true; syncMenuButton(); waitForSidebar();
        if (isMobile) {                 // موبايل: نعرض لافتتنا تلقائيًا بدل مربع المتصفح ونمنع التكرار
            e.preventDefault();
            setTimeout(showBanner, 1200);
        }                               // ديسكتوب: لا نمنع، يظهر مربع المتصفح الأصلي
    });
    window.addEventListener("appinstalled", function () {
        deferred = null; menuBtnWanted = false; syncMenuButton(); removeBanner();
    });

    window.PWA = {
        isStandalone: function () { return isStandalone; },
        install: function () {
            if (deferred) {
                var p = deferred; deferred = null;
                removeBanner();
                p.prompt();
                return p.userChoice.then(function () { menuBtnWanted = false; syncMenuButton(); }).catch(function () {});
            }
            if (isIOS) iosTip();
        }
    };

    document.addEventListener("DOMContentLoaded", function () {
        if (isStandalone) return;
        if (isIOS) { menuBtnWanted = true; waitForSidebar(); setTimeout(showBanner, 2500); }   // آيفون: لا يوجد حدث تثبيت
    });
})();
