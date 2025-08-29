// نستخدم dynamic import لمكتبة node-fetch
const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));

// هذه هي الدالة الرئيسية التي ستنفذها Vercel
module.exports = async (req, res) => {
    // احصل على التاريخ من الرابط الذي سيتم طلبه
    // مثال: /api/matches?date=2025-08-29
    const { date } = req.query;

    if (!date) {
        return res.status(400).json({ error: 'Date parameter is required' });
    }

    const filgoalUrl = `https://www.filgoal.com/matches/ajaxlist?date=${date}`;

    try {
        const filgoalResponse = await fetch(filgoalUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
                'X-Requested-With': 'XMLHttpRequest',
                'Referer': `https://www.filgoal.com/matches/?date=${date}`
            }
        });

        if (!filgoalResponse.ok) {
            throw new Error(`FilGoal server responded with status: ${filgoalResponse.status}`);
        }

        const data = await filgoalResponse.json();

        // *** أهم جزء لحل مشكلة CORS ***
        // سنضيف هذه الرؤوس (Headers) للسماح لموقعك على InfinityFree بالوصول للبيانات
        res.setHeader('Access-Control-Allow-Origin', '*'); // يسمح لأي موقع بالوصول. يمكنك تغييره لرابط موقعك لمزيد من الأمان
        res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
        res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate'); // تخزين مؤقت لمدة 60 ثانية

        // أعد إرسال الرد الأصلي من FilGoal
        res.status(200).json(data);

    } catch (error) {
        console.error("Vercel Function Error:", error.message);
        // أرسل رسالة خطأ مع إضافة رؤوس CORS أيضًا
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.status(500).json({ error: 'Failed to fetch data from FilGoal.' });
    }
};