// /api/predictions.js

// قم باستيراد Firebase Admin SDK
// تأكد من أنك قمت بتثبيته في مشروعك: npm install firebase-admin
import admin from 'firebase-admin';

// --- تهيئة Firebase Admin ---
// **هام جداً:** يجب أن تضع بيانات حساب الخدمة (Service Account)
// كـ Environment Variables في إعدادات مشروعك على Vercel.
// لا تكتبها مباشرة في الكود أبداً!
// Vercel ENV VARS:
// FIREBASE_PROJECT_ID
// FIREBASE_CLIENT_EMAIL
// FIREBASE_PRIVATE_KEY (انسخ القيمة كاملة كما هي، بما في ذلك -----BEGIN... و -----END...)
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
    }),
    databaseURL: 'https://match-analyst-default-rdb.firebaseio.com', // تأكد من أنه نفس الرابط في تطبيقك
  });
}

const db = admin.database();

// **مفتاح الأمان السري**
// قم بإنشاء سلسلة نصية عشوائية طويلة وضعها كـ Environment Variable
// في Vercel باسم `API_SECRET_KEY`
const API_SECRET_KEY = process.env.API_SECRET_KEY;

export default async function handler(req, res) {
  // --- خطوة التأمين ---
  const providedApiKey = req.headers.authorization?.split(' ')[1];
  if (!providedApiKey || providedApiKey !== API_SECRET_KEY) {
    return res.status(401).json({ status: 'error', message: 'Unauthorized' });
  }

  // --- التعامل مع طلب الحذف (DELETE) ---
  if (req.method === 'DELETE') {
    try {
      const { userId, predictionId } = req.body;
      if (!userId || !predictionId) {
        return res.status(400).json({ status: 'error', message: 'Missing userId or predictionId.' });
      }
      
      const predictionRef = db.ref(`/predictionHistory/${userId}/${predictionId}`);
      await predictionRef.remove(); // .remove() هو الأفضل للحذف

      return res.status(200).json({ status: 'success', message: 'Prediction deleted successfully.' });

    } catch (error) {
      console.error('DELETE Error:', error);
      return res.status(500).json({ status: 'error', message: 'Failed to delete prediction.', details: error.message });
    }
  }

  // --- التعامل مع طلب المراجعة (POST) ---
  if (req.method === 'POST') {
    try {
        const { reviewData } = req.body;
        if (!reviewData || !Array.isArray(reviewData)) {
            return res.status(400).json({ status: 'error', message: 'Missing or invalid reviewData.' });
        }
        
        const reviewsRef = db.ref('/predictionReviews');
        await reviewsRef.push({ 
            reviews: reviewData, 
            timestamp: new Date().toISOString() 
        });

        return res.status(200).json({ status: 'success', message: 'Review logged successfully.' });

    } catch (error) {
        console.error('POST Error:', error);
        return res.status(500).json({ status: 'error', message: 'Failed to log review.', details: error.message });
    }
  }

  // إذا كان نوع الطلب غير مدعوم
  res.setHeader('Allow', ['DELETE', 'POST']);
  res.status(405).end(`Method ${req.method} Not Allowed`);
}