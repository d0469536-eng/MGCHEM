// ============================================================
// daily-report-core.js — الطبقة المشتركة للتقرير اليومي للمصنع
// تُستخدم في: daily-report.html (تقرير يوم واحد) و daily-reports.html (فهرس كل التقارير)
// تعتمد على supabase-client.js (getToken, getCompanyId, SUPABASE_URL, SUPABASE_ANON_KEY)
// ============================================================

// ---------- أدوات التاريخ (بتوقيت جهاز المستخدم = توقيت مصر) ----------
function drYmd(d) {
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
}
function drToday() { return drYmd(new Date()); }
function drDayStartISO(ymd) { return new Date(ymd + 'T00:00:00').toISOString(); }
function drNextDayStartISO(ymd) {
    var d = new Date(ymd + 'T00:00:00'); d.setDate(d.getDate() + 1); return d.toISOString();
}
function drArabicDate(ymd) {
    return new Date(ymd + 'T12:00:00').toLocaleDateString('ar-EG-u-nu-latn', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}
function drNum(n, digits) {
    var v = parseFloat(n);
    if (isNaN(v)) v = 0;
    return v.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: digits === undefined ? 2 : digits });
}
function drEsc(s) {
    return String(s === null || s === undefined ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ---------- جلب البيانات (REST مباشر بتوكن المستخدم، مع ترقيم صفحات) ----------
// filters: مصفوفة نصوص PostgREST جاهزة مثل 'invoice_date=eq.2026-10-04'
// يرجّع [] عند الفشل (جدول ناقص/صلاحية) ويسجّل الخطأ بدل ما يكسر الصفحة كلها.
async function drFetch(table, select, filters, order) {
    var token = getToken();
    var companyId = await getCompanyId();
    if (!token || !companyId) return [];
    var base = SUPABASE_URL + '/rest/v1/' + table + '?select=' + encodeURIComponent(select || '*') +
        '&company_id=eq.' + encodeURIComponent(companyId);
    (filters || []).forEach(function (f) { base += '&' + f; });
    base += '&order=' + (order || 'created_at.asc');
    // ✅ ترتيب ثانوي ثابت بالـid (الاستيراد الجماعي بيدّي نفس created_at لآلاف الصفوف)
    if (!/(^|,)id\./.test(order || '')) base += ',id.asc';
    var out = [], offset = 0, size = 1000;
    try {
        while (true) {
            var res = await fetch(base + '&limit=' + size + '&offset=' + offset, {
                headers: { 'apikey': SUPABASE_ANON_KEY, 'Authorization': 'Bearer ' + token }
            });
            if (!res.ok) {
                var e = await res.json().catch(function () { return {}; });
                console.warn('⚠️ daily-report: تعذّر جلب ' + table + ': ' + (e.message || res.status));
                return out;
            }
            var page = await res.json();
            out = out.concat(page);
            if (page.length < size) break;
            offset += size;
        }
    } catch (err) {
        console.warn('⚠️ daily-report: خطأ شبكة في ' + table, err);
    }
    return out;
}

// حركات المخازن الناتجة عن أوامر الإنتاج لا تُعرض في التقرير اليومي (يكفي ذكر الأوامر المنفَّذة المؤرشفة)
function drIsProdMov(r) {
    var n = String((r && r.notes) || '');
    return /^(صرف لأمر إنتاج|تعديل أمر إنتاج|إرجاع بسبب حذف أمر إنتاج|خصم بسبب حذف أمر إنتاج|إنتاج - أمر إنتاج)/.test(n);
}

// ---------- جلب تقرير يوم كامل ----------
async function drLoadDay(ymd) {
    var nd = drNextDayStartISO(ymd), st = drDayStartISO(ymd);
    var notDel = 'deleted_at=is.null';
    var txFilters = ['date=gte.' + encodeURIComponent(st), 'date=lt.' + encodeURIComponent(nd), notDel];

    var r = await Promise.all([
        drFetch('treasury_transactions', '*', txFilters, 'date.asc'),
        drFetch('treasuries', 'id,name,type', [notDel], 'name.asc'),
        drFetch('sales_invoices', '*', ['invoice_date=eq.' + ymd, notDel], 'created_at.asc'),
        drFetch('return_invoices', '*', ['return_date=eq.' + ymd], 'created_at.asc'),
        drFetch('client_payments', '*', ['payment_date=eq.' + ymd, notDel], 'created_at.asc'),
        drFetch('purchase_invoices', '*', ['invoice_date=eq.' + ymd, notDel], 'created_at.asc'),
        drFetch('production_orders', '*', ['production_date=eq.' + ymd, notDel, 'archived_at=not.is.null'], 'created_at.asc'),   // المنفَّذة فعلًا = المؤرشفة فقط
        drFetch('filling_orders', '*', ['filling_date=eq.' + ymd], 'created_at.asc'),
        drFetch('raw_material_movements', '*', ['movement_date=eq.' + ymd, notDel], 'created_at.asc'),
        drFetch('finished_goods_movements', '*', ['movement_date=eq.' + ymd, notDel], 'created_at.asc'),
        drFetch('semi_finished_movements', '*', ['movement_date=eq.' + ymd], 'created_at.asc'),
        drFetch('inventory_movements', '*', ['movement_date=eq.' + ymd, notDel], 'created_at.asc'),
        drFetch('employee_attendance', '*', ['attendance_date=eq.' + ymd, notDel], 'employee_name.asc'),
        drFetch('warehouses', 'id,name', [notDel], 'name.asc')
    ]);

    var d = {
        date: ymd,
        treasuryTx: r[0], treasuries: r[1], sales: r[2], returns: r[3], collections: r[4],
        purchases: r[5], production: r[6], filling: r[7], rawMov: r[8], finMov: r[9],
        semiMov: r[10], invMov: r[11], attendance: r[12], warehouses: r[13]
    };
    d.rawMov = d.rawMov.filter(function (x) { return !drIsProdMov(x); });
    d.finMov = d.finMov.filter(function (x) { return !drIsProdMov(x); });

    // بنود المشتريات
    d.purchaseItems = [];
    if (d.purchases.length) {
        var ids = d.purchases.map(function (p) { return p.id; }).join(',');
        d.purchaseItems = await drFetch('purchase_invoice_items', '*', ['invoice_id=in.(' + ids + ')', notDel], 'created_at.asc');
    }
    // بنود أوامر الإنتاج
    d.productionItems = [];
    if (d.production.length) {
        var pids = d.production.map(function (p) { return p.id; }).join(',');
        d.productionItems = await drFetch('production_order_items', '*', ['production_order_id=in.(' + pids + ')'], 'created_at.asc');
    }
    return d;
}

// ---------- ملخص رقمي ليوم (يُستخدم في الكروت وفي فهرس التقارير) ----------
function drSummarize(d) {
    var s = { inflow: 0, outflow: 0, transfers: 0, txCount: d.treasuryTx.length };
    d.treasuryTx.forEach(function (t) {
        var a = parseFloat(t.amount) || 0;
        if (t.type === 'transfer_in' || t.type === 'transfer_out') { s.transfers++; return; }
        if (t.type === 'opening') return;
        if (a >= 0) s.inflow += a; else s.outflow += Math.abs(a);
    });
    s.net = s.inflow - s.outflow;
    s.salesCount = d.sales.length;
    s.salesTotal = d.sales.reduce(function (a, x) { return a + (parseFloat(x.total_amount) || 0); }, 0);
    s.returnsCount = d.returns.length;
    s.returnsTotal = d.returns.reduce(function (a, x) { return a + (parseFloat(x.total_return_value) || 0); }, 0);
    s.collectionsCount = d.collections.length;
    s.collectionsTotal = d.collections.reduce(function (a, x) { return a + (parseFloat(x.amount) || 0); }, 0);
    s.purchasesCount = d.purchases.length;
    s.purchasesTotal = d.purchases.reduce(function (a, x) { return a + (parseFloat(x.total_amount) || 0); }, 0);
    s.productionCount = d.production.length;
    s.productionQty = d.production.reduce(function (a, x) { return a + (parseFloat(x.quantity_produced) || 0); }, 0);
    s.fillingCount = d.filling.length;
    s.warehouseCount = d.rawMov.length + d.finMov.length + d.semiMov.length + d.invMov.length;
    s.attendanceCount = d.attendance.length;
    s.present = d.attendance.filter(function (a) { return a.status === 'حاضر' || a.status === 'متأخر'; }).length;
    s.absent = d.attendance.filter(function (a) { return a.status === 'غائب'; }).length;
    return s;
}

// ---------- فهرس الأيام (لصفحة كل التقارير): يجلب أعمدة التاريخ فقط ----------
// يرجّع { 'YYYY-MM-DD': {tx, sales, ...} } للأيام التي فيها أي نشاط ضمن [from, to]
async function drLoadIndex(fromYmd, toYmd) {
    var notDel = 'deleted_at=is.null';
    var st = drDayStartISO(fromYmd), en = drNextDayStartISO(toYmd);
    function rng(col) { return [col + '=gte.' + fromYmd, col + '=lte.' + toYmd]; }

    var spec = [
        ['tx', 'treasury_transactions', 'date,amount,type', ['date=gte.' + encodeURIComponent(st), 'date=lt.' + encodeURIComponent(en), notDel], 'date'],
        ['sales', 'sales_invoices', 'invoice_date,total_amount', rng('invoice_date').concat([notDel]), 'invoice_date'],
        ['returns', 'return_invoices', 'return_date,total_return_value', rng('return_date'), 'return_date'],
        ['collections', 'client_payments', 'payment_date,amount', rng('payment_date').concat([notDel]), 'payment_date'],
        ['purchases', 'purchase_invoices', 'invoice_date,total_amount', rng('invoice_date').concat([notDel]), 'invoice_date'],
        ['production', 'production_orders', 'production_date', rng('production_date').concat([notDel, 'archived_at=not.is.null']), 'production_date'],
        ['filling', 'filling_orders', 'filling_date', rng('filling_date'), 'filling_date'],
        ['raw', 'raw_material_movements', 'movement_date,notes', rng('movement_date').concat([notDel]), 'movement_date'],
        ['fin', 'finished_goods_movements', 'movement_date,notes', rng('movement_date').concat([notDel]), 'movement_date'],
        ['semi', 'semi_finished_movements', 'movement_date', rng('movement_date'), 'movement_date'],
        ['inv', 'inventory_movements', 'movement_date', rng('movement_date').concat([notDel]), 'movement_date'],
        ['att', 'employee_attendance', 'attendance_date,status', rng('attendance_date').concat([notDel]), 'attendance_date']
    ];
    var results = await Promise.all(spec.map(function (s) {
        return drFetch(s[1], s[2], s[3], s[4] + '.asc');
    }));

    var days = {};
    function bucket(ymd) {
        if (!days[ymd]) days[ymd] = { tx: 0, inflow: 0, outflow: 0, sales: 0, salesTotal: 0, returns: 0, collections: 0, collectionsTotal: 0,
            purchases: 0, purchasesTotal: 0, production: 0, filling: 0, warehouse: 0, att: 0, present: 0 };
        return days[ymd];
    }
    spec.forEach(function (s, i) {
        var key = s[0], dateCol = s[4];
        results[i].forEach(function (row) {
            var ymd = key === 'tx' ? drYmd(new Date(row.date)) : row[dateCol];
            if (!ymd || ymd < fromYmd || ymd > toYmd) return;
            if ((key === 'raw' || key === 'fin') && drIsProdMov(row)) return;
            var b = bucket(ymd);
            if (key === 'tx') {
                b.tx++;
                var a = parseFloat(row.amount) || 0;
                if (row.type !== 'transfer_in' && row.type !== 'transfer_out' && row.type !== 'opening') {
                    if (a >= 0) b.inflow += a; else b.outflow += Math.abs(a);
                }
            }
            else if (key === 'sales') { b.sales++; b.salesTotal += parseFloat(row.total_amount) || 0; }
            else if (key === 'returns') b.returns++;
            else if (key === 'collections') { b.collections++; b.collectionsTotal += parseFloat(row.amount) || 0; }
            else if (key === 'purchases') { b.purchases++; b.purchasesTotal += parseFloat(row.total_amount) || 0; }
            else if (key === 'production') b.production++;
            else if (key === 'filling') b.filling++;
            else if (key === 'att') { b.att++; if (row.status === 'حاضر' || row.status === 'متأخر') b.present++; }
            else b.warehouse++; // raw / fin / semi / inv
        });
    });
    return days;
}
