
const {onCall, HttpsError} = require("firebase-functions/v2/https");
const {initializeApp} = require("firebase-admin/app");
const {getAuth} = require("firebase-admin/auth");
const {getFirestore, FieldValue, Timestamp} = require("firebase-admin/firestore");

initializeApp();

const db = getFirestore();
const auth = getAuth();
const ADMIN_EMAIL = "dahiyabantu@gmail.com";

async function requireAdmin(req) {
  if (!req.auth) {
    throw new HttpsError("unauthenticated", "पहले Admin Login करें।");
  }

  const user = await auth.getUser(req.auth.uid);

  if ((user.email || "").toLowerCase() !== ADMIN_EMAIL) {
    throw new HttpsError("permission-denied", "Admin अनुमति नहीं है।");
  }

  const a = await db.collection("admins").doc(req.auth.uid).get();

  if (!a.exists || a.data().active !== true || a.data().role !== "admin") {
    throw new HttpsError("permission-denied", "Admin record सक्रिय नहीं है।");
  }

  return user;
}

exports.adminCheck = onCall(async (req) => {
  await requireAdmin(req);
  return {authorized: true};
});

exports.createCustomer = onCall(async (req) => {
  await requireAdmin(req);

  const {name, email, mobile = "", password, planId = ""} = req.data || {};

  if (!name || !email || !password || password.length < 8) {
    throw new HttpsError("invalid-argument", "नाम, Gmail और कम से कम 8 अक्षर का पासवर्ड जरूरी है।");
  }

  const user = await auth.createUser({
    email: email.trim().toLowerCase(),
    password,
    displayName: name
  });

  const now = new Date();
  let expiry = null;
  let subscriptionStatus = "inactive";
  let planName = "";

  if (planId) {
    const ps = await db.collection("plans").doc(planId).get();

    if (!ps.exists || ps.data().active !== true) {
      throw new HttpsError("not-found", "Active Plan ID नहीं मिला।");
    }

    const p = ps.data();
    expiry = Timestamp.fromDate(new Date(now.getTime() + p.days * 86400000));
    subscriptionStatus = "active";
    planName = p.name;
  }

  await db.collection("customers").doc(user.uid).set({
    name,
    email: email.trim().toLowerCase(),
    mobile,
    accountStatus: "active",
    subscriptionStatus,
    planId: planId || null,
    planName,
    expiryDate: expiry,
    createdAt: FieldValue.serverTimestamp()
  });

  return {uid: user.uid};
});

exports.setCustomerStatus = onCall(async (req) => {
  await requireAdmin(req);
  const {uid, status} = req.data || {};

  if (!uid || !["active", "suspended"].includes(status)) {
    throw new HttpsError("invalid-argument", "Invalid customer status");
  }

  await db.collection("customers").doc(uid).update({
    accountStatus: status,
    updatedAt: FieldValue.serverTimestamp()
  });

  return {ok: true};
});

exports.createPlan = onCall(async (req) => {
  await requireAdmin(req);
  const {name, price, days} = req.data || {};

  if (!name || !Number.isFinite(price) || price < 1 || !Number.isInteger(days) || days < 1) {
    throw new HttpsError("invalid-argument", "Plan details सही भरें।");
  }

  const ref = await db.collection("plans").add({
    name,
    price,
    days,
    active: true,
    createdAt: FieldValue.serverTimestamp()
  });

  return {id: ref.id};
});

exports.listPayments = onCall(async (req) => {
  await requireAdmin(req);

  const snap = await db.collection("payments")
    .where("status", "==", "pending")
    .limit(100)
    .get();

  return {
    payments: snap.docs.map(d => ({
      id: d.id,
      ...d.data(),
      createdAt: d.data().createdAt?.toDate?.().toISOString() || null
    }))
  };
});

exports.reviewPayment = onCall(async (req) => {
  await requireAdmin(req);
  const {paymentId, status} = req.data || {};

  if (!paymentId || !["approved", "rejected"].includes(status)) {
    throw new HttpsError("invalid-argument", "Invalid payment review");
  }

  await db.runTransaction(async (tx) => {
    const pref = db.collection("payments").doc(paymentId);
    const p = await tx.get(pref);

    if (!p.exists || p.data().status !== "pending") {
      throw new HttpsError("failed-precondition", "Payment pending नहीं है।");
    }

    const data = p.data();

    tx.update(pref, {
      status,
      reviewedAt: FieldValue.serverTimestamp(),
      reviewedBy: req.auth.uid
    });

    if (status === "approved") {
      const customerRef = db.collection("customers").doc(data.customerUid);
      const c = await tx.get(customerRef);

      if (!c.exists) {
        throw new HttpsError("not-found", "Customer record नहीं मिला।");
      }

      const plan = await tx.get(db.collection("plans").doc(data.planId));

      if (!plan.exists || plan.data().active !== true) {
        throw new HttpsError("not-found", "Active plan नहीं मिला।");
      }

      const days = plan.data().days;
      const old = c.data().expiryDate?.toDate?.() || new Date();
      const start = old > new Date() ? old : new Date();

      tx.update(customerRef, {
        subscriptionStatus: "active",
        planId: data.planId,
        planName: plan.data().name,
        expiryDate: Timestamp.fromDate(
          new Date(start.getTime() + days * 86400000)
        )
      });
    }
  });

  return {ok: true};
});

exports.getDashboard = onCall(async (req) => {
  await requireAdmin(req);

  const [all, active, pending] = await Promise.all([
    db.collection("customers").count().get(),
    db.collection("customers").where("accountStatus", "==", "active").count().get(),
    db.collection("payments").where("status", "==", "pending").count().get()
  ]);

  return {
    totalCustomers: all.data().count,
    activeCustomers: active.data().count,
    pendingPayments: pending.data().count
  };
});
