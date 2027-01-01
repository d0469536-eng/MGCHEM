/* ================================================================
   ROLLEX — القائمة الجانبية الموحّدة (Shared Sidebar Component)
   ================================================================
   ليه الملف ده موجود؟
   كل صفحة في النظام كانت بتكرر كود القائمة الجانبية بنفسها، وبمرور
   الوقت كل صفحة اتعدّلت لوحدها فبقى في اختلافات بصرية بين الصفحات
   (عناصر ناقصة، عرض مختلف، اسم مستخدم ثابت بدل الاسم الحقيقي...).

   الملف ده بيبني نفس القائمة الجانبية الموجودة بالظبط في index.html
   ويحقنها جوه أي صفحة تستدعي هذا الملف، فبتبقى كل الصفحات متطابقة
   تلقائيًا مع أي تعديل مستقبلي في مكان واحد بس.

   طريقة الاستخدام: ضيف السطر ده في <head> الصفحة (بعد supabase-client.js):
       <link rel="stylesheet" href="sidebar.css">
       <script src="sidebar.js" defer></script>
   ولو الصفحة فيها بالفعل عنصر <nav class="sidebar" id="sidebar">
   قديم، الملف ده هيشيله ويحط بدالها النسخة الموحّدة تلقائيًا.
   ================================================================ */

(function () {
    'use strict';

    // -------------------------------------------------------------
    // 1) تعريف عناصر القائمة (نفس ترتيب ومحتوى index.html بالظبط)
    // -------------------------------------------------------------
    // الترتيب الجديد: 11 مجموعة قابلة للطي بدل 8 أقسام مفتوحة بـ 35 عنصر.
    // المجموعة اللي فيها الصفحة الحالية بتتفتح تلقائيًا، والباقي مقفول.
    var WH=['خامات','حبيبات بلاستيك','تغليف','منتج تام','حجر صحي تحت الفحص','مرتجعات وتوالف'];
var NAV=[['','',[['home','fa-house','الرئيسية']]],
 ['الشركة','fa-building',[['company','fa-building','بيانات الشركة']]],
 ['العملاء والمبيعات','fa-users',[['clients','fa-users','العملاء'],['statement','fa-file-invoice-dollar','كشف حساب العميل'],['pos','fa-cash-register','الكاشير'],['newsale','fa-file-circle-plus','فاتورة بيع جديدة'],['sales','fa-receipt','فواتير المبيعات'],['saleslog','fa-chart-line','سجل المبيعات'],['prices','fa-tags','قوائم الأسعار'],['r:salesmen','fa-user-tie','المندوبين'],['commission','fa-percent','عمولات المندوبين'],['r:export','fa-ship','شحنات التصدير'],['r:posm','fa-snowflake','الثلاجات والاستاندات']]],
 ['الموردين والمشتريات','fa-truck',[['suppliers','fa-truck-field','الموردين'],['requests','fa-hand','طلبات الشراء'],['orders','fa-clipboard-list','أوامر الشراء'],['receipts','fa-dolly','أذون الاستلام'],['newpurchase','fa-cart-plus','فاتورة شراء جديدة'],['purchases','fa-cart-shopping','فواتير المشتريات']]],
 ['المخازن','fa-warehouse',[['items','fa-cubes','دليل الأصناف'],['materials','fa-flask-vial','الخامات ومواد التغليف'],['products','fa-cubes','المنتجات'],['stock','fa-layer-group','كل الأرصدة'],['rawstock','fa-boxes-stacked','مخزن الخامات'],['fgstock','fa-pallet','مخزن المنتج التام'],['transfer','fa-right-left','التحويل بين المخازن'],['count','fa-clipboard-check','جرد المخازن'],...WH.map(w=>['wh:'+w,'fa-warehouse',w])]],
 ['الجودة','fa-vial-circle-check',[['quality','fa-vial','فحص الجودة'],['recall','fa-bullhorn','استدعاء الدفعة']]],
 ['الإنتاج','fa-industry',[['recipes','fa-flask','التركيبات'],['production','fa-industry','أوامر الإنتاج'],['variance','fa-scale-unbalanced','المعياري مقابل الفعلي'],['r:lines','fa-industry','الخطوط والخزانات'],['r:routes','fa-route','مسارات التصنيع'],['r:machines','fa-gears','الآلات والقوالب'],['r:maintenance','fa-screwdriver-wrench','أوامر الصيانة']]],
 ['المالية والأصول','fa-coins',[['treasury','fa-cash-register','الخزينة: تحصيل وسداد'],['journal','fa-book','قيود اليومية'],['trial','fa-scale-balanced','ميزان المراجعة'],['statements','fa-file-invoice-dollar','القوائم المالية'],['costing','fa-calculator','التكاليف والإهلاك'],['aging','fa-hourglass-half','أعمار الديون'],['profit','fa-chart-line','الربحية'],['r:cash','fa-vault','الصناديق والبنوك'],['r:cheques','fa-money-check','الشيكات والكمبيالات'],['r:liabilities','fa-scale-balanced','التزامات أخرى'],['r:assets','fa-truck-moving','الأصول والمركبات']]],
 ['الموظفين','fa-id-badge',[['r:employees','fa-id-badge','الموظفين'],['payroll','fa-money-bill-wave','الرواتب والحضور'],['r:access','fa-user-lock','الصلاحيات']]],
 ['الإعدادات','fa-gear',[['users','fa-user-gear','المستخدمين والصلاحيات'],['audit','fa-clipboard-list','سجل التدقيق'],['import','fa-file-import','استيراد البيانات']]]];

    function hrefOf(k){if(k==='quality')return'quality.html';if(k==='recipes')return'formulations.html';if(k==='production')return'production-orders.html';if(k==='treasury')return'treasury.html';if(k==='newpurchase')return'purchases.html';if(k==='newsale')return'add-invoice.html';if(k==='rawstock')return'raw-material-stock.html';if(k==='fgstock')return'finished-goods-stock.html';if(k==='r:employees')return'employees.html';return ['clients','suppliers','statement','materials','products','saleslog'].indexOf(k)>-1?(k==='saleslog'?'sales':k)+'.html':'app.html#'+encodeURIComponent(k)}
    var TOP_ITEM={href:'index.html',icon:'fa-house',text:'الرئيسية'};
    var GROUPS=NAV.slice(1).map(function(g,n){return{id:'g'+n,label:g[0],icon:g[1],items:g[2].map(function(x){return{href:hrefOf(x[0]),icon:x[1],text:x[2]}})}});

    var OPEN_BTN_IDS = ['hamburger', 'navToggle', 'openSidebar', 'menuBtn', 'menuToggle', 'sidebarToggle', 'mobileMenuBtn', 'toggleMenu'];
    var CLOSE_BTN_IDS = ['closeSidebar'];
    // أشهر أسماء حاوية المحتوى الرئيسي المستخدمة عبر الصفحات
    var MAIN_SELECTORS = ['#mainApp', '#main', '.main', '.main-wrapper', '.main-content', 'main'];

    function currentPage() {
        var path = window.location.pathname;
        var file = path.substring(path.lastIndexOf('/') + 1);
        try { file = decodeURIComponent(file); } catch (e) {}
        // بعض الاستضافات (Netlify/Vercel...) بتشيل .html من الرابط: نرجّعها عشان المطابقة تشتغل
        if (file && !/\.[a-z0-9]+$/i.test(file)) file += '.html';
        return file || 'index.html';
    }

    // صفحات فرعية مش موجودة كعنصر مستقل في القائمة، لكن لازم نوضّح
    // انتماءها للعنصر الرئيسي المناسب
    var PARENT_ALIAS = {
        'sales-sheet.html': 'sales.html',
        'invoice.html': 'sales.html',
        'treasury-edit.html': 'treasuries.html',
        'treasury-add.html': 'treasuries.html',
        'treasury.html': 'treasuries.html',
        'permissions.html': 'users.html',
        'client_statement.html': 'statement.html',
        'general-tab-report.html': 'general-tabs-reports.html'
    };

    // حالة فتح/قفل المجموعات (محفوظة في المتصفح، وبتشتغل حتى لو التخزين مش متاح)
    var STORE_KEY = 'rlx_sidebar_open_groups';
    var COLLAPSE_KEY = 'rlx_sidebar_collapsed';
    // صفحات بتفتح والقائمة مطوية تلقائيًا (الخزائن/الخزينة) عشان الجداول العريضة
    var AUTO_COLLAPSE_PAGES = ['treasuries.html', 'treasury.html', 'treasury-add.html', 'treasury-edit.html'];
    function loadOpen() {
        try { return JSON.parse(localStorage.getItem(STORE_KEY) || '[]') || []; } catch (e) { return []; }
    }
    function saveOpen(list) {
        try { localStorage.setItem(STORE_KEY, JSON.stringify(list)); } catch (e) {}
    }

    function buildMenuHtml() {
        var page = currentPage().toLowerCase();
        var effectivePage = (PARENT_ALIAS[page] || page).toLowerCase();
        // نفس ملف الخزينة "سيارة المصنع" بيشارك الصفحة مع تقارير التبويبات؛ نفرّق بالـ query
        var isCarReport = page === 'general-tab-report.html' && /%D8%B3%D9%8A%D8%A7%D8%B1%D8%A9|سيارة/.test(window.location.search);
        var opened = loadOpen();
        var html = '';

        var topActive = TOP_ITEM.href.toLowerCase() === effectivePage;
        html += '<div class="menu-search"><i class="fas fa-magnifying-glass"></i>' +
            '<input type="search" id="sidebarSearch" placeholder="ابحث في القائمة..." autocomplete="off"></div>';
        html += '<a href="' + TOP_ITEM.href + '" class="item top-item' + (topActive ? ' active' : '') + '">' +
            '<i class="fas ' + TOP_ITEM.icon + '"></i> ' + TOP_ITEM.text + '</a>';

        GROUPS.forEach(function (g) {
            var containsActive = false;
            var itemsHtml = '';
            g.items.forEach(function (item) {
                var href = item.href.toLowerCase();
                var isActive;
                if (href.indexOf('general-tab-report.html?') === 0) isActive = isCarReport;
                else if (href === 'general-tabs-reports.html') isActive = effectivePage === href && !isCarReport;
                else if (href.indexOf('raw-material-stock.html') === 0) {
                    var whq = (/[?&]wh=([a-z_]+)/.exec(window.location.search) || [])[1] || '';
                    var hwh = (/[?&]wh=([a-z_]+)/.exec(href) || [])[1] || '';
                    isActive = effectivePage === 'raw-material-stock.html' && whq === hwh;
                }
                else if (href.indexOf('app.html#') === 0) isActive = effectivePage === 'app.html' && decodeURIComponent(href.slice(9)) === decodeURIComponent(window.location.hash.slice(1)).toLowerCase();
                else isActive = href === effectivePage;
                if (isActive) containsActive = true;
                itemsHtml += '<a href="' + item.href + '" class="item' + (isActive ? ' active' : '') + '">' +
                    '<i class="fas ' + item.icon + '"></i> ' + item.text + '</a>';
            });
            var isOpen = containsActive || opened.indexOf(g.id) !== -1;
            html += '<div class="group' + (isOpen ? ' open' : '') + (containsActive ? ' has-active' : '') + '" data-group="' + g.id + '">' +
                '<button type="button" class="group-head" aria-expanded="' + isOpen + '">' +
                '<i class="fas ' + g.icon + ' gicon"></i><span class="glabel">' + g.label + '</span>' +
                '<span class="gcount">' + g.items.length + '</span>' +
                '<i class="fas fa-chevron-down chev"></i></button>' +
                '<div class="group-body">' + itemsHtml + '</div></div>';
        });
        html += '<div class="menu-empty" id="sidebarNoResult">لا توجد نتائج</div>';
        return html;
    }

    // سلوك القائمة: طي/فتح المجموعات + البحث
    function wireMenu() {
        var menu = document.querySelector('#sidebar .menu');
        if (!menu) return;
        menu.addEventListener('click', function (e) {
            var head = e.target.closest ? e.target.closest('.group-head') : null;
            if (!head) return;
            var group = head.parentNode;
            var willOpen = !group.classList.contains('open');
            // نظام الأكورديون: فتح مجموعة بيقفل اللي قبلها (ما عدا اللي فيها الصفحة الحالية)
            if (willOpen) {
                menu.querySelectorAll('.group.open').forEach(function (g) {
                    if (g !== group && !g.classList.contains('has-active')) {
                        g.classList.remove('open');
                        g.querySelector('.group-head').setAttribute('aria-expanded', 'false');
                    }
                });
            }
            group.classList.toggle('open', willOpen);
            head.setAttribute('aria-expanded', String(willOpen));
            var list = [];
            menu.querySelectorAll('.group.open').forEach(function (g) { list.push(g.getAttribute('data-group')); });
            saveOpen(list);
        });

        var input = document.getElementById('sidebarSearch');
        var noRes = document.getElementById('sidebarNoResult');
        if (!input) return;
        input.addEventListener('input', function () {
            var q = input.value.trim().toLowerCase();
            var found = 0;
            menu.classList.toggle('searching', !!q);
            menu.querySelectorAll('.group').forEach(function (g) {
                var groupHit = false;
                g.querySelectorAll('.item').forEach(function (a) {
                    var hit = !q || a.textContent.toLowerCase().indexOf(q) !== -1;
                    a.style.display = hit ? '' : 'none';
                    if (hit && q) groupHit = true;
                });
                g.style.display = (!q || groupHit) ? '' : 'none';
                if (q && groupHit) found++;
            });
            var top = menu.querySelector('.top-item');
            if (top) {
                var topHit = !q || top.textContent.toLowerCase().indexOf(q) !== -1;
                top.style.display = topHit ? '' : 'none';
                if (q && topHit) found++;
            }
            if (noRes) noRes.style.display = (q && !found) ? 'block' : 'none';
        });
    }

    // تحديث العنصر النشط داخل app.html من غير إعادة رسم القائمة
    window.rlxSyncActive = function () {
        if (currentPage().toLowerCase() !== 'app.html') return;
        var key = decodeURIComponent(location.hash.slice(1));
        document.querySelectorAll('#sidebar .menu a.item').forEach(function (a) {
            var h = a.getAttribute('href');
            var on = h.indexOf('app.html#') === 0 && decodeURIComponent(h.slice(9)) === key;
            a.classList.toggle('active', on);
            var g = on && a.closest('.group');
            if (g) g.classList.add('open', 'has-active');
        });
        document.querySelectorAll('#sidebar .group').forEach(function (g) { if (!g.querySelector('a.active')) g.classList.remove('has-active'); });
    };
    window.addEventListener('hashchange', window.rlxSyncActive);
    // القائمة تفضل في نفس مكان التمرير بين الصفحات
    function keepMenuScroll() {
        var m = document.querySelector('#sidebar .menu');
        if (!m) return;
        try { m.scrollTop = Number(sessionStorage.getItem('rlx_menu_scroll')) || 0; } catch (e) {}
        window.addEventListener('pagehide', function () { try { sessionStorage.setItem('rlx_menu_scroll', m.scrollTop); } catch (e) {} });
    }

    function buildSidebarHtml() {
        return '' +
            '<div class="sidebar-overlay" id="sidebarOverlay"></div>' +
            '<nav class="sidebar" id="sidebar">' +
            '<div class="brand">' +
            '<div class="mark"><svg viewBox="0 0 24 24" fill="none"><path d="M4 19V9l8-5 8 5v10" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M9 19v-6h6v6" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg></div>' +
            '<div class="text">نظام المصنع<span>MGCHEM</span></div>' +
            '</div>' +
            '<div class="menu">' + buildMenuHtml() + '</div>' +
            '<div class="footer">' +
            '<div class="tools">' +
            '<button type="button" class="tool-btn print" id="rlxPrintBtn" onclick="window.rlxTool(\'print\')" title="طباعة التقرير أو الصفحة الحالية / حفظ PDF"><i class="fas fa-file-pdf"></i><span>طباعة PDF</span></button>' +
            '<button type="button" class="tool-btn backup" id="rlxBackupBtn" style="display:none" onclick="window.rlxTool(\'backup\')" title="تصدير كل بيانات النظام في ملف Excel (للمدير)"><i class="fas fa-database"></i><span>نسخ احتياطي</span></button>' +
            '</div>' +
            '<div class="user">' +
            '<div class="avatar" id="sidebarAvatar">م</div>' +
            '<div class="info">' +
            '<div class="name" id="sidebarUserName">جاري التحميل...</div>' +
            '<div class="role" id="sidebarUserRole">...</div>' +
            '</div>' +
            '<button class="logout" onclick="window.rlxLogout()" title="تسجيل الخروج"><i class="fas fa-arrow-right-from-bracket"></i></button>' +
            '</div>' +
            '</div>' +
            '</nav>';
    }

    function findMain() {
        for (var i = 0; i < MAIN_SELECTORS.length; i++) {
            var el = document.querySelector(MAIN_SELECTORS[i]);
            if (el) return el;
        }
        return null;
    }

    function injectSidebar() {
        // شيل أي قائمة جانبية قديمة موجودة في الصفحة قبل ما نحقن الجديدة
        var oldSidebar = document.getElementById('sidebar');
        if (oldSidebar) oldSidebar.parentNode.removeChild(oldSidebar);
        var oldOverlay = document.getElementById('sidebarOverlay');
        if (oldOverlay) oldOverlay.parentNode.removeChild(oldOverlay);
        document.querySelectorAll('.sidebar-overlay').forEach(function (n) { n.remove(); });

        var wrapper = document.createElement('div');
        wrapper.innerHTML = buildSidebarHtml();
        while (wrapper.firstChild) {
            document.body.insertBefore(wrapper.firstChild, document.body.firstChild);
        }

        keepMenuScroll();
        var mainEl = findMain();
        if (!mainEl) mainEl = document.body;
        mainEl.classList.add('rlx-pushed');
        // الهيدر/الشريط العلوي خارج الحاوية الرئيسية في بعض الصفحات: ندفعهم برضه عشان ما يختبوش تحت القائمة
        var extras = [];
        document.querySelectorAll('body > header, body > .swatch-stripe, body > .topbar, body > .top-bar').forEach(function (el) {
            if (el !== mainEl && !el.closest('#sidebar')) { el.classList.add('rlx-pushed'); extras.push(el); }
        });

        return { sidebar: document.getElementById('sidebar'), overlay: document.getElementById('sidebarOverlay'), main: mainEl, pushed: [mainEl].concat(extras) };
    }

    function wireToggle(refs) {
        var sidebar = refs.sidebar, overlay = refs.overlay, mainEl = refs.main, pushed = refs.pushed || [refs.main];
        var mobileOpen = false;

        function setHamburgerIcon(el, opened) {
            if (!el) return;
            var icon = el.querySelector('i');
            if (icon) icon.className = opened ? 'fas fa-xmark' : 'fas fa-bars';
        }

        function toggleSidebar() {
            if (window.innerWidth <= 768) {
                mobileOpen = !mobileOpen;
                sidebar.classList.toggle('open', mobileOpen);
                overlay.classList.toggle('active', mobileOpen);
                document.body.style.overflow = mobileOpen ? 'hidden' : '';
                OPEN_BTN_IDS.forEach(function (id) { setHamburgerIcon(document.getElementById(id), mobileOpen); });
            } else {
                setCollapsed(!sidebar.classList.contains('collapsed'), true);
            }
            syncHandle();
        }

        // طي/فتح القائمة على الديسكتوب (persist=true يحفظ اختيار المستخدم)
        function setCollapsed(collapsed, persist) {
            sidebar.classList.toggle('collapsed', collapsed);
            pushed.forEach(function (el) { if (el) el.classList.toggle('rlx-collapsed', collapsed); });
            if (persist) { try { localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0'); } catch (e) {} }
            syncHandle();
        }

        // v3.74: واجهة خارجية لطي القائمة مؤقتًا (بدون حفظ اختيار المستخدم) — تستخدمها صفحة أمر الإنتاج
        window.rlxSetSidebarCollapsed = function (collapsed) {
            if (window.innerWidth > 768) setCollapsed(!!collapsed, false);
        };

        function closeMobile() {
            if (window.innerWidth <= 768 && mobileOpen) toggleSidebar();
        }

        // نستبدل أي زر قديم بنسخة "نظيفة" منه (clone) عشان نشيل أي
        // مستمعات أحداث قديمة كانت متعلقة بمنطق القائمة الجانبية
        // القديم المختلف من صفحة لصفحة، من غير ما نأثر على باقي
        // خصائص أو تنسيق الزر نفسه.
        function rebind(id, handler) {
            var btn = document.getElementById(id);
            if (!btn) return;
            var clone = btn.cloneNode(true);
            btn.parentNode.replaceChild(clone, btn);
            clone.addEventListener('click', handler);
        }
        var rebound = false;
        OPEN_BTN_IDS.forEach(function (id) {
            if (document.getElementById(id)) rebound = true;
            rebind(id, toggleSidebar);
        });
        CLOSE_BTN_IDS.forEach(function (id) { rebind(id, closeMobile); });
        overlay.addEventListener('click', closeMobile);

        // مقبض الطي/الفتح: موجود في كل الصفحات (حتى اللي مفيهاش زر هامبرغر أو زرها مخفي على الديسكتوب).
        // بيلزق على حافة القائمة وهي مفتوحة، وعلى حافة الشاشة وهي مطوية.
        var handle = document.createElement('button');
        handle.id = 'rlxSidebarHandle';
        handle.type = 'button';
        handle.innerHTML = '<i class="fas fa-chevron-right"></i>';
        document.body.appendChild(handle);
        handle.addEventListener('click', toggleSidebar);
        function syncHandle() {
            var mobile = window.innerWidth <= 768;
            var collapsed = sidebar.classList.contains('collapsed');
            handle.classList.toggle('is-collapsed', collapsed && !mobile);
            handle.setAttribute('aria-label', (collapsed || mobile) ? 'فتح القائمة' : 'طي القائمة');
            handle.title = (collapsed || mobile) ? 'فتح القائمة' : 'طي القائمة';
            // على الموبايل: لو الصفحة فيها هامبرغر خاص بيها، أو القائمة مفتوحة، نخفي المقبض
            handle.style.display = (mobile && (rebound || mobileOpen)) ? 'none' : '';
        }
        window.addEventListener('resize', syncHandle);

        // الحالة الابتدائية على الديسكتوب: صفحات الخزينة تبدأ مطوية تلقائيًا،
        // وغيرها يرجع لآخر اختيار حفظه المستخدم.
        if (window.innerWidth > 768) {
            var pg = currentPage().toLowerCase();
            var startCollapsed = AUTO_COLLAPSE_PAGES.indexOf(pg) !== -1 || /^treasur/.test(pg);
            if (!startCollapsed) { try { startCollapsed = localStorage.getItem(COLLAPSE_KEY) === '1'; } catch (e) {} }
            document.documentElement.classList.add('rlx-no-anim');
            setCollapsed(startCollapsed, false);
            setTimeout(function () { document.documentElement.classList.remove('rlx-no-anim'); }, 60);
        }
        syncHandle();

        // شبكة أمان: لو أي عنصر تاني في الصفحة (زر بدون id، مثلاً)
        // بينده على toggleSidebar()/openSidebar()/closeSidebar() كدوال
        // عامة قديمة، نخليها كلها تتحول لنفس السلوك الموحّد الجديد.
        window.toggleSidebar = toggleSidebar;
        window.openSidebar = toggleSidebar;
        window.closeSidebar = closeMobile;
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') closeMobile();
        });
        window.addEventListener('resize', function () {
            if (window.innerWidth > 768 && mobileOpen) {
                sidebar.classList.remove('open');
                overlay.classList.remove('active');
                document.body.style.overflow = '';
                mobileOpen = false;
                OPEN_BTN_IDS.forEach(function (id) { setHamburgerIcon(document.getElementById(id), false); });
            }
        });

    }

    // -------------------------------------------------------------
    // تسجيل الخروج وتحميل بيانات المستخدم الحالي (نفس منطق index.html)
    // -------------------------------------------------------------
    function rlxLogout() {
        try {
            localStorage.removeItem('mgchem_session');
            sessionStorage.removeItem('mgchem_session');
            localStorage.removeItem('user');
            localStorage.removeItem('rollex_treasury_entries');
        } catch (e) {}
        window.location.href = 'index.html';
    }
    window.rlxLogout = rlxLogout;
    if (typeof window.logout !== 'function') window.logout = rlxLogout;

    // أدوات (طباعة PDF / نسخة احتياطية): الملف بيتحمّل عند أول استخدام بس
    var rlxToolsLoading = null;
    function rlxLoadTools() {
        if (window.rlxTools) return Promise.resolve();
        if (rlxToolsLoading) return rlxToolsLoading;
        rlxToolsLoading = new Promise(function (resolve, reject) {
            var sc = document.createElement('script');
            sc.src = 'rlx-tools.js';
            sc.onload = resolve;
            sc.onerror = function () { rlxToolsLoading = null; reject(new Error('تعذر تحميل أدوات النظام')); };
            document.head.appendChild(sc);
        });
        return rlxToolsLoading;
    }
    window.rlxTool = function (name) {
        rlxLoadTools().then(function () { if (window.rlxTools && window.rlxTools[name]) window.rlxTools[name](); })
            .catch(function (e) { alert(e.message); });
    };

    function setSidebarUser(userData) {
        if (!userData) return;
        var bk = document.getElementById('rlxBackupBtn');
        if (bk) bk.style.display = (userData.is_super_admin || userData.role === 'admin') ? '' : 'none';
        var displayName = userData.full_name || userData.email || 'مستخدم';
        var role = userData.is_super_admin ? 'مدير عام النظام' :
            (userData.role === 'admin' ? 'مدير' : (userData.role || 'موظف'));
        var firstChar = displayName.charAt(0) || 'م';

        var avatarEl = document.getElementById('sidebarAvatar');
        var nameEl = document.getElementById('sidebarUserName');
        var roleEl = document.getElementById('sidebarUserRole');
        if (avatarEl) avatarEl.textContent = firstChar;
        if (nameEl) nameEl.textContent = displayName;
        if (roleEl) roleEl.textContent = role;

        var headerAvatar = document.getElementById('headerAvatar');
        var headerName = document.getElementById('headerName');
        if (headerAvatar) headerAvatar.textContent = firstChar;
        if (headerName) headerName.innerHTML = displayName + '<small id="headerRole">' + role + '</small>';
    }

    async function loadSidebarUser() {
        try {
            var session = localStorage.getItem('mgchem_session') || sessionStorage.getItem('mgchem_session');
            if (!session) return;
            var parsed = JSON.parse(session);
            var token = parsed.access_token;
            if (!token || typeof SUPABASE_URL === 'undefined' || typeof SUPABASE_ANON_KEY === 'undefined') return;

            // لو الصفحة عندها بيانات مستخدم متخزّنة بالفعل من تحميل سابق، استخدمها فورًا
            if (parsed.user) setSidebarUser(parsed.user);

            // ✅ تقليل الـ Logs: لو معرف المستخدم موجود في الجلسة المحفوظة نستخدمه مباشرة
            // بدل استدعاء /auth/v1/user في كل تحميل صفحة (الاستدعاء يبقى فقط كاحتياط لو الـ id مش موجود).
            var userData = null;
            var userId = parsed.user && parsed.user.id;
            if (!userId) {
                var response = await fetch(SUPABASE_URL + '/auth/v1/user', {
                    headers: { 'apikey': SUPABASE_ANON_KEY, 'Authorization': 'Bearer ' + token }
                });
                if (!response.ok) return;
                userData = await response.json();
                userId = userData.id;
            }
            var userEmail = userData ? userData.email : (parsed.user && parsed.user.email);

            var profileResponse = await fetch(
                SUPABASE_URL + '/rest/v1/profiles?select=*&id=eq.' + userId,
                { headers: { 'apikey': SUPABASE_ANON_KEY, 'Authorization': 'Bearer ' + token } }
            );
            var profile = null;
            if (profileResponse.ok) {
                var profiles = await profileResponse.json();
                if (profiles && profiles.length > 0) profile = profiles[0];
            }

            var finalUserData = {
                id: userId,
                email: userEmail,
                full_name: profile ? profile.name : userEmail,
                role: profile ? profile.role : 'موظف',
                company_id: profile ? profile.company_id : null,
                is_super_admin: profile ? !!profile.is_super_admin : false
            };
            // ✅ نعيد قراءة الجلسة قبل الكتابة، عشان ما نكتبش توكنات قديمة فوق توكنات اتجددت أثناء الطلبات
            var latestSession = parsed;
            try {
                var latestRaw = localStorage.getItem('mgchem_session');
                if (latestRaw) latestSession = JSON.parse(latestRaw) || parsed;
            } catch (e) { latestSession = parsed; }
            latestSession.user = finalUserData;
            localStorage.setItem('mgchem_session', JSON.stringify(latestSession));
            setSidebarUser(finalUserData);
        } catch (e) {
            console.warn('تعذّر تحميل بيانات المستخدم للقائمة الجانبية:', e);
        }
    }


    // ============================================================
    // تجاوب الجداول مع الموبايل: كل جدول يتحرك أفقيًا في غلاف بدل ما أعمدته تتزنق.
    // بيشتغل على الموبايل فقط (≤768px) فمابيغيّرش الديسكتوب. الجداول المخفية للطباعة بتتخطى.
    // ============================================================
    var RLX_MOBILE_MAX = 768;
    var RLX_COL_PX = 104;

    function rlxIsMobile() { return window.innerWidth <= RLX_MOBILE_MAX; }

    function rlxColCount(t) {
        var row = t.querySelector('thead tr') || t.querySelector('tr');
        if (!row) return 0;
        var n = 0;
        Array.prototype.forEach.call(row.children, function(c) {
            if (getComputedStyle(c).display === 'none') return;   // الأعمدة المخفية على الموبايل ما تتعدّش
            n += parseInt(c.getAttribute('colspan') || '1', 10) || 1;
        });
        return n;
    }

    function rlxProcessTable(t) {
        if (t.closest('.print-wrapper, #pdfHiddenWrapper, .print-area, .sidebar, [data-rlx-skip]') || t.parentElement && t.parentElement.closest('td, th')) return;
        var cols = rlxColCount(t);
        if (cols < 3) return;

        // لو مفيش حاوية بتمرّر أفقيًا حوالين الجدول: نلفّه في غلاف
        var scroller = null, p = t.parentElement;
        while (p && p !== document.body) {
            var ox = getComputedStyle(p).overflowX;
            if (ox === 'auto' || ox === 'scroll') { scroller = p; break; }
            p = p.parentElement;
        }
        if (!scroller) {
            var wrap = document.createElement('div');
            wrap.className = 'rlx-table-wrap';
            t.parentNode.insertBefore(wrap, t);
            wrap.appendChild(t);
        }
        // أقل عرض معقول للجدول: عدد الأعمدة × 104px (ما نصغّرش جدول أصلاً عنده min-width أكبر)
        var need = cols * RLX_COL_PX;
        var cur = parseFloat(getComputedStyle(t).minWidth) || 0;
        if (need > cur) { t.style.minWidth = need + 'px'; t.setAttribute('data-rlx-mw', '1'); }
    }

    function rlxProcessAllTables(root) {
        if (!rlxIsMobile()) return;
        Array.prototype.forEach.call((root || document).querySelectorAll('table'), rlxProcessTable);
    }

    function rlxClearTableMinWidths() {
        Array.prototype.forEach.call(document.querySelectorAll('table[data-rlx-mw]'), function(t) {
            t.style.minWidth = ''; t.removeAttribute('data-rlx-mw');
        });
    }

    function wireResponsiveTables() {
        rlxProcessAllTables();
        var timer = null, wasMobile = rlxIsMobile();
        window.addEventListener('resize', function() {
            clearTimeout(timer);
            timer = setTimeout(function() {
                var m = rlxIsMobile();
                if (m) rlxProcessAllTables(); else if (wasMobile) rlxClearTableMinWidths();
                wasMobile = m;
            }, 200);
        });
        // جداول بتتضاف ديناميكيًا (نوافذ، كشوف حساب...)
        if (window.MutationObserver) {
            var pending = false;
            new MutationObserver(function(muts) {
                if (!rlxIsMobile() || pending) return;
                var hasTable = muts.some(function(m) {
                    return Array.prototype.some.call(m.addedNodes, function(n) {
                        return n.nodeType === 1 && (n.tagName === 'TABLE' || (n.querySelector && n.querySelector('table')));
                    });
                });
                if (!hasTable) return;
                pending = true;
                setTimeout(function() { pending = false; rlxProcessAllTables(); }, 120);
            }).observe(document.body, { childList: true, subtree: true });
        }
    }

    function init() {
        var refs = injectSidebar();
        wireToggle(refs);
        wireMenu();
        loadSidebarUser();
        wireResponsiveTables();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();

// إخفاء روابط الأقسام غير المسموحة (للعرض فقط، الحماية الفعلية في الصفحات وقاعدة البيانات)
(function () {
    var PAGE_MODULE = {"material-prices": "materials", "invoice-costs": "production", "formulation-variants": "products", "payroll": "payroll", "add-invoice": "sales", "assets-accounting": "fixed_assets", "assets-count": "fixed_assets", "attendance": "employees", "backups": "_admin", "client-products": "sales", "clients": "clients", "clients-activity-summary": "clients", "clients-aging": "clients", "collections": "treasury", "cost-of-sales": "production", "daily-report": "treasury", "daily-reports": "treasury", "discounts": "sales", "employee-reports": "employees", "employees": "employees", "filling-orders": "production", "financial-position": "financial_position", "finished-goods-stock": "products", "fixed-assets": "fixed_assets", "formulation-coverage": "products", "formulations": "products", "general-tab-report": "treasury", "general-tabs-reports": "treasury", "invoice-product-swap": "sales", "invoice-summary": "sales", "loans": "loans", "materials": "materials", "packaging-materials": "products", "packaging-stock": "materials", "partners": "_admin", "product-sales": "sales", "production-orders": "production", "production-reports": "production", "products": "products", "products-without-formulas": "sales", "purchase-returns": "purchases", "purchases": "purchases", "raw-material-stock": "materials", "returns": "sales", "returns-list": "sales", "sales": "sales", "semi-finished-products": "products", "settings": "settings", "settlements": "sales", "statement": "clients", "stocktake": "products", "stocktake-compare": "materials", "suppliers": "suppliers", "tabs-settings": "settings", "treasuries": "treasury", "treasury-tabs-summary": "treasury", "users": "_admin", "warehouse-transfer": "products", "warehouses": "products"};
    async function apply() {
        if (!window.getCurrentUserProfile) return;
        var me = await getCurrentUserProfile();
        if (!me || me.is_super_admin || me.role === 'admin') return;
        var r = await fetch(SUPABASE_URL + '/rest/v1/user_permissions?select=module,can_view&user_id=eq.' + me.id,
            { headers: { apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + getToken() } });
        if (!r.ok) return;
        var allowed = {};
        (await r.json()).forEach(function (p) { if (p.can_view) allowed[p.module] = true; });
        function hide() {
            document.querySelectorAll('a[href]').forEach(function (a) {
                var page = (a.getAttribute('href') || '').split(/[?#]/)[0].replace(/^.*\//, '').replace('.html', '');
                if (PAGE_MODULE[page] && !allowed[PAGE_MODULE[page]] && a.closest('aside, nav, .sidebar')) a.style.display = 'none';
            });
        }
        hide();
        new MutationObserver(hide).observe(document.body, { childList: true, subtree: true });
    }
    if (document.readyState === 'complete') apply(); else window.addEventListener('load', apply);
})();

// صفحات الفواتير تفتح والقائمة مطوية لتوسيع الشاشة
window.addEventListener('load', function () {
    if (/\/(add-invoice|returns|purchases|purchase-returns)(\.html)?$/.test(location.pathname)) {
        setTimeout(function () { if (window.rlxSetSidebarCollapsed) window.rlxSetSidebarCollapsed(true); }, 50);
    }
});
