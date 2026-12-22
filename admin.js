import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, collection, getDocs, query, where, doc, updateDoc, orderBy, limit } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { getFunctions, httpsCallable } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-functions.js";
import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig, "starOttAdmin");
const auth = getAuth(app), db = getFirestore(app);
const functions = getFunctions(app, "asia-south1");
const call = name => httpsCallable(functions, name);
const $ = id => document.getElementById(id);
const ADMIN_EMAIL = "dahiyabantu@gmail.com";

function msg(id, text){ $(id).textContent = text; }
async function isAdmin(user){
  if (!user || user.email?.toLowerCase() !== ADMIN_EMAIL) return false;
  const result = await call("adminCheck")({});
  return result.data?.authorized === true;
}
function showApp(user){
  $("loginCard").hidden = true; $("app").hidden = false; $("who").textContent = user.email;
  loadDashboard();
}
$("loginForm").addEventListener("submit", async e=>{
  e.preventDefault(); msg("loginMsg","Login जाँचा जा रहा है...");
  try{
    const cred = await signInWithEmailAndPassword(auth,$("email").value.trim(),$("password").value);
    if(!await isAdmin(cred.user)){ await signOut(auth); throw new Error("Admin permission नहीं मिली।"); }
    showApp(cred.user); msg("loginMsg","");
  }catch(err){msg("loginMsg",err.message || "Login असफल।");}
});
$("logout").onclick=()=>signOut(auth);
onAuthStateChanged(auth,async user=>{
  if(!user){$("app").hidden=true;$("loginCard").hidden=false;return;}
  try{if(await isAdmin(user))showApp(user);else await signOut(auth);}catch{await signOut(auth);}
});
document.querySelectorAll("nav button").forEach(b=>b.onclick=()=>{
  document.querySelectorAll(".tab").forEach(t=>t.hidden=true); $(b.dataset.tab).hidden=false;
  if(b.dataset.tab==="customers")loadCustomers();
  if(b.dataset.tab==="payments")loadPayments();
  if(b.dataset.tab==="plans")loadPlans();
});
$("refresh").onclick=loadDashboard;
async function loadDashboard(){
  try{const d=(await call("getDashboard")({})).data;
    $("totalCustomers").textContent=d.totalCustomers;$("activeCustomers").textContent=d.activeCustomers;$("pendingPayments").textContent=d.pendingPayments;
  }catch(e){msg("overviewMsg",e.message);}
}
async function loadCustomers(){
  try{
    const snap=await getDocs(query(collection(db,"customers"),limit(100)));
    $("customerRows").innerHTML="";
    snap.forEach(s=>{const c=s.data(),tr=document.createElement("tr");
      const vals=[c.name||"—",c.email||"—",c.accountStatus||"—",c.expiryDate||"—"];
      vals.forEach(v=>{const td=document.createElement("td");td.textContent=v;tr.append(td);});
      const td=document.createElement("td"),btn=document.createElement("button");btn.className="small";btn.textContent=c.accountStatus==="active"?"Suspend":"Activate";
      btn.onclick=async()=>{try{await call("setCustomerStatus")({uid:s.id,status:c.accountStatus==="active"?"suspended":"active"});loadCustomers();}catch(e){msg("customerMsg",e.message);}};
      td.append(btn);tr.append(td);$("customerRows").append(tr);
    });
  }catch(e){msg("customerMsg",e.message);}
}
$("customerForm").onsubmit=async e=>{
  e.preventDefault();msg("customerMsg","ग्राहक बनाया जा रहा है...");
  try{const r=await call("createCustomer")({name:$("cName").value,email:$("cEmail").value,mobile:$("cMobile").value,password:$("cPassword").value,planId:$("cPlan").value});
    msg("customerMsg","Customer बन गया। UID: "+r.data.uid);e.target.reset();loadCustomers();
  }catch(err){msg("customerMsg",err.message);}
};
async function loadPayments(){
  try{const r=await call("listPayments")({});$("paymentRows").innerHTML="";
    r.data.payments.forEach(p=>{const tr=document.createElement("tr");
      [p.customerUid,p.amount,p.utr,p.status].forEach(v=>{const td=document.createElement("td");td.textContent=v??"—";tr.append(td);});
      const td=document.createElement("td");
      if(p.status==="pending"){for(const status of ["approved","rejected"]){const b=document.createElement("button");b.className="small "+(status==="rejected"?"danger":"");b.textContent=status==="approved"?"Approve":"Reject";b.onclick=async()=>{try{await call("reviewPayment")({paymentId:p.id,status});msg("paymentMsg","Payment "+status);loadPayments();}catch(e){msg("paymentMsg",e.message);}};td.append(b);}}
      tr.append(td);$("paymentRows").append(tr);
    });
  }catch(e){msg("paymentMsg",e.message);}
}
$("loadPayments").onclick=loadPayments;
$("planForm").onsubmit=async e=>{
  e.preventDefault();try{const r=await call("createPlan")({name:$("pName").value,price:Number($("pPrice").value),days:Number($("pDays").value)});
    msg("planMsg","Plan बन गया। ID: "+r.data.id);e.target.reset();loadPlans();
  }catch(err){msg("planMsg",err.message);}
};
async function loadPlans(){
  try{const snap=await getDocs(query(collection(db,"plans"),limit(100)));$("planRows").innerHTML="";
    snap.forEach(s=>{const p=s.data(),tr=document.createElement("tr");[s.id,p.name,"₹"+p.price,p.days,p.active?"Yes":"No"].forEach(v=>{const td=document.createElement("td");td.textContent=v;tr.append(td);});$("planRows").append(tr);});
  }catch(e){msg("planMsg",e.message);}
}