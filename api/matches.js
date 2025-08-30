// استيراد مكتبة node-fetch بالطريقة المتوافقة
const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));

// هذه هي الدالة الرئيسية التي ستنفذها Vercel
module.exports = async (req, res) => {
    // -------------------------------------------------------------------------
    // 1. إعداد رؤوس CORS (مهم جدًا)
    // -------------------------------------------------------------------------
    // اسمح لموقعك المحدد على InfinityFree (استبدله برابط موقعك الفعلي)
    // استخدام '*' جيد للاختبار، ولكن تحديد نطاقك أفضل للإنتاج.
    res.setHeader('Access-Control-Allow-Origin', '*'); 
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');

    // -------------------------------------------------------------------------
    // 2. معالجة طلبات الاستطلاع (Preflight OPTIONS requests)
    // -------------------------------------------------------------------------
    if (req.method === 'OPTIONS') {
        // إذا كان الطلب من نوع OPTIONS، نرد بنجاح وننتهي.
        return res.status(200).end();
    }
    
    // -------------------------------------------------------------------------
    // 3. التحقق من صحة المدخلات
    // -------------------------------------------------------------------------
    const { date } = req.query;
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        // تحقق من وجود التاريخ وأنه بالتنسيق الصحيح YYYY-MM-DD
        return res.status(400).json({ error: 'Date parameter is required in YYYY-MM-DD format.' });
    }

    // -------------------------------------------------------------------------
    // 4. بناء وإرسال الطلب إلى FilGoal
    // -------------------------------------------------------------------------
    const filgoalUrl = `https://www.filgoal.com/matches/ajaxlist?date=${date}`;
    console.log(`[Vercel Function] Forwarding request to: ${filgoalUrl}`);

    try {
        const filgoalResponse = await fetch(filgoalUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
                'X-Requested-With': 'XMLHttpRequest',
                'Referer': `https://www.filgoal.com/matches/?date=${date}`
            }
        });

        // تحقق مما إذا كان رد FilGoal ناجحًا
        if (!filgoalResponse.ok) {
            // حاول قراءة نص الخطأ من FilGoal إذا كان متاحًا
            const errorText = await filgoalResponse.text();
            throw new Error(`FilGoal server responded with status: ${filgoalResponse.status}. Body: ${errorText}`);
        }

        const data = await filgoalResponse.json();
        
        // -------------------------------------------------------------------------
        // 5. إرسال الرد الناجح
        // -------------------------------------------------------------------------
        // إضافة رأس للتخزين المؤقت لتحسين الأداء
        res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300'); // تخزين لمدة 60 ثانية

        // إرسال البيانات المستلمة من FilGoal إلى المستخدم
        res.status(200).json(data);

    } catch (error) {
        // -------------------------------------------------------------------------
        // 6. معالجة الأخطاء
        // -------------------------------------------------------------------------
        console.error("[Vercel Function Error]", error);
        
        // أرسل رسالة خطأ واضحة
        res.status(500).json({ 
            error: 'An internal error occurred while fetching data from FilGoal.',
            details: error.message 
        });
    }
};