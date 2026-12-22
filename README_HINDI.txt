STAR CABLE NETWORK OTT - Admin Panel package

इस पैकेज में:
- admin.html / admin.css / admin.js : Admin वेबसाइट
- firebase-config.js : Firebase Web App config
- functions/ : सुरक्षित Firebase Cloud Functions
- firestore.rules : Firestore security rules

महत्वपूर्ण:
यह पैकेज तैयार source code है; Firebase project में deploy/configure किए बिना live नहीं होगा।
किसी भी ग्राहक का भुगतान approve करने से पहले UTR/बैंक ऐप में वास्तविक जमा जाँचें।
यह package अपने आप UPI भुगतान verify नहीं करता; यह Admin द्वारा manual review और approval करता है।

SETUP (कंप्यूटर पर Firebase CLI की जरूरत):
1. Firebase Console में Authentication > Sign-in method > Email/Password enable करें।
2. Authentication > Users में dahiyabantu@gmail.com के लिए Admin user बनाएं (या पहले से है तो रखें)।
3. उस Admin user का UID कॉपी करें।
4. Firestore Database में admins नाम का collection बनाएं। Document ID में वही UID रखें।
   Fields: role = "admin" (string), active = true (boolean).
   Admin document केवल Firebase Console से बनाएं; public website से नहीं।
5. firebase-config.js में Firebase Console > Project settings > Web app की apiKey और appId भरें।
6. Firebase CLI से project चुनें: firebase use star-cable-network-ott
7. इस package की firestore.rules को Firestore Rules में deploy करें।
8. functions folder में dependencies install और deploy करें:
   cd functions
   npm install
   cd ..
   firebase deploy --only functions
9. admin.html, admin.css, admin.js, firebase-config.js को GitHub repository के root में upload करें।
10. GitHub Pages update होने के बाद खोलें:
    https://9813084512.github.io/star-cable-network-ott-1/admin.html

पहली बार ग्राहक बनाने से पहले एक test plan बनाएं और test customer पर जाँचें।

सीमाएँ / अगला integration:
- Payment request ग्राहक app से payments collection में भेजने वाला सुरक्षित callable function अभी इस starter package में शामिल नहीं है।
- Existing customer login code को expiryDate के आधार पर subscription expiry check करने के लिए update करना होगा।
- Customer password reset के लिए Firebase email reset link इस्तेमाल करें।
- Cloud Functions deploy करने के लिए Firebase project में billing/Blaze plan की आवश्यकता पड़ सकती है।
- Rules deploy करने से पहले अपने existing customer website की read/write जरूरतों का परीक्षण करें; ये restrictive rules हैं और पुराने direct client writes बंद करेंगे।
- Customer creation में optional plan ID देने पर subscription तत्काल active हो जाती है। बिना plan ID के subscription inactive रहेगी।
- Production में temporary password को ग्राहक तक सुरक्षित माध्यम से पहुँचाएं; इसे सार्वजनिक जगह न लिखें।
