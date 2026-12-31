/* ================================================================
   client-ledger.js — حساب أرصدة العملاء من الحركات الفعلية
   نفس قواعد «ميزان العملاء» (clients-trial-balance.html) و«كشف حساب العميل» (statement.html):
     مدين  = فواتير البيع (+الناولون) + حركات client_transactions الموجبة + رد التحصيل (من الخزينة)
     دائن  = المرتجعات + حركات client_transactions السالبة + التحصيلات (من الخزينة)
     الرصيد = الافتتاحي + مدين − دائن   (موجب = عليه / سالب = له)
   بيتحمّل بعد supabase-client.js. الاستخدام:
     var res = await RlxClientLedger.load(clients);   // res.byId[clientId] = { opening, sales, returns, collections, refunds, adjDebit, adjCredit, debit, credit, balance }
   ملاحظة: الأعمدة المخزّنة في جدول clients (total_sales / collections / due_balance) غير موثوقة، فالعرض لازم يعتمد على الحساب ده.
   ================================================================ */
(function() {
    var TAB_COLLECTIONS = 'تحصيلات_العملاء';
    var TAB_REFUNDS = 'رد_تحصيل-عميل';

    function num(v) { var n = parseFloat(v); return isNaN(n) ? 0 : n; }
    function normName(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().toLowerCase(); }
    function clean0(n) { return Math.abs(n) < 0.005 ? 0 : n; }

    // جلب كل صفوف جدول (بالصفحات) مع تحديد الأعمدة وفلتر اختياري
    async function fetchAll(table, select, extraQuery) {
        var token = getToken();
        var out = [], offset = 0;
        while (true) {
            var url = SUPABASE_URL + '/rest/v1/' + table + '?select=' + select + (extraQuery ? '&' + extraQuery : '') +
                '&order=id.asc&limit=1000&offset=' + offset;
            var res = await fetch(url, { headers: { apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + token } });
            if (!res.ok) throw new Error('تعذر تحميل ' + table);
            var rows = await res.json();
            out = out.concat(rows);
            if (rows.length < 1000) break;
            offset += 1000;
        }
        return out;
    }

    async function load(clients) {
        var tabsFilter = 'general_tab=in.(' + TAB_COLLECTIONS + ',' + TAB_REFUNDS + ')';
        var res = await Promise.all([
            fetchAll('sales_invoices', 'client_id,total_amount,delivery_fee,deleted_at'),
            fetchAll('return_invoices', 'client_id,total_return_value'),
            fetchAll('client_transactions', 'client_id,type,effect_amount'),
            fetchAll('treasury_transactions', 'general_tab,private_tab,private_tab_id,amount,deleted_at', tabsFilter),
            fetchAll('private_tabs', 'id,source_table,source_id')
        ]);
        var invoices = res[0].filter(function(r) { return !r.deleted_at; });
        var returns = res[1], clientTx = res[2];
        var treasury = res[3].filter(function(r) { return !r.deleted_at; });
        var tabs = res[4];

        var byId = {}, nameCount = {}, byName = {}, privTabs = {};
        clients.forEach(function(c) {
            byId[c.id] = { opening: num(c.opening_balance), sales: 0, returns: 0, collections: 0, refunds: 0, adjDebit: 0, adjCredit: 0 };
            var k = normName(c.name); if (k) nameCount[k] = (nameCount[k] || 0) + 1;
        });
        clients.forEach(function(c) { var k = normName(c.name); if (k && nameCount[k] === 1) byName[k] = c.id; });
        tabs.forEach(function(t) { privTabs[t.id] = t; });

        invoices.forEach(function(inv) {
            var L = byId[inv.client_id]; if (L) L.sales += num(inv.total_amount) + num(inv.delivery_fee);
        });
        returns.forEach(function(r) {
            var L = byId[r.client_id]; if (L) L.returns += num(r.total_return_value);
        });
        clientTx.forEach(function(t) {
            if (t.type === 'collection_return') return;           // رد التحصيل بييجي من الخزينة فقط
            var L = byId[t.client_id]; if (!L) return;
            var eff = num(t.effect_amount);
            if (eff > 0) L.adjDebit += eff; else if (eff < 0) L.adjCredit += -eff;
        });

        var unlinked = 0;
        treasury.forEach(function(t) {
            var isCol = t.general_tab === TAB_COLLECTIONS, isRef = t.general_tab === TAB_REFUNDS;
            if (!isCol && !isRef) return;
            var amt = num(t.amount); if (!amt) return;
            var id = null;
            var pt = t.private_tab_id ? privTabs[t.private_tab_id] : null;
            if (pt && pt.source_table === 'clients' && pt.source_id && byId[pt.source_id]) id = pt.source_id;
            else { var cid = byName[normName(t.private_tab)]; if (cid && byId[cid]) id = cid; }
            if (!id) { unlinked++; return; }
            if (isCol) { if (amt > 0) byId[id].collections += amt; }
            else byId[id].refunds += Math.abs(amt);
        });

        Object.keys(byId).forEach(function(id) {
            var L = byId[id];
            L.debit = L.sales + L.adjDebit + L.refunds;
            L.credit = L.returns + L.adjCredit + L.collections;
            L.balance = clean0(L.opening + L.debit - L.credit);
        });
        return { byId: byId, unlinked: unlinked };
    }

    window.RlxClientLedger = { load: load };
})();
