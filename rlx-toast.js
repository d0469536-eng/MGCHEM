/* ROLLEX — showToast احتياطي مشترك
   بعض الصفحات (purchases / suppliers / invoice / invoice-summary / statement / raw-material-stock) كانت تنادي
   showToast() دون تعريفها فتفشل رسائل النجاح/التحذير بصمت. هذا الملف يعرّفها بنفس شكل بقية الصفحات
   (يستخدم #toastContainer وكلاسات .toast الموجودة بالصفحة). لا يُعرّفها لو الصفحة عرّفتها بنفسها. */
(function () {
    "use strict";
    if (typeof window.showToast === "function") return;

    var ICONS = { success: "fa-check-circle", error: "fa-times-circle", warning: "fa-exclamation-triangle" };

    function ensureContainer() {
        var c = document.getElementById("toastContainer");
        if (!c) {
            c = document.createElement("div");
            c.id = "toastContainer"; c.className = "toast-container";
            document.body.appendChild(c);
        }
        // لو الصفحة بلا CSS للتوست نضع تنسيقًا بسيطًا
        if (getComputedStyle(c).position !== "fixed" && !document.getElementById("rlx-toast-style")) {
            var st = document.createElement("style"); st.id = "rlx-toast-style";
            st.textContent =
                "#toastContainer{position:fixed;top:16px;left:16px;z-index:10050;display:flex;flex-direction:column;gap:10px;max-width:92vw}" +
                "#toastContainer .toast{display:flex;gap:10px;align-items:flex-start;background:#fff;color:#181712;border:2px solid #b9b19b;border-radius:12px;padding:12px 14px;box-shadow:0 8px 24px rgba(0,0,0,.18);opacity:0;transform:translateY(-8px);transition:.25s;direction:rtl;font-family:inherit}" +
                "#toastContainer .toast.show{opacity:1;transform:none}" +
                "#toastContainer .toast-title{font-weight:800;font-size:15px}#toastContainer .toast-message{font-size:14px;font-weight:600}" +
                "#toastContainer .toast-close{background:none;border:0;cursor:pointer;color:#3a362b}" +
                "#toastContainer .toast-icon.success{color:#1e7856}#toastContainer .toast-icon.error{color:#ad3f30}#toastContainer .toast-icon.warning{color:#8a5a00}";
            document.head.appendChild(st);
        }
        return c;
    }

    window.showToast = function (title, message, type) {
        try {
            var container = ensureContainer();
            var kind = (type === "success" || type === "error") ? type : "warning";
            var toast = document.createElement("div");
            toast.className = "toast";

            var icon = document.createElement("div");
            icon.className = "toast-icon " + kind;
            icon.innerHTML = '<i class="fas ' + ICONS[kind] + '"></i>';

            var content = document.createElement("div");
            content.className = "toast-content";
            var t = document.createElement("div"); t.className = "toast-title"; t.textContent = title == null ? "" : String(title);
            var m = document.createElement("div"); m.className = "toast-message"; m.textContent = message == null ? "" : String(message);
            content.appendChild(t); content.appendChild(m);

            var close = document.createElement("button");
            close.className = "toast-close"; close.type = "button"; close.innerHTML = '<i class="fas fa-times"></i>';

            toast.appendChild(icon); toast.appendChild(content); toast.appendChild(close);
            container.appendChild(toast);

            var kill = function () {
                toast.classList.remove("show");
                setTimeout(function () { if (toast.parentElement) toast.remove(); }, 300);
            };
            requestAnimationFrame(function () { toast.classList.add("show"); });
            setTimeout(kill, 4500);
            close.addEventListener("click", kill);
        } catch (e) { /* لا نكسر الصفحة بسبب رسالة */ }
    };
})();
