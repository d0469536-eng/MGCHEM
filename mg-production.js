// التركيبات وأوامر الإنتاج: تصميم ROLLEX وبيانات MGCHEM
(function() {
    var PAGE = document.body.dataset.page, records = [], waiting = [], items = [], recipes = [], orders = [], moves = [], whs = [], companyId, busy = false;
    var $ = function(i) { return document.getElementById(i); };
    var esc = function(v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
    var fmt = function(n) { return (Math.round((Number(n) || 0) * 1000) / 1000).toLocaleString('en-US', { maximumFractionDigits: 3 }); };
    var item = function(id) { return items.find(function(i) { return i.id === id; }) || { name: '؟', code: '', unit: '' }; };
    var today = function() { return new Date().toLocaleDateString('en-CA'); };
    var STATUS = { quarantine: 'تحت الفحص', released: 'مقبول', rejected: 'مرفوض' };
    function toast(msg, bad) {
        var d = document.createElement('div');
        d.textContent = msg;
        d.style.cssText = 'position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:9999;padding:12px 18px;border-radius:10px;font-weight:800;color:#fff;max-width:90vw;background:' + (bad ? '#ad3f30' : '#1e7856');
        document.body.appendChild(d);
        setTimeout(function() { d.remove(); }, 5000);
    }
    function groups() {
        var g = {};
        recipes.forEach(function(l) { (g[l.product_id + '|' + l.version] = g[l.product_id + '|' + l.version] || []).push(l); });
        return g;
    }
    function options(list, first) {
        return '<option value="">' + first + '</option>' + list.map(function(x) { return '<option value="' + esc(x[0]) + '">' + esc(x[1]) + '</option>'; }).join('');
    }
    // نفس حساب save_production: يستبعد الحجر والمرتجعات والمنتهي
    function available(id, date) {
        var lots = {};
        moves.forEach(function(m) {
            var w = whs.find(function(x) { return x.id === m.warehouse_id; });
            if (m.item_id !== id || !w || w.kind === 'quarantine' || w.kind === 'returns') return;
            var k = m.warehouse_id + '|' + m.lot_no + '|' + m.expiry_date;
            lots[k] = lots[k] || { q: 0, e: m.expiry_date };
            lots[k].q += (m.move_type === 'out' ? -1 : 1) * Number(m.quantity);
        });
        return Object.keys(lots).reduce(function(t, k) { var l = lots[k]; return l.q > 0 && (!l.e || l.e >= date) ? t + l.q : t; }, 0);
    }
    function card(code, badge, ok, title, sub, kpis, body) {
        return '<div class="frm-card"><div class="frm-head"><div class="frm-head-top"><span class="frm-code">' + esc(code) + '</span><span class="frm-status ' + (ok ? 'on' : 'off') + '">' + esc(badge) + '</span></div>' +
            '<div class="frm-title">' + esc(title) + '</div><div class="frm-sub">' + esc(sub) + '</div></div><div class="frm-kpis">' +
            kpis.map(function(k) { return '<div class="frm-kpi"><small>' + k[0] + '</small><b>' + esc(k[1]) + '</b></div>'; }).join('') + '</div>' + body + '</div>';
    }
    function render() {
        var q = $('frmSearch').value.trim().toLowerCase(), cards = [], g = groups();
        if (PAGE === 'recipes') {
            var cost = {};
            moves.slice().sort(function(a, b) { return String(a.created_at).localeCompare(b.created_at); })
                .forEach(function(m) { if (m.move_type !== 'out' && m.unit_cost > 0) cost[m.item_id] = Number(m.unit_cost); });
            Object.keys(g).forEach(function(k) {
                var lines = g[k], p = item(lines[0].product_id), total = 0, missing = 0;
                var rows = lines.map(function(l) {
                    var c = item(l.component_id);
                    if (cost[c.id]) total += l.quantity * (1 + l.waste_pct / 100) * cost[c.id]; else missing++;
                    return '<tr><td>' + esc(c.name) + (l.is_estimate ? ' (تقديري)' : '') + '</td><td>' + fmt(l.quantity) + ' ' + esc(c.unit) + '</td><td>' + fmt(l.waste_pct) + '%</td></tr>';
                }).join('');
                if (q && (p.code + ' ' + p.name + ' ' + lines.map(function(l) { return item(l.component_id).name; }).join(' ')).toLowerCase().indexOf(q) < 0) return;
                cards.push(card(p.code, lines[0].version, true, p.name, 'حجم الدفعة ' + fmt(lines[0].batch_size) + ' ' + p.unit,
                    [['الخامات', lines.length], ['تكلفة الدفعة (ليرة)', fmt(total)], ['ناقص تكلفة', missing]],
                    '<table class="items-mini"><thead><tr><th>الخامة</th><th>الكمية</th><th>الهدر</th></tr></thead><tbody>' + rows + '</tbody></table>' +
                    '<div class="mg-acts"><button class="btn primary" data-copy="' + esc(k) + '">إصدار جديد</button><button class="btn danger" data-del="' + esc(k) + '">حذف</button></div>'));
            });
            var made = items.filter(function(i) { return i.item_type === 'finished' || i.item_type === 'semi'; });
            $('totalCount').textContent = Object.keys(g).length;
            $('noFormulationCount').textContent = made.filter(function(i) { return !recipes.some(function(l) { return l.product_id === i.id; }); }).length;
        } else if (PAGE === 'quality') {
            var qw = (whs.find(function(w) { return w.kind === 'quarantine'; }) || {}).id, lots = {};
            moves.forEach(function(m) {
                if (m.warehouse_id !== qw) return;
                var k = [m.item_id, m.lot_no, m.expiry_date].join('|');
                lots[k] = lots[k] || { item_id: m.item_id, lot_no: m.lot_no, expiry_date: m.expiry_date, q: 0 };
                lots[k].q += (m.move_type === 'out' ? -1 : 1) * Number(m.quantity);
            });
            waiting = Object.keys(lots).map(function(k) { return lots[k]; }).filter(function(l) { return l.q > 0.0005; });
            waiting.forEach(function(l, n) {
                var p = item(l.item_id);
                if (q && (p.name + ' ' + l.lot_no).toLowerCase().indexOf(q) < 0) return;
                cards.push(card(p.code, 'تحت الفحص', false, p.name, 'دفعة ' + (l.lot_no || '—'), [['الكمية', fmt(l.q) + ' ' + p.unit], ['الانتهاء', l.expiry_date || '—'], ['النتيجة', '—']],
                    '<div class="mg-acts"><button class="btn primary" data-check="' + n + '">تسجيل الفحص</button></div>'));
            });
            records.forEach(function(r) {
                var p = item(r.item_id);
                if (q && (p.name + ' ' + r.lot_no).toLowerCase().indexOf(q) < 0) return;
                var tests = Object.keys(r.tests || {}).filter(function(k) { return r.tests[k]; }).map(function(k) { return '<tr><td>' + esc(TESTS[k] || k) + '</td><td>' + esc(r.tests[k]) + '</td></tr>'; }).join('');
                cards.push(card(p.code, r.accepted ? 'مقبول' : 'مرفوض', r.accepted, p.name, String(r.created_at).slice(0, 10) + ' — دفعة ' + r.lot_no,
                    [['الكمية', fmt(r.quantity) + ' ' + p.unit], ['الفاحص', r.inspector || '—'], ['النتيجة', r.accepted ? 'قبول' : 'رفض']], '<table class="items-mini"><tbody>' + tests + '</tbody></table>'));
            });
            $('totalCount').textContent = waiting.length;
            $('noFormulationCount').textContent = records.length;
        } else {
            orders.slice().sort(function(a, b) { return String(b.order_no).localeCompare(a.order_no); }).forEach(function(o) {
                var p = item(o.product_id);
                if (q && (o.order_no + ' ' + o.lot_no + ' ' + p.name).toLowerCase().indexOf(q) < 0) return;
                cards.push(card(o.order_no, STATUS[o.status] || o.status, o.status !== 'rejected', p.name, o.order_date + ' — دفعة ' + o.lot_no + ' — ' + o.version,
                    [['الكمية', fmt(o.output_qty) + ' ' + p.unit], ['تكلفة الخامات', fmt(o.material_cost)], ['تكلفة الوحدة', fmt(o.material_cost / o.output_qty)]],
                    '<div class="mg-acts">' + (o.status === 'quarantine' ? '<a class="btn primary" href="quality.html">فحص الجودة</a>' : '') + '<a class="btn" href="app.html#production">الهالك والدورات</a></div>'));
            });
            $('totalCount').textContent = orders.length;
            $('noFormulationCount').textContent = orders.filter(function(o) { return o.status === 'quarantine'; }).length;
        }
        $('frmShownCount').textContent = cards.length;
        $('entriesBody').innerHTML = cards.join('') || '<div class="frm-state">لا توجد بيانات</div>';
    }
    async function load() {
        try {
            var sb = getSupabaseClient(), r = await Promise.all([mgAll('items'), sb.from('recipe_lines').select('*'), mgAll('stock_movements'), sb.from('warehouses').select('*'),
                PAGE === 'quality' ? [] : mgAll('production_orders'),
                PAGE === 'quality' ? sb.from('qc_records').select('*').order('created_at', { ascending: false }) : { data: [] }]);
            if (r[1].error || r[3].error || r[5].error) throw (r[1].error || r[3].error || r[5].error);
            records = r[5].data;
            items = r[0]; recipes = r[1].data; moves = r[2]; whs = r[3].data; orders = r[4];
            render();
        } catch (e) { $('entriesBody').innerHTML = '<div class="frm-state">تعذر التحميل: ' + esc(e.message) + '</div>'; }
    }
    async function run(fn, ok) {
        if (busy) return;
        busy = true;
        try { var r = await fn(); if (r.error) throw r.error; $('mgModal').classList.remove('active'); toast(ok); await load(); }
        catch (e) { toast(e.message, true); }
        busy = false;
    }
    function addLine(l) {
        var tr = document.createElement('tr');
        tr.innerHTML = '<td><select class="c">' + options(items.filter(function(i) { return i.item_type !== 'finished'; }).map(function(i) { return [i.id, i.code + ' — ' + i.name]; }), 'اختر الخامة') +
            '</select></td><td><input class="q" type="number" min="0" step="any" placeholder="الكمية"></td><td><input class="w" type="number" min="0" step="any" placeholder="هدر %"></td><td><button type="button" class="btn danger">✕</button></td>';
        if (l) { tr.querySelector('.c').value = l.component_id; tr.querySelector('.q').value = l.quantity; tr.querySelector('.w').value = l.waste_pct; }
        tr.querySelector('button').onclick = function() { tr.remove(); };
        $('lines').appendChild(tr);
    }
    var TESTS = { brix: 'Brix', ph: 'pH', past: 'البسترة', micro: 'الميكروبي', dim: 'أبعاد العبوة', note: 'ملاحظات' };
    var checking = null;
    function openModal(from) {
        $('mgForm').reset();
        if (PAGE === 'quality') {
            checking = waiting[from];
            $('lotName').textContent = item(checking.item_id).name + ' — دفعة ' + (checking.lot_no || '—');
            $('mgModal').classList.add('active');
            return;
        }
        if (PAGE === 'recipes') {
            var src = from ? groups()[from] : null;
            $('product').innerHTML = options(items.filter(function(i) { return i.item_type === 'finished' || i.item_type === 'semi'; }).map(function(i) { return [i.id, i.code + ' — ' + i.name]; }), 'اختر المنتج');
            $('lines').innerHTML = '';
            if (src) { $('product').value = src[0].product_id; $('batch').value = src[0].batch_size; src.forEach(addLine); }
            else { $('version').value = 'V1.0'; addLine(); }
        } else {
            var g = groups();
            if (!Object.keys(g).length) return toast('أضف تركيبة أولاً', true);
            $('recipe').innerHTML = options(Object.keys(g).map(function(k) { return [k, item(g[k][0].product_id).name + ' (' + g[k][0].version + ')']; }), 'اختر التركيبة');
            $('date').value = today(); $('batches').value = 1;
            $('need').innerHTML = '';
            preview();
        }
        $('mgModal').classList.add('active');
    }
    function preview() {
        var lines = groups()[$('recipe').value] || [], n = parseFloat($('batches').value) || 0, typed = actuals(), std = {};
        lines.forEach(function(l) { std[l.component_id] = (std[l.component_id] || 0) + l.quantity * (1 + l.waste_pct / 100) * n; });
        $('need').innerHTML = Object.keys(std).map(function(id) {
            var c = item(id), need = Math.round(std[id] * 1000) / 1000, have = available(id, $('date').value);
            var use = id in typed ? typed[id] : need;
            return '<tr' + (use > have ? ' class="short"' : '') + '><td>' + esc(c.name) + '</td><td>' + fmt(need) + ' ' + esc(c.unit) + '</td><td><input type="number" min="0" step="any" data-c="' + esc(id) + '" value="' + (id in typed ? typed[id] : '') + '" placeholder="' + need + '"></td><td>' + fmt(have) + '</td></tr>';
        }).join('');
    }
    // الخانة الفاضية معناها نفس الكمية المعيارية
    function actuals() {
        var a = {};
        Array.prototype.forEach.call($('need').querySelectorAll('input[data-c]'), function(i) { if (i.value !== '') a[i.dataset.c] = Number(i.value); });
        return a;
    }
    function save(ev) {
        ev.preventDefault();
        var sb = getSupabaseClient();
        if (PAGE === 'orders') {
            var k = $('recipe').value, out = parseFloat($('output').value), n = parseFloat($('batches').value), lot = $('lot').value.trim();
            if (!k || !(out > 0) || !(n > 0) || !lot || !$('date').value) return toast('اكتب التركيبة وعدد الخلطات والكمية ورقم الدفعة والتاريخ', true);
            var p = k.split('|');
            return run(function() {
                return sb.rpc('save_production', { p: { product_id: p[0], version: p.slice(1).join('|'), batches: n, output_qty: out, lot_no: lot, expiry_date: $('expiry').value, order_date: $('date').value, actual: actuals() } });
            }, 'تم تسجيل أمر الإنتاج — الدفعة تحت الفحص');
        }
        if (PAGE === 'quality') {
            var res = $('result').value, tests = {};
            if (!res) return toast('اختر النتيجة', true);
            if (!confirm(res === 'yes' ? 'قبول الدفعة ونقلها للمخزن؟' : 'رفض الدفعة ونقلها للمرتجعات والتوالف؟')) return;
            Object.keys(TESTS).forEach(function(t) { tests[t] = $('t_' + t).value.trim(); });
            return run(function() { return sb.rpc('qc_release', { p_item: checking.item_id, p_lot: checking.lot_no, p_exp: checking.expiry_date, p_accept: res === 'yes', p_tests: tests }); }, 'تم تسجيل الفحص');
        }
        var product = $('product').value, version = $('version').value.trim(), batch = parseFloat($('batch').value), rows = [], bad = false, seen = {};
        $('lines').querySelectorAll('tr').forEach(function(tr) {
            var c = tr.querySelector('.c').value, q = parseFloat(tr.querySelector('.q').value), w = parseFloat(tr.querySelector('.w').value) || 0;
            if (!c || !(q > 0) || w < 0 || seen[c] || c === product) bad = true;
            seen[c] = 1;
            rows.push({ company_id: companyId, product_id: product, version: version, batch_size: batch, component_id: c, quantity: q, waste_pct: w });
        });
        if (!product || !version || !(batch > 0) || !rows.length || bad) return toast('أكمل البيانات: كل خامة مرة واحدة وبكمية أكبر من صفر', true);
        if (groups()[product + '|' + version]) return toast('رقم الإصدار مستخدم، اكتب رقم جديد', true);
        run(function() { return sb.from('recipe_lines').insert(rows); }, 'تم حفظ التركيبة');
    }
    $('entriesBody').onclick = function(ev) {
        var c = ev.target.closest('[data-copy]'), d = ev.target.closest('[data-del]');
        if (c) openModal(c.dataset.copy);
        var k = ev.target.closest('[data-check]');
        if (k) openModal(Number(k.dataset.check));
        if (!d) return;
        var l = groups()[d.dataset.del][0];
        if (orders.some(function(o) { return o.product_id === l.product_id && o.version === l.version; })) return toast('التركيبة دي اتعمل بيها أوامر إنتاج، اعمل إصدار جديد بدل الحذف', true);
        if (confirm('حذف التركيبة؟')) run(function() { return getSupabaseClient().from('recipe_lines').delete().eq('product_id', l.product_id).eq('version', l.version); }, 'تم الحذف');
    };
    $('frmSearch').oninput = render;
    if ($('addBtn')) $('addBtn').onclick = function() { openModal(); };
    $('closeBtn').onclick = function() { $('mgModal').classList.remove('active'); };
    $('mgForm').onsubmit = save;
    if (PAGE === 'recipes') $('addLine').onclick = function() { addLine(); };
    else if (PAGE === 'orders') { ['batches', 'date'].forEach(function(i) { $(i).oninput = preview; }); $('recipe').oninput = function() { $('need').innerHTML = ''; preview(); }; }
    (async function() {
        if (!getToken()) return location.replace('login.html');
        var p = await getCurrentUserProfile();
        if (!p || !p.is_active || p.role !== 'admin') return location.replace('app.html#' + { recipes: 'recipes', orders: 'production', quality: 'quality' }[PAGE]);
        companyId = await getCompanyId();
        await load();
    })();
})();
