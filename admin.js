
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";

import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import {
  getFirestore,
  collection,
  getDocs,
  query,
  limit
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

import {
  getFunctions,
  httpsCallable
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-functions.js";

import { firebaseConfig } from "./firebase-config.js";

// Firebase Setup
const app = initializeApp(firebaseConfig, "starOttAdmin");
const auth = getAuth(app);
const db = getFirestore(app);

// Default Firebase Functions Region: us-central1
const functions = getFunctions(app);
const call = name => httpsCallable(functions, name);

const $ = id => document.getElementById(id);
const ADMIN_EMAIL = "dahiyabantu@gmail.com";

// Message
function msg(id, text) {
  $(id).textContent = text;
}

// Admin Verification
async function isAdmin(user) {
  if (!user || user.email?.toLowerCase() !== ADMIN_EMAIL) {
    return false;
  }

  const result = await call("adminCheck")({});
  return result.data?.authorized === true;
}

// Show Admin Dashboard
function showApp(user) {
  $("loginCard").hidden = true;
  $("app").hidden = false;
  $("who").textContent = user.email;
  loadDashboard();
}

// Admin Login
$("loginForm").addEventListener("submit", async e => {
  e.preventDefault();

  msg("loginMsg", "Login जाँचा जा रहा है...");

  try {
    const cred = await signInWithEmailAndPassword(
      auth,
      $("email").value.trim(),
      $("password").value
    );

    if (!await isAdmin(cred.user)) {
      await signOut(auth);
      throw new Error("Admin permission नहीं मिली।");
    }

    showApp(cred.user);
    msg("loginMsg", "");

  } catch (err) {
    msg("loginMsg", err.message || "Login असफल।");
  }
});

// Logout
$("logout").onclick = () => signOut(auth);

// Login State
onAuthStateChanged(auth, async user => {
  if (!user) {
    $("app").hidden = true;
    $("loginCard").hidden = false;
    return;
  }

  try {
    if (await isAdmin(user)) {
      showApp(user);
    } else {
      await signOut(auth);
    }
  } catch {
    await signOut(auth);
  }
});

// Navigation
document.querySelectorAll("nav button").forEach(button => {
  button.onclick = () => {
    document.querySelectorAll(".tab").forEach(tab => {
      tab.hidden = true;
    });

    $(button.dataset.tab).hidden = false;

    if (button.dataset.tab === "customers") loadCustomers();
    if (button.dataset.tab === "payments") loadPayments();
    if (button.dataset.tab === "plans") loadPlans();
  };
});

// Dashboard
$("refresh").onclick = loadDashboard;

async function loadDashboard() {
  try {
    const d = (await call("getDashboard")({})).data;

    $("totalCustomers").textContent = d.totalCustomers;
    $("activeCustomers").textContent = d.activeCustomers;
    $("pendingPayments").textContent = d.pendingPayments;

    msg("overviewMsg", "");

  } catch (e) {
    msg("overviewMsg", e.message);
  }
}

// Customer Management
async function loadCustomers() {
  try {
    const snap = await getDocs(
      query(collection(db, "customers"), limit(100))
    );

    $("customerRows").innerHTML = "";

    snap.forEach(s => {
      const c = s.data();
      const tr = document.createElement("tr");

      let expiry = "—";

      if (c.expiryDate?.toDate) {
        expiry = c.expiryDate.toDate().toLocaleDateString("en-IN");
      }

      const values = [
        c.name || "—",
        c.email || "—",
        c.accountStatus || "—",
        expiry
      ];

      values.forEach(value => {
        const td = document.createElement("td");
        td.textContent = value;
        tr.append(td);
      });

      const td = document.createElement("td");
      const btn = document.createElement("button");

      btn.className = "small";
      btn.textContent =
        c.accountStatus === "active" ? "Suspend" : "Activate";

      btn.onclick = async () => {
        try {
          await call("setCustomerStatus")({
            uid: s.id,
            status:
              c.accountStatus === "active" ? "suspended" : "active"
          });

          loadCustomers();

        } catch (e) {
          msg("customerMsg", e.message);
        }
      };

      td.append(btn);
      tr.append(td);
      $("customerRows").append(tr);
    });

  } catch (e) {
    msg("customerMsg", e.message);
  }
}

// Create Customer
$("customerForm").onsubmit = async e => {
  e.preventDefault();

  msg("customerMsg", "ग्राहक बनाया जा रहा है...");

  try {
    const r = await call("createCustomer")({
      name: $("cName").value.trim(),
      email: $("cEmail").value.trim(),
      mobile: $("cMobile").value.trim(),
      password: $("cPassword").value,
      planId: $("cPlan").value.trim()
    });

    msg("customerMsg", "Customer बन गया। UID: " + r.data.uid);

    e.target.reset();
    loadCustomers();

  } catch (err) {
    msg("customerMsg", err.message);
  }
};

// Payments
async function loadPayments() {
  try {
    const r = await call("listPayments")({});

    $("paymentRows").innerHTML = "";

    r.data.payments.forEach(p => {
      const tr = document.createElement("tr");

      [p.customerUid, p.amount, p.utr, p.status].forEach(value => {
        const td = document.createElement("td");
        td.textContent = value ?? "—";
        tr.append(td);
      });

      const td = document.createElement("td");

      if (p.status === "pending") {
        for (const status of ["approved", "rejected"]) {
          const button = document.createElement("button");

          button.className =
            "small " + (status === "rejected" ? "danger" : "");

          button.textContent =
            status === "approved" ? "Approve" : "Reject";

          button.onclick = async () => {
            try {
              await call("reviewPayment")({
                paymentId: p.id,
                status
              });

              msg("paymentMsg", "Payment " + status);
              loadPayments();
              loadDashboard();

            } catch (e) {
              msg("paymentMsg", e.message);
            }
          };

          td.append(button);
        }
      }

      tr.append(td);
      $("paymentRows").append(tr);
    });

    if (!r.data.payments.length) {
      msg("paymentMsg", "कोई Pending Payment नहीं है।");
    } else {
      msg("paymentMsg", "");
    }

  } catch (e) {
    msg("paymentMsg", e.message);
  }
}

$("loadPayments").onclick = loadPayments;

// Recharge Plans
$("planForm").onsubmit = async e => {
  e.preventDefault();

  try {
    const r = await call("createPlan")({
      name: $("pName").value.trim(),
      price: Number($("pPrice").value),
      days: Number($("pDays").value)
    });

    msg("planMsg", "Plan बन गया। ID: " + r.data.id);

    e.target.reset();
    loadPlans();

  } catch (err) {
    msg("planMsg", err.message);
  }
};

// Load Recharge Plans
async function loadPlans() {
  try {
    const snap = await getDocs(
      query(collection(db, "plans"), limit(100))
    );

    $("planRows").innerHTML = "";

    snap.forEach(s => {
      const p = s.data();
      const tr = document.createElement("tr");

      [
        s.id,
        p.name,
        "₹" + p.price,
        p.days,
        p.active ? "Yes" : "No"
      ].forEach(value => {
        const td = document.createElement("td");
        td.textContent = value;
        tr.append(td);
      });

      $("planRows").append(tr);
    });

  } catch (e) {
    msg("planMsg", e.message);
  }
}
