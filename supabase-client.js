// ============================================================
// SUPABASE CONFIGURATION
// ============================================================
const SUPABASE_URL = 'https://fomflzykequihcgypclf.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_OSLseJNuyj9GwPhMQ-AY7Q_dTYYfVjn';

// ============================================================
// SUPABASE CLIENT
// ============================================================
var supabaseClientInstance = null;

function getSupabaseClient() {
    if (typeof supabase === 'undefined') {
        console.error('❌ supabase library not loaded!');
        return null;
    }
    
    if (!supabaseClientInstance) {
        supabaseClientInstance = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
            auth: {
                autoRefreshToken: true,
                persistSession: true,
                detectSessionInUrl: true,
                storageKey: 'mgchem_session'
            }
        });
        console.log('✅ تم إنشاء Supabase Client');
    }
    return supabaseClientInstance;
}

// ============================================================
// SESSION FUNCTIONS
// ============================================================
function getSession() {
    try {
        var session = localStorage.getItem('mgchem_session');
        if (!session) {
            session = sessionStorage.getItem('mgchem_session');
        }
        if (!session) {
            console.warn('⚠️ لا توجد جلسة في localStorage');
            return null;
        }
        try {
            var parsed = JSON.parse(session);
            // التأكد من أن الجلسة تحتوي على access_token
            if (!parsed.access_token) {
                console.warn('⚠️ الجلسة لا تحتوي على access_token');
                return null;
            }
            return parsed;
        } catch (e) {
            console.error('❌ فشل تحليل الجلسة:', e);
            localStorage.removeItem('mgchem_session');
            sessionStorage.removeItem('mgchem_session');
            return null;
        }
    } catch (error) {
        console.error('❌ خطأ في getSession:', error);
        return null;
    }
}

function getToken() {
    var session = getSession();
    return session ? session.access_token : null;
}

function setSession(sessionData) {
    if (sessionData) {
        localStorage.setItem('mgchem_session', JSON.stringify(sessionData));
        console.log('✅ تم حفظ الجلسة في localStorage');
    } else {
        localStorage.removeItem('mgchem_session');
        sessionStorage.removeItem('mgchem_session');
        console.log('🗑️ تم مسح الجلسة');
    }
}

// ✅ دالة مسح الجلسة بالكامل
function clearSession() {
    console.log('🗑️ [clearSession] جاري مسح الجلسة بالكامل...');
    localStorage.removeItem('mgchem_session');
    sessionStorage.removeItem('mgchem_session');
    sessionStorage.clear();
    invalidateProfileCache();
    console.log('✅ [clearSession] تم مسح الجلسة بالكامل');
}

// ============================================================
// REFRESH SESSION
// ============================================================
var SESSION_REFRESH_MARGIN_MS = 5 * 60 * 1000; // نجدد التوكن لما يتبقى له أقل من 5 دقائق
var lastRefreshNetworkError = false;
var refreshInFlight = null;

// ✅ تقليل الـ Logs: قراءة وقت انتهاء التوكن محليًا (من الـ JWT نفسه) بدون أي طلب شبكة.
function getSessionTiming(session) {
    var exp = null, iat = null;
    try {
        var parts = String((session && session.access_token) || '').split('.');
        if (parts.length === 3) {
            var payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
            if (payload && payload.exp) exp = payload.exp * 1000;
            if (payload && payload.iat) iat = payload.iat * 1000;
        }
    } catch (e) {}
    if (!exp && session && session.expires_at) {
        var ea = Number(session.expires_at);
        if (ea) exp = ea < 1e12 ? ea * 1000 : ea; // يدعم الثواني والميلي ثانية
    }
    return { exp: exp, iat: iat };
}

// ✅ يرجع true لو الجلسة سليمة (وجدّدها لو قربت تنتهي)، و false فقط لو انتهت فعلًا وفشل تجديدها.
// مشاكل الاتصال بالإنترنت لا تُعتبر انتهاء جلسة.
async function ensureSessionFresh() {
    var session = getSession();
    if (!session || !session.access_token) return false;

    var t = getSessionTiming(session);
    if (!t.exp) return true; // لا نقدر نحدد الانتهاء محليًا: لا نطرد المستخدم

    var margin = SESSION_REFRESH_MARGIN_MS;
    if (t.iat && (t.exp - t.iat) < 4 * margin) margin = (t.exp - t.iat) / 4;

    var remaining = t.exp - Date.now();
    if (remaining > margin) return true;

    var refreshed = await refreshSession();
    if (refreshed) return true;
    if (lastRefreshNetworkError) return true;
    return remaining > 0;
}

// ✅ نفس setInterval بنفس الفترة، لكن لا ينفذ والصفحة مخفية، وينفذ فور عودة المستخدم لو فاته دورة.
function setVisibleInterval(fn, ms) {
    var missed = false;
    var id = setInterval(function() {
        if (document.hidden) { missed = true; return; }
        missed = false;
        fn();
    }, ms);
    document.addEventListener('visibilitychange', function() {
        if (!document.hidden && missed) {
            missed = false;
            fn();
        }
    });
    return id;
}

// ✅ منع تجديدين متزامنين بنفس refresh_token داخل نفس الصفحة
function refreshSession() {
    if (refreshInFlight) return refreshInFlight;
    refreshInFlight = doRefreshSession().then(function(result) {
        refreshInFlight = null;
        return result;
    }, function(err) {
        refreshInFlight = null;
        throw err;
    });
    return refreshInFlight;
}

async function doRefreshSession() {
    lastRefreshNetworkError = false;
    var session = getSession();
    if (!session || !session.refresh_token) {
        console.warn('⚠️ لا يوجد refresh_token لتجديد الجلسة');
        return false;
    }

    try {
        var response = await fetch(SUPABASE_URL + '/auth/v1/token?grant_type=refresh_token', {
            method: 'POST',
            headers: {
                'apikey': SUPABASE_ANON_KEY,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ refresh_token: session.refresh_token })
        });

        if (!response.ok) {
            console.warn('⚠️ فشل تجديد الجلسة:', response.status);
            return false;
        }

        var data = await response.json();
        if (data.access_token) {
            // ✅ إصلاح: نحافظ على باقي حقول الجلسة (خصوصًا user) بدل ما نمسحها،
            // عشان getCurrentUserProfile ما تضطرش تنادي /auth/v1/user بعد كل تجديد.
            var latest = getSession() || session;
            var newSession = Object.assign({}, latest, {
                access_token: data.access_token,
                refresh_token: data.refresh_token || latest.refresh_token || session.refresh_token,
                expires_at: Date.now() + ((data.expires_in || 3600) * 1000)
            });
            setSession(newSession);
            console.log('✅ تم تجديد الجلسة بنجاح');
            return true;
        }
        return false;

    } catch (error) {
        lastRefreshNetworkError = true;
        console.error('❌ خطأ في تجديد الجلسة:', error);
        return false;
    }
}

// ============================================================
// REDIRECT TO LOGIN
// ============================================================
var sessionRedirectInProgress = false;

function redirectToLogin() {
    if (sessionRedirectInProgress) return;
    sessionRedirectInProgress = true;

    console.log('🚪 انتهت الجلسة، جاري التوجيه لتسجيل الدخول...');
    clearSession();

    // محاولة عرض رسالة إذا كانت showToast متاحة
    try {
        if (typeof window.showToast === 'function') {
            window.showToast('⚠️ انتهت الجلسة', 'يرجى تسجيل الدخول مرة أخرى', 'warning');
        } else if (typeof showToast === 'function') {
            showToast('⚠️ انتهت الجلسة', 'يرجى تسجيل الدخول مرة أخرى', 'warning');
        }
    } catch (e) {}

    setTimeout(function() {
        window.location.href = 'index.html';
    }, 1200);
}

// ============================================================
// GET CURRENT USER PROFILE
// ============================================================
var PROFILE_CACHE_TTL_MS = 60 * 1000;
var profileCache = null;     // { token, data, ts }
var profileInFlight = null;  // { token, promise }

function invalidateProfileCache() {
    profileCache = null;
    profileInFlight = null;
}

// ✅ تقليل الـ Logs: كاش قصير (60 ثانية) + دمج الطلبات المتزامنة، لأن getTable/getCompanyId/hasPermission
// كانت كل واحدة بتجيب /profiles من جديد (و /auth/v1/user كمان لو الجلسة من غير user).
async function getCurrentUserProfile() {
    var token = getToken();
    if (!token) return fetchCurrentUserProfileUncached(); // نفس التحذير ونفس النتيجة (null)

    if (profileCache && profileCache.token === token &&
        (Date.now() - profileCache.ts) < PROFILE_CACHE_TTL_MS) {
        return Object.assign({}, profileCache.data);
    }

    if (profileInFlight && profileInFlight.token === token) {
        var shared = await profileInFlight.promise;
        return shared ? Object.assign({}, shared) : shared;
    }

    var promise = fetchCurrentUserProfileUncached();
    profileInFlight = { token: token, promise: promise };
    try {
        var result = await promise;
        if (result && profileInFlight && profileInFlight.promise === promise) {
            profileCache = { token: token, data: result, ts: Date.now() };
        }
        return result ? Object.assign({}, result) : result;
    } finally {
        if (profileInFlight && profileInFlight.promise === promise) profileInFlight = null;
    }
}

async function fetchCurrentUserProfileUncached() {
    var token = getToken();
    if (!token) {
        console.warn('⚠️ لا يوجد توكن');
        return null;
    }

    // ✅ ملاحظة إصلاح: كنا بنستخدم supabaseClient.auth.getUser() هنا، لكنه
    // بيعتمد على أن مكتبة الـ SDK نفسها عندها جلسة داخلية مُهيّأة بشكلها
    // الصحيح. بما أن index.html بيبني الجلسة يدويًا (fetch مباشر) وبيحفظها
    // في localStorage بشكل مخصص، الـ SDK كان بيفشل يقرأها ("Auth session
    // missing")، فالدالة كانت بترجع null دايمًا حتى لو المستخدم مسجل دخول
    // فعليًا وصلاحياته سليمة. الحل: نستخدم fetch مباشر بالتوكن (بنفس الطريقة
    // الشغالة أصلاً في index.html) بدل الاعتماد على حالة الـ SDK الداخلية.
    var session = getSession();
    var userId = session && session.user && session.user.id;

    try {
        if (!userId) {
            var userResp = await fetch(SUPABASE_URL + '/auth/v1/user', {
                headers: {
                    'apikey': SUPABASE_ANON_KEY,
                    'Authorization': 'Bearer ' + token
                }
            });
            if (!userResp.ok) {
                console.warn('⚠️ فشل جلب المستخدم من Auth:', userResp.status);
                return null;
            }
            var userData = await userResp.json();
            userId = userData && userData.id;
        }

        if (!userId) {
            console.warn('⚠️ لا يوجد معرف مستخدم');
            return null;
        }

        var profileResp = await fetch(
            SUPABASE_URL + '/rest/v1/profiles?select=*&id=eq.' + userId, {
                headers: {
                    'apikey': SUPABASE_ANON_KEY,
                    'Authorization': 'Bearer ' + token
                }
            }
        );

        if (!profileResp.ok) {
            console.warn('⚠️ فشل جلب البروفايل:', profileResp.status);
            return null;
        }

        var profiles = await profileResp.json();
        if (!profiles || profiles.length === 0) {
            console.warn('⚠️ لا يوجد بروفايل لهذا المستخدم');
            return null;
        }

        console.log('✅ تم جلب البروفايل بنجاح');
        return profiles[0];

    } catch (error) {
        console.error('❌ خطأ في جلب البروفايل:', error);
        return null;
    }
}

// ============================================================
// GET COMPANY ID
// ============================================================
async function getCompanyId() {
    var token = getToken();
    if (!token) {
        console.warn('⚠️ لا يوجد توكن');
        return null;
    }

    // ✅ نفس إصلاح getCurrentUserProfile(): بنعتمد على البروفايل اللي جبناه
    // بالـ fetch المباشر بدل auth.getUser() من الـ SDK.
    try {
        var profile = await getCurrentUserProfile();
        if (!profile) {
            console.warn('⚠️ لا يوجد بروفايل لجلب company_id منه');
            return null;
        }

        console.log('✅ company_id:', profile.company_id);
        return profile.company_id || null;

    } catch (error) {
        console.error('❌ خطأ في جلب company_id:', error);
        return null;
    }
}

// ============================================================
// GENERIC GET / INSERT / UPSERT / PATCH / DELETE
// ============================================================
// ✅ نفس إصلاح hasPermission/getUserPermissions فوق بالظبط: الدوال دي
// كانت بتستخدم supabaseClient.from(tableName)... (الـ SDK)، والـ SDK
// معندوش جلسة مستخدم حقيقية مُهيّأة (مفيش auth.setSession() في أي مكان
// في المشروع)، فأي طلب كان بيتبعت بمفتاح anon بس بدون Authorization:
// Bearer <توكن المستخدم>. النتيجة: أي صفحة بتستخدم getTable/insertRow/
// upsertRow/patchRow/deleteRows (زي treasuries.html والخزينة، المواد،
// المشتريات، إلخ) كانت بترجع دايمًا بيانات فاضية أو تفشل في الحفظ لأي
// مستخدم غير أدمن، لأن قاعدة البيانات (RLS) بتشوف auth.uid() = NULL
// وترفض الطلب — حتى لو صلاحيات المستخدم مضبوطة صح فعليًا.
// الحل: استخدام fetch() مباشر مع إرفاق Authorization: Bearer <توكن
// المستخدم الحالي> يدويًا لكل طلب (بنفس أسلوب getCurrentUserProfile
// وباقي الدوال الشغالة فوق) بدل الاعتماد على جلسة الـ SDK غير المُهيّأة.
// ============================================================
async function getTable(tableName, orderBy) {
    var token = getToken();
    if (!token) {
        console.warn('⚠️ لا يوجد توكن، جاري التوجيه لتسجيل الدخول...');
        redirectToLogin();
        return [];
    }

    var companyId = await getCompanyId();
    if (!companyId) {
        console.warn('⚠️ لم يتم العثور على company_id');
        return [];
    }

    try {
        var baseUrl = SUPABASE_URL + '/rest/v1/' + tableName +
            '?select=*&company_id=eq.' + encodeURIComponent(companyId);

        if (orderBy) {
            var parts = orderBy.split('.');
            var orderField = parts[0] || 'created_at';
            var orderDirection = parts[1] === 'desc' ? 'desc' : 'asc';
            baseUrl += '&order=' + encodeURIComponent(orderField) + '.' + orderDirection;
            // ✅ ترتيب ثانوي ثابت بالـid عشان الصفحات (offset) ما تكررش ولا تتخطى صفوف لها نفس القيمة
            if (orderField !== 'id') baseUrl += ',id.asc';
        } else {
            // ✅ لازم ترتيب ثابت (id) عشان الـ pagination تحت يشتغل صح ويجيب
            // كل الصفوف من غير تكرار أو تفويت أي صف بين صفحة وتانية.
            baseUrl += '&order=id.asc';
        }

        // ✅ إصلاح: PostgREST (سيرفر Supabase) عنده حد أقصى افتراضي لعدد
        // الصفوف في الطلب الواحد (غالبًا 1000 صف) بغض النظر عن قيمة
        // limit في الرابط. فأي جدول فيه أكتر من 1000 صف (زي
        // formulation_items بعد استيراد كل التركيبات) كان بيترجع مبتور،
        // وبما إن مفيش ترتيب ثابت كانت الصفوف الناقصة عشوائية — ده اللي
        // كان بيسبب ظهور "لا توجد خامات" لتركيبات موجودة فعليًا في القاعدة.
        // الحل: نجيب البيانات على صفحات (batches) لحد ما نوصل لآخر صفحة
        // (يعني الصفحة رجعت أقل من حجمها المطلوب).
        var pageSize = 1000;
        var allRows = [];
        var offset = 0;

        while (true) {
            var url = baseUrl + '&limit=' + pageSize + '&offset=' + offset;

            var response = await fetch(url, {
                headers: {
                    'apikey': SUPABASE_ANON_KEY,
                    'Authorization': 'Bearer ' + token
                }
            });

            if (!response.ok) {
                var errBody = await response.json().catch(function() { return {}; });
                console.error('❌ فشل جلب ' + tableName + ':', errBody.message || response.status);
                break;
            }

            var page = await response.json();
            if (!page || page.length === 0) break;

            allRows = allRows.concat(page);

            if (page.length < pageSize) break; // آخر صفحة
            offset += pageSize;
        }

        console.log('✅ تم جلب ' + allRows.length + ' سجل من ' + tableName);
        return allRows;

    } catch (error) {
        console.error('❌ خطأ في جلب ' + tableName + ':', error);
        return [];
    }
}

// ============================================================
// GENERIC INSERT
// ============================================================
async function insertRow(tableName, payload) {
    var token = getToken();
    if (!token) throw new Error('يرجى تسجيل الدخول أولاً');

    try {
        var response = await fetch(SUPABASE_URL + '/rest/v1/' + tableName, {
            method: 'POST',
            headers: {
                'apikey': SUPABASE_ANON_KEY,
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation'
            },
            body: JSON.stringify(payload)
        });

        var result = await response.json().catch(function() { return null; });

        if (!response.ok) {
            throw new Error((result && result.message) || 'فشل الإدراج');
        }

        return Array.isArray(result) ? result[0] : result;

    } catch (error) {
        console.error('❌ فشل الإدراج:', error);
        throw error;
    }
}

// ============================================================
// GENERIC UPSERT
// ============================================================
async function upsertRow(tableName, payload) {
    var token = getToken();
    if (!token) throw new Error('يرجى تسجيل الدخول أولاً');

    try {
        var response = await fetch(SUPABASE_URL + '/rest/v1/' + tableName + '?on_conflict=id', {
            method: 'POST',
            headers: {
                'apikey': SUPABASE_ANON_KEY,
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json',
                'Prefer': 'resolution=merge-duplicates,return=representation'
            },
            body: JSON.stringify(payload)
        });

        var result = await response.json().catch(function() { return null; });

        if (!response.ok) {
            throw new Error((result && result.message) || 'فشل التحديث');
        }

        return Array.isArray(result) ? result[0] : result;

    } catch (error) {
        console.error('❌ فشل التحديث:', error);
        throw error;
    }
}

// ============================================================
// GENERIC PATCH
// ============================================================
async function patchRow(tableName, id, payload) {
    var token = getToken();
    if (!token) return;

    try {
        var response = await fetch(SUPABASE_URL + '/rest/v1/' + tableName + '?id=eq.' + encodeURIComponent(id), {
            method: 'PATCH',
            headers: {
                'apikey': SUPABASE_ANON_KEY,
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json',
                'Prefer': 'return=minimal'
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            var errBody = await response.json().catch(function() { return {}; });
            throw new Error(errBody.message || 'فشل التحديث');
        }

        return true;

    } catch (error) {
        console.error('❌ فشل التحديث:', error);
        throw error;
    }
}

// ============================================================
// GENERIC DELETE
// ============================================================
async function deleteRows(tableName, column, value) {
    var token = getToken();
    if (!token) return;

    try {
        var response = await fetch(
            SUPABASE_URL + '/rest/v1/' + tableName + '?' + encodeURIComponent(column) + '=eq.' + encodeURIComponent(value),
            {
                method: 'DELETE',
                headers: {
                    'apikey': SUPABASE_ANON_KEY,
                    'Authorization': 'Bearer ' + token,
                    'Prefer': 'return=minimal'
                }
            }
        );

        if (!response.ok) {
            var errBody = await response.json().catch(function() { return {}; });
            throw new Error(errBody.message || 'فشل الحذف');
        }

        return true;

    } catch (error) {
        console.error('❌ فشل الحذف:', error);
        throw error;
    }
}

// ============================================================
// FORMAT NUMBER
// ============================================================
function formatNumber(num) {
    if (num === undefined || num === null || isNaN(num)) return '0';
    return Number(num).toLocaleString(undefined, { maximumFractionDigits: 2 });
}

function formatNumberWithCommas(num) {
    if (num === undefined || num === null || isNaN(num)) return '0';
    return Number(num).toLocaleString('en-US');
}

function cleanNumber(value) {
    if (!value) return 0;
    if (typeof value === 'number') return value;
    var cleaned = String(value).replace(/[^0-9.]/g, '');
    return parseFloat(cleaned) || 0;
}

// ============================================================
// FORMAT DATE
// ============================================================
function formatDate(dateStr) {
    if (!dateStr) return '-';
    try {
        var date = new Date(dateStr);
        if (isNaN(date.getTime())) return '-';
        var year = date.getFullYear();
        var month = String(date.getMonth() + 1).padStart(2, '0');
        var day = String(date.getDate()).padStart(2, '0');
        return day + '/' + month + '/' + year;
    } catch (e) {
        return '-';
    }
}

// ============================================================
// LOGOUT - النسخة النهائية مع مسح الجلسة
// ============================================================
async function logout() {
    console.log('🚪 [logout] جاري تسجيل الخروج...');
    
    try {
        var supabaseClient = getSupabaseClient();
        if (supabaseClient) {
            await supabaseClient.auth.signOut();
            console.log('✅ [logout] تم تسجيل الخروج من Supabase');
        }
    } catch (error) {
        console.warn('⚠️ [logout] فشل تسجيل الخروج من Supabase:', error.message);
    }
    
    // ✅ مسح جميع البيانات المخزنة
    clearSession();
    
    // ✅ إعادة التوجيه لتسجيل الدخول
    window.location.href = 'index.html';
}

// ============================================================
// SESSION MONITOR
// ============================================================
var monitorInterval = null;
var sessionMonitorStarted = false;

function startSessionMonitor() {
    if (sessionMonitorStarted) return;
    sessionMonitorStarted = true;

    if (monitorInterval) {
        clearInterval(monitorInterval);
        monitorInterval = null;
    }

    // ✅ تقليل الـ Logs: فحص محلي بدون طلب شبكة، وتجديد فقط قبل الانتهاء، وبدون تنفيذ والتبويب مخفي.
    var runSessionCheck = async function() {
        if (document.hidden) return;

        var session = getSession();
        if (!session) {
            console.log('ℹ️ لا توجد جلسة، ننتظر...');
            return;
        }
        if (!session.access_token) {
            console.log('ℹ️ لا يوجد توكن، ننتظر...');
            return;
        }

        try {
            var ok = await ensureSessionFresh();
            if (!ok) {
                console.log('⚠️ فشل تجديد الجلسة، سيتم طلب تسجيل الدخول...');
                redirectToLogin();
            }
        } catch (error) {
            console.warn('⚠️ خطأ في التحقق من الجلسة:', error.message);
        }
    };

    monitorInterval = setInterval(runSessionCheck, 30000);
    document.addEventListener('visibilitychange', function() {
        if (!document.hidden) runSessionCheck();
    });

    console.log('✅ بدأ مراقبة الجلسة');
}

// ============================================================
// CHECK SESSION ON LOAD
// ============================================================
async function checkSessionAndRedirect() {
    var session = getSession();
    if (!session) {
        console.log('ℹ️ لا توجد جلسة، جاري التوجيه لتسجيل الدخول...');
        redirectToLogin();
        return false;
    }

    var token = getToken();
    if (!token) {
        console.log('ℹ️ لا يوجد توكن، جاري التوجيه لتسجيل الدخول...');
        redirectToLogin();
        return false;
    }

    try {
        var response = await fetch(SUPABASE_URL + '/auth/v1/user', {
            headers: {
                'apikey': SUPABASE_ANON_KEY,
                'Authorization': 'Bearer ' + token
            }
        });

        if (!response.ok) {
            if (response.status === 401 || response.status === 403) {
                console.log('⚠️ التوكن غير صالح، محاولة التجديد...');
                var refreshed = await refreshSession();
                if (!refreshed) {
                    console.log('⚠️ فشل تجديد الجلسة، جاري التوجيه لتسجيل الدخول...');
                    redirectToLogin();
                    return false;
                }
                return true;
            }
            return false;
        }

        return true;

    } catch (error) {
        console.error('❌ خطأ في التحقق من الجلسة (قد تكون مشكلة اتصال):', error);
        return false;
    }
}

// ============================================================
// GENERIC STATUS BADGE
// ============================================================
function getStatusBadge(status) {
    var statusText = status || '-';
    var statusClass = '';

    if (statusText.includes('نشط') || statusText.includes('active')) {
        statusClass = 'active';
        statusText = 'نشط';
    } else if (statusText.includes('غير نشط') || statusText.includes('inactive')) {
        statusClass = 'inactive';
        statusText = 'غير نشط';
    } else if (statusText.includes('موقوف') || statusText.includes('suspended')) {
        statusClass = 'suspended';
        statusText = 'موقوف';
    } else {
        return '<span class="badge-status">' + statusText + '</span>';
    }

    return '<span class="badge-status ' + statusClass + '">' + statusText + '</span>';
}

// ============================================================
// PERMISSION FUNCTIONS
// ============================================================
// ✅ ملاحظة إصلاح مهمة:
// كانت الدالتين دول بيستخدموا supabaseClient.from('user_permissions')...
// (يعني الـ SDK)، لكن الـ SDK هنا معندوش أي فكرة عن جلسة المستخدم
// الفعلية، لأن تسجيل الدخول (index.html) بيحفظ الجلسة يدويًا في
// localStorage عن طريق fetch مباشر، ومفيش أي مكان بيستدعي
// supabaseClient.auth.setSession(...) عشان "يعرّف" الـ SDK بيها.
// النتيجة: أي طلب عن طريق supabaseClient.from(...) كان بيتبعت بمفتاح
// anon بس (من غير Authorization: Bearer <توكن المستخدم الحقيقي>)،
// فقاعدة البيانات (RLS) كانت بتشوف auth.uid() = NULL، فترفض الطلب
// وترجّع نتيجة فاضية دايمًا - حتى لو الأدمن فعلاً حدد للمستخدم صلاحية
// "عرض" على موديول معيّن. وده اللي كان بيخلي أي موظف (غير أدمن) ياخد
// رسالة "ليس لديك صلاحية" على كل صفحة حتى بعد ضبط صلاحياته صح، ويترجع
// دايمًا لصفحته الرئيسية الافتراضية.
// الحل: استخدام fetch() مباشر مع إرفاق Authorization: Bearer <توكن
// المستخدم الحالي> يدويًا (بنفس الطريقة الشغالة أصلاً في
// getCurrentUserProfile/getCompanyId فوق) بدل الاعتماد على جلسة الـ SDK
// الداخلية غير المُهيّأة.
// ============================================================
async function hasPermission(module, permission, userId) {
    var token = getToken();
    if (!token) return false;

    var targetUserId = userId || (await getCurrentUserProfile())?.id;
    if (!targetUserId) return false;

    var profile = await getCurrentUserProfile();
    if (profile && profile.is_super_admin) return true;

    try {
        var companyId = await getCompanyId();
        if (!companyId) return false;

        // ✅ إصلاح: أعمدة الجدول اسمها can_view / can_add / can_edit /
        // can_delete / can_export (شوف users.html وقت الحفظ)، مش
        // view / add / edit... زي ما كانت الدالة بتفترض قبل كده. الفرق ده
        // كان بيخلي select= بيطلب عمود مش موجود، فالطلب كان بيفشل ويرجع
        // false دايمًا حتى لو الصلاحية متحددة صح فعلاً في قاعدة البيانات.
        var columnMap = {
            view: 'can_view',
            add: 'can_add',
            edit: 'can_edit',
            delete: 'can_delete',
            export: 'can_export'
        };
        var column = columnMap[permission] || permission;

        var url = SUPABASE_URL + '/rest/v1/user_permissions?select=' + encodeURIComponent(column) +
            '&user_id=eq.' + encodeURIComponent(targetUserId) +
            '&company_id=eq.' + encodeURIComponent(companyId) +
            '&module=eq.' + encodeURIComponent(module);

        var response = await fetch(url, {
            headers: {
                'apikey': SUPABASE_ANON_KEY,
                'Authorization': 'Bearer ' + token
            }
        });

        if (!response.ok) {
            console.error('❌ فشل التحقق من الصلاحية:', response.status);
            return false;
        }

        var data = await response.json();

        return data && data.length > 0 && data[0][column] === true;

    } catch (error) {
        console.error('❌ خطأ في التحقق من الصلاحية:', error);
        return false;
    }
}

async function getUserPermissions(module, userId) {
    var token = getToken();
    if (!token) return {};

    var targetUserId = userId || (await getCurrentUserProfile())?.id;
    if (!targetUserId) return {};

    var profile = await getCurrentUserProfile();
    if (profile && profile.is_super_admin) {
        return { view: true, add: true, edit: true, delete: true, export: true };
    }

    try {
        var companyId = await getCompanyId();
        if (!companyId) return {};

        var url = SUPABASE_URL + '/rest/v1/user_permissions?select=*' +
            '&user_id=eq.' + encodeURIComponent(targetUserId) +
            '&company_id=eq.' + encodeURIComponent(companyId) +
            '&module=eq.' + encodeURIComponent(module);

        var response = await fetch(url, {
            headers: {
                'apikey': SUPABASE_ANON_KEY,
                'Authorization': 'Bearer ' + token
            }
        });

        if (!response.ok) {
            console.error('❌ فشل جلب الصلاحيات:', response.status);
            return {};
        }

        var data = await response.json();

        if (!data || data.length === 0) return {};

        return {
            view: data[0].can_view || false,
            add: data[0].can_add || false,
            edit: data[0].can_edit || false,
            delete: data[0].can_delete || false,
            export: data[0].can_export || false
        };

    } catch (error) {
        console.error('❌ خطأ في جلب الصلاحيات:', error);
        return {};
    }
}

async function checkPageAccess(module, permission) {
    permission = permission || 'view';
    var hasPerm = await hasPermission(module, permission);
    if (!hasPerm) {
        // محاولة استخدام showToast
        try {
            if (typeof showToast === 'function') {
                showToast('⚠️ غير مسموح', 'ليس لديك صلاحية للوصول إلى هذه الصفحة', 'error');
            } else if (typeof window.showToast === 'function') {
                window.showToast('⚠️ غير مسموح', 'ليس لديك صلاحية للوصول إلى هذه الصفحة', 'error');
            } else {
                alert('⚠️ غير مسموح: ليس لديك صلاحية للوصول إلى هذه الصفحة');
            }
        } catch (e) {
            alert('⚠️ غير مسموح: ليس لديك صلاحية للوصول إلى هذه الصفحة');
        }

        // ✅ بدل ما نرجّع الجميع لـ index.html دايماً، نرجّع كل مستخدم
        // للصفحة الرئيسية المحددة له تحديداً (home_page)، ولو مش محددة
        // أو غير موجودة نرجع لـ index.html كافتراضي آمن.
        var target = 'index.html';
        try {
            var profile = await getCurrentUserProfile();
            if (profile && profile.home_page && typeof profile.home_page === 'string') {
                target = profile.home_page.trim() || 'index.html';
            }
        } catch (e) {
            console.warn('⚠️ فشل جلب home_page، سيتم التوجيه لـ index.html:', e);
        }

        // حماية من الحلقة اللانهائية: لو المستخدم أصلاً واقف على صفحته
        // الرئيسية ومحظور عليه فتحها (مثلاً لو صلاحياته اتغيرت لاحقاً)،
        // نوجهه لـ index.html بدل ما يعيد تحميل نفس الصفحة تاني وتاني.
        var currentPage = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
        if (currentPage === target.toLowerCase()) {
            target = 'index.html';
        }

        setTimeout(function() {
            window.location.href = target;
        }, 2000);
        return false;
    }
    return true;
}

// ============================================================
// PERMISSION FUNCTIONS - دوال الصلاحيات البسيطة (المضافة حديثاً)
// ============================================================

// الحصول على صلاحيات المستخدم من الجلسة (بدون await)
function getUserPermissionsFromSession() {
    var session = getSession();
    if (!session || !session.user) {
        return null;
    }
    return {
        id: session.user.id,
        email: session.user.email,
        role: session.user.role || 'employee',
        company_id: session.user.company_id || null,
        is_super_admin: session.user.is_super_admin || false
    };
}

// التحقق من أن المستخدم مدير عام
function isSuperAdmin() {
    try {
        var session = localStorage.getItem('mgchem_session');
        if (session) {
            var parsed = JSON.parse(session);
            if (parsed && parsed.user && parsed.user.is_super_admin === true) {
                console.log('✅ [isSuperAdmin] true من localStorage');
                return true;
            }
        }
    } catch (e) {
        console.warn('⚠️ [isSuperAdmin] فشل قراءة الجلسة:', e);
    }
    
    console.log('❌ [isSuperAdmin] false');
    return false;
}

function isAdmin() {
    try {
        var session = localStorage.getItem('mgchem_session');
        if (session) {
            var parsed = JSON.parse(session);
            if (parsed && parsed.user) {
                if (parsed.user.role === 'admin' || parsed.user.is_super_admin === true) {
                    console.log('✅ [isAdmin] true من localStorage');
                    return true;
                }
            }
        }
    } catch (e) {
        console.warn('⚠️ [isAdmin] فشل قراءة الجلسة:', e);
    }
    
    console.log('❌ [isAdmin] false');
    return false;
}

// التحقق من صلاحية معينة (view, add, edit, delete) - نسخة بسيطة من الجلسة
function hasPermissionSimple(module, action) {
    var user = getUserPermissionsFromSession();
    if (!user) return false;
    
    if (user.is_super_admin === true) return true;
    if (user.role === 'admin') return true;
    
    if (user.permissions && user.permissions[module]) {
        return user.permissions[module][action] === true;
    }
    
    return false;
}

// ============================================================
// EXPOSE FUNCTIONS TO GLOBAL SCOPE
// ============================================================
window.clearSession = clearSession;
window.logout = logout;
window.getToken = getToken;
window.getSession = getSession;
window.getSupabaseClient = getSupabaseClient;
window.getCompanyId = getCompanyId;
window.getCurrentUserProfile = getCurrentUserProfile;
window.startSessionMonitor = startSessionMonitor;
window.redirectToLogin = redirectToLogin;
window.refreshSession = refreshSession;
window.ensureSessionFresh = ensureSessionFresh;
window.setVisibleInterval = setVisibleInterval;
window.invalidateProfileCache = invalidateProfileCache;
window.getTable = getTable;
window.insertRow = insertRow;
window.upsertRow = upsertRow;
window.patchRow = patchRow;
window.deleteRows = deleteRows;
window.formatNumber = formatNumber;
window.formatNumberWithCommas = formatNumberWithCommas;
window.formatDate = formatDate;
window.cleanNumber = cleanNumber;
window.getStatusBadge = getStatusBadge;
window.hasPermission = hasPermission;
window.getUserPermissions = getUserPermissions;
window.checkPageAccess = checkPageAccess;

// دوال الصلاحيات البسيطة
window.getUserPermissionsFromSession = getUserPermissionsFromSession;
window.isSuperAdmin = isSuperAdmin;
window.isAdmin = isAdmin;
window.hasPermissionSimple = hasPermissionSimple;

// ============================================================
// AUTO SESSION GUARD
// ============================================================
(function() {
    // ✅ إصلاح: بعض الاستضافات بتشيل امتداد .html من الرابط (register بدل
    // register.html)، فالمقارنة بالاسم الكامل القديمة كانت بتفشل وتعتبر
    // register.html/index.html صفحات "محمية" غلط، فتطرد أي حد يفتحها فورًا
    // لصفحة تسجيل الدخول حتى لو مسجّلش دخول ولا فتح الفورم أصلاً.
    // الحل: نتحقق بمرونة (مع/من غير .html، مع/من غير / في الآخر).
    var pathname = window.location.pathname.toLowerCase();
    var currentPage = (pathname.split('/').pop() || '').replace(/\.html$/, '');
    var publicPages = ['login', 'register', '', 'index'];

    if (publicPages.indexOf(currentPage) !== -1) {
        console.log('ℹ️ [AutoGuard] صفحة عامة، تخطي فحص الجلسة:', currentPage || '(root)');
        return;
    }

    // ننتظر تحميل الصفحة ثم نفحص الجلسة
    document.addEventListener('DOMContentLoaded', function() {
        setTimeout(function() {
            checkSessionAndRedirect().then(function(isValid) {
                if (isValid) {
                    startSessionMonitor();
                }
            });
        }, 500);
    });
})();

// ============================================================
// FINAL LOG
// ============================================================
console.log('✅ تم تحميل supabase-client.js (النسخة النهائية مع clearSession ودوال الصلاحيات)');


// ============================================================
// RPC: استدعاء دالة في قاعدة البيانات (Postgres function) بتوكن المستخدم
// تُستخدم للعمليات الذرية (إذن الصرف، سحب العبوات لأمر الإنتاج)
// ============================================================
async function callRpc(fnName, args) {
    var token = getToken();
    if (!token) throw new Error('يرجى تسجيل الدخول أولاً');

    var response = await fetch(SUPABASE_URL + '/rest/v1/rpc/' + encodeURIComponent(fnName), {
        method: 'POST',
        headers: {
            'apikey': SUPABASE_ANON_KEY,
            'Authorization': 'Bearer ' + token,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(args || {})
    });

    var result = await response.json().catch(function() { return null; });

    if (!response.ok) {
        console.error('❌ فشل استدعاء ' + fnName + ':', result);
        throw new Error((result && (result.message || result.hint)) || 'فشل تنفيذ العملية');
    }
    return result;
}
window.callRpc = callRpc;

// ===== ربط صفحات ROLLEX بجداول MGCHEM =====
var MG_MAP={suppliers:{material_type:'supplies'},clients:{address:'city'}};
var MG_COLS={suppliers:['code','name','phone','tax_no','payment_days','opening_balance','currency','supplies'],clients:['code','name','phone','city','segment','credit_limit','opening_balance','currency','salesman']};
var MG_NODEL='purchase_requests,receipts,production_orders,production_runs,journal_entries,accounts,journal_lines,audit_log,purchase_orders,price_list,attendance,dep_log,payroll,user_permissions,companies,profiles,warehouses,recipe_lines,admin_bootstrap,qc_records'.split(',');
async function mgAll(t){var out=[];for(var i=0;;i+=1000){var q=getSupabaseClient().from(t).select('*');if(MG_NODEL.indexOf(t)<0)q=q.is('deleted_at',null);var r=await q.order('id').range(i,i+999);if(r.error)throw r.error;out=out.concat(r.data);if(r.data.length<1000)return out}}
async function getTable(t,orderBy){
  if(t==='sales_invoices'){var sv=await mgAll('sales'),N={};(await mgAll('clients')).forEach(function(c){N[c.id]=c.name});
    return sv.map(function(v){return Object.assign({},v,{total_amount:v.total,delivery_fee:0,client_name:N[v.client_id]||''})}).sort(function(a,b){return String(b.invoice_date).localeCompare(a.invoice_date)})}
  if(t==='sales_invoice_items')return(await mgAll('sales')).reduce(function(a,v){return a.concat((v.lines||[]).map(function(l){return Object.assign({},l,{invoice_id:v.id})}))},[]);
  if(t==='products')return(await mgAll('items')).filter(function(i){return i.item_type==='finished'||i.item_type==='semi'}).map(function(i){return Object.assign({},i,{product_code:i.code,product_name:i.name,product_unit:i.unit,sell_price:i.sale_price,status:'active',active:true,formula_exempt:true})});
  if(t==='sales_invoices')return(await mgAll('sales')).map(function(v){return Object.assign({},v,{total_amount:v.total,delivery_fee:0})});
  if(t==='return_invoices')return(await mgAll('returns')).filter(function(r){return r.kind==='sales'}).map(function(r){return{client_id:r.party_id,return_date:r.return_date,total_return_value:r.total}});
  if(t==='client_transactions'){var s=await mgAll('sales'),m=await mgAll('cash_moves');
    return s.filter(function(v){return Number(v.paid)>0}).map(function(v){return{client_id:v.client_id,type:'تحصيل مع الفاتورة',effect_amount:-v.paid,transaction_date:v.invoice_date,transaction_no:v.invoice_no}})
    .concat(m.filter(function(x){return x.client_id&&!x.sale_id&&!x.purchase_id}).map(function(x){return{client_id:x.client_id,type:x.direction==='in'?'تحصيل':'رد تحصيل',effect_amount:(x.direction==='in'?-1:1)*x.amount,transaction_date:x.move_date}}))}
  if(t==='treasury_transactions')return[];
  if(t==='warehouses'){var w=await getSupabaseClient().from('warehouses').select('*');return mgDone(w)}
  if(t==='materials'){var res=await Promise.all([mgAll('items'),getTable('warehouses'),mgAll('stock_movements')]),W={},cost={};
    res[1].forEach(function(x){W[x.name]=x.id});
    res[2].sort(function(a,b){return String(a.created_at).localeCompare(b.created_at)}).forEach(function(x){if(x.move_type!=='out'&&x.unit_cost>0)cost[x.item_id]=x.unit_cost});
    return res[0].filter(function(i){return i.item_type==='raw'||i.item_type==='packaging'}).map(function(i){var n=i.item_type==='packaging'?'تغليف':'خامات';return Object.assign({},i,{category:n,default_warehouse_id:W[n],cost_price:cost[i.id]||0,status:'active'})})}
  var rows=await mgAll(t);if(!MG_MAP[t])return rows;
  var c=t==='clients',fk=c?'client_id':'supplier_id',kind=c?'sales':'purchases';
  var res=await Promise.all([mgAll(kind),mgAll('cash_moves'),mgAll('returns')]);
  rows.forEach(function(x){
    for(var k in MG_MAP[t])x[k]=x[MG_MAP[t][k]];
    var sum=function(a,f){return a.reduce(function(s,v){return s+f(v)},0)};
    var inv=res[0].filter(function(v){return v[fk]===x.id});
    x.total_sales=sum(inv,function(v){return Number(v.total)});
    var other=sum(res[1].filter(function(m){return m[fk]===x.id&&!m.sale_id&&!m.purchase_id}),function(m){return((m.direction==='in')===c?1:-1)*Number(m.amount)});
    var ret=sum(res[2].filter(function(r){return r.kind===kind&&r.party_id===x.id}),function(r){return Number(r.total)});
    x.collections=sum(inv,function(v){return Number(v.paid)})+other;
    x.due_balance=Number(x.opening_balance)+x.total_sales-x.collections-ret;
    x.status='active';x.active=true;
  });
  var f=(orderBy||'code').split('.')[0];
  return rows.sort(function(a,b){return String(a[f]||'').localeCompare(String(b[f]||''),'ar',{numeric:true})*(/desc/.test(orderBy)?-1:1)});
}
async function mgItem(p){var o={};['code','name','unit','min_stock'].forEach(function(k){if(p[k]!==undefined&&p[k]!=='')o[k]=p[k]});
  if('min_stock' in o)o.min_stock=Number(o.min_stock)||0;
  var w=(await getTable('warehouses')).find(function(x){return x.id===p.default_warehouse_id||x.name===p.category});
  if(w)o.item_type=w.name==='تغليف'?'packaging':'raw';return o}
function mgProduct(p){var o={},m={product_code:'code',product_name:'name',product_unit:'unit',sell_price:'sale_price',min_stock:'min_stock'};
  for(var k in m)if(p[k]!==undefined&&p[k]!=='')o[m[k]]=p[k];if('min_stock' in o)o.min_stock=Number(o.min_stock)||0;return o}
function mgRow(t,p){var o={};for(var k in p){var n=(MG_MAP[t]||{})[k]||k;if((MG_COLS[t]||[]).indexOf(n)>-1)o[n]=p[k]}
  ['opening_balance','credit_limit'].forEach(function(n){if(n in o)o[n]=Number(o[n])||0});return o}
function mgDone(r){if(r.error)throw new Error(r.error.message);return r.data}
async function insertRow(t,p){if(t==='client_payments')throw new Error('سجّل التحصيل من شاشة الخزينة');if(t.indexOf('formulation')===0)throw new Error('التركيبات من شاشة التركيبات');var o=t==='materials'?await mgItem(p):t==='products'?mgProduct(p):mgRow(t,p);if(t==='products')o.item_type='finished';if(t==='materials'||t==='products')t='items';if((t==='clients'||t==='suppliers'||t==='items')&&!o.code)o.code=t.charAt(0).toUpperCase()+'-'+Date.now().toString(36).toUpperCase();if(t==='items'&&!o.unit)o.unit='قطعة';o.company_id=await getCompanyId();return mgDone(await getSupabaseClient().from(t).insert(o).select().single())}
async function patchRow(t,id,p){var o=t==='materials'?await mgItem(p):t==='products'?mgProduct(p):mgRow(t,p);if(t==='products'&&!Object.keys(o).length)return true;if(t==='materials'||t==='products')t='items';mgDone(await getSupabaseClient().from(t).update(o).eq('id',id).select().single());return true}
async function deleteRows(t,col,v){if(t==='materials'||t==='products')t='items';mgDone(await getSupabaseClient().from(t).update({deleted_at:new Date().toISOString()}).eq(col,v));return true}
async function isAdmin(){var p=await getCurrentUserProfile();return!!p&&p.role==='admin'&&p.is_active}
async function isSuperAdmin(){return isAdmin()}
async function hasPermission(){return isAdmin()}
async function checkPageAccess(){var ok=await isAdmin();if(!ok)location.replace('index.html');return ok}

// الموظفين: محفوظين في registers (kind=employees)
var MG_EMP={name:'الاسم',phone:'الهاتف',department:'القسم',position:'الوظيفة',hire_date:'تاريخ التعيين',salary:'الراتب الأساسي'};
var mgGet=getTable,mgIns=insertRow,mgPatch=patchRow;
function mgEmpData(p,d){for(var k in p)if(['id','company_id','user_id','updated_at','deleted_at'].indexOf(k)<0)d[MG_EMP[k]||k]=p[k]==null?'':p[k];return d}
getTable=async function(t,o){if(t!=='employees')return mgGet(t,o);
  return(await mgAll('registers')).filter(function(r){return r.kind==='employees'}).map(function(r){var x=Object.assign({},r.data,{id:r.id});for(var k in MG_EMP)x[k]=r.data[MG_EMP[k]];x.salary=Number(x.salary)||0;x.status=x.status||'نشط';return x})
  .sort(function(a,b){return String(a.name||'').localeCompare(String(b.name||''),'ar')})};
insertRow=async function(t,p){if(t!=='employees')return mgIns(t,p);
  return mgDone(await getSupabaseClient().from('registers').insert({company_id:await getCompanyId(),kind:'employees',data:mgEmpData(p,{})}).select().single())};
patchRow=async function(t,id,p){if(t!=='employees')return mgPatch(t,id,p);var db=getSupabaseClient().from.bind(getSupabaseClient());
  var cur=mgDone(await db('registers').select('data').eq('id',id).single());
  var u={data:mgEmpData(p,cur.data)};if(p.deleted_at)u.deleted_at=p.deleted_at;
  mgDone(await db('registers').update(u).eq('id',id).select().single());return true};

// ===== لوحة تحكم ROLLEX على بيانات MGCHEM (المبالغ بالليرة حسب سعر كل فاتورة) =====
function redirectToLogin(){clearSession();location.replace('login.html')}
async function logout(){try{await getSupabaseClient().auth.signOut()}catch(e){}redirectToLogin()}
var mgCache={};function mgC(t){return mgCache[t]||(mgCache[t]=mgAll(t))}
function mgNames(l){var o={};l.forEach(function(x){o[x.id]=x.name});return o}
async function mgDash(path){
  var t=path.split('/rest/v1/')[1].split('?')[0],tl=function(v,n){return Number(n||0)*Number(v.rate||1)};
  if(t==='clients'||t==='suppliers')return mgC(t);
  if(t==='client_transactions')return[];
  var a=await Promise.all(['sales','purchases','clients','suppliers'].map(mgC)),S=a[0],P=a[1],C=mgNames(a[2]),U=mgNames(a[3]);
  if(t==='sales_invoices')return S.map(function(v){return{client_id:v.client_id,client_name:C[v.client_id],invoice_date:v.invoice_date,total_amount:tl(v,v.total),delivery_fee:0}});
  if(t==='purchase_invoices')return P.map(function(v){return{supplier_id:v.supplier_id,invoice_date:v.invoice_date,total_amount:tl(v,v.total)}});
  if(t==='return_invoices'){var R={};S.forEach(function(v){R[v.id]=v});return(await mgC('returns')).filter(function(r){return r.kind==='sales'}).map(function(r){return{client_id:r.party_id,client_name:C[r.party_id],return_date:r.return_date,total_return_value:tl(R[r.invoice_id]||{},r.total)}})}
  if(t==='materials')return(await mgC('items')).filter(function(i){return i.item_type==='raw'||i.item_type==='packaging'});
  if(t==='raw_material_movements')return(await mgC('stock_movements')).map(function(m){return{material_id:m.item_id,type:m.move_type==='out'?'منصرف':'وارد',quantity:m.quantity}});
  if(t==='treasury_transactions'){
    var row=function(date,amount,tab,name,note){return{date:date,amount:amount,general_tab:tab,private_tab:name,description:note}};
    var out=(await mgC('cash_moves')).filter(function(m){return!m.sale_id&&!m.purchase_id&&!m.transfer_id}).map(function(m){
      var v=tl(m,m.amount)*(m.direction==='in'?1:-1);
      if(m.client_id)return row(m.move_date,v,v>0?'تحصيلات_العملاء':'رد_تحصيل-عميل',C[m.client_id],m.note);
      if(m.supplier_id)return row(m.move_date,v,'مدفوعات_الموردين',U[m.supplier_id],m.note);
      return row(m.move_date,v,(v<0?'مصاريف ':'إيراد ')+(m.category||''),'',m.note)});
    S.forEach(function(v){if(v.paid>0)out.push(row(v.invoice_date,tl(v,v.paid),'تحصيلات_العملاء',C[v.client_id],'تحصيل فاتورة '+v.invoice_no))});
    P.forEach(function(v){if(v.paid>0)out.push(row(v.invoice_date,-tl(v,v.paid),'مدفوعات_الموردين',U[v.supplier_id],'سداد فاتورة '+v.invoice_no))});
    return out}
  return[];
}
var mgRpc=callRpc;
callRpc=async function(name,args){if(name!=='rlx_sales_mix')return mgRpc(name,args);
  var S=await mgC('sales'),I=mgNames(await mgC('items')),C=mgNames(await mgC('clients')),from=new Date();from.setMonth(from.getMonth()-((args&&args.p_months)||1)+1,1);
  var f=from.toLocaleDateString('en-CA'),P={},K={};
  S.filter(function(v){return v.invoice_date>=f}).forEach(function(v){var r=Number(v.rate||1);K[C[v.client_id]]=(K[C[v.client_id]]||0)+v.total*r;(v.lines||[]).forEach(function(l){P[I[l.item_id]]=(P[I[l.item_id]]||0)+l.quantity*l.price*r})});
  var g=function(o){var l=Object.keys(o).map(function(n){return{name:n,value:o[n]}}).sort(function(x,y){return y.value-x.value});return{total:l.reduce(function(s,x){return s+x.value},0),items:l.slice(0,(args&&args.p_top)||5)}};
  return{products:g(P),clients:g(K)}};
// روابط صفحات لم تُنقل بعد تفتح شاشة MGCHEM المقابلة
var MG_LINK={returns:'sales','returns-list':'sales','purchase-returns':'purchases',treasuries:'treasury',attendance:'payroll','sales-sheet':'sales',users:'users'};
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;var m=/^([\w-]+)\.html/.exec(a.getAttribute('href'));if(m&&MG_LINK[m[1]]){e.preventDefault();location.href='app.html#'+MG_LINK[m[1]]}},true);

// ===== مخازن ROLLEX: عرض فقط من stock_movements =====
var mgGet2=getTable,mgIns2=insertRow,mgDel2=deleteRows;
var MG_STOCKMSG='سجّل حركة المخزون من شاشة "كل الأرصدة"';
getTable=async function(t,o){
  if(t==='warehouses')return(await mgGet2(t,o)).map(function(w){var main=['خامات','حبيبات بلاستيك','تغليف'].indexOf(w.name)>-1;return Object.assign({},w,{type:main?'main_raw':'',kind:''})});
  var fg=t==='finished_goods_movements';if(!fg&&t!=='raw_material_movements')return mgGet2(t,o);
  var I={};(await mgAll('items')).forEach(function(i){I[i.id]=i});
  return(await mgAll('stock_movements')).filter(function(m){var i=I[m.item_id];return i&&fg===(i.item_type==='finished'||i.item_type==='semi')&&i.item_type!=='marketing'}).map(function(m){var i=I[m.item_id];
    return{id:m.id,material_id:m.item_id,product_id:m.item_id,product_name:i.name,warehouse_id:m.warehouse_id,type:m.move_type==='out'?'منصرف':'وارد',quantity:m.quantity,movement_date:m.move_date,created_at:m.created_at,reference:m.notes||(m.lot_no?'دفعة '+m.lot_no:''),notes:m.notes}})};
insertRow=async function(t,p){if(/_movements$/.test(t))throw new Error(MG_STOCKMSG);return mgIns2(t,p)};
deleteRows=async function(t,c,v){if(/_movements$/.test(t))throw new Error(MG_STOCKMSG);return mgDel2(t,c,v)};
