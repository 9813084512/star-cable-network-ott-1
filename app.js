
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";

import {
  getAuth,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import {
  getFirestore,
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// FIREBASE CONFIGURATION
const firebaseConfig = {
  apiKey: "AIzaSyD9OnROLgfr19Z4BxnJbfY6jNrNkBzvwnQ",
  authDomain: "star-cable-network-ott.firebaseapp.com",
  projectId: "star-cable-network-ott",
  storageBucket: "star-cable-network-ott.firebasestorage.app",
  messagingSenderId: "682030983628",
  appId: "1:682030983628:web:17684cf2a190b9ec421569",
  measurementId: "G-2BDJ8LFQGP"
};

// INITIALIZE FIREBASE
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let currentCustomer = null;
let currentMovieURL = null;

// SAFE HTML
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, function(char) {
    return {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    }[char];
  });
}

// CUSTOMER LOGIN
async function login() {
  const email = document.getElementById("customerId").value.trim();
  const password = document.getElementById("password").value;
  const message = document.getElementById("message");

  if (!email || !password) {
    message.textContent = "Email और Password भरें।";
    return;
  }

  message.textContent = "Login हो रहा है...";

  try {
    const result = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    const user = result.user;

    const customerRef = doc(db, "customers", user.uid);
    const customerSnap = await getDoc(customerRef);

    if (!customerSnap.exists()) {
      await signOut(auth);
      message.textContent = "Customer Record नहीं मिला।";
      return;
    }

    const customer = customerSnap.data();

    if (customer.accountStatus !== "active") {
      await signOut(auth);
      message.textContent = "आपका Account Active नहीं है।";
      return;
    }

    if (customer.subscriptionStatus !== "active") {
      await signOut(auth);
      message.textContent = "आपकी Subscription Active नहीं है।";
      return;
    }

    currentCustomer = customer;

    document.querySelector(".login").style.display = "none";

    showCategory("all");

  } catch (error) {
    console.error("Firebase Login Error:", error);
    message.textContent = "Login Error: " + error.code;
  }
}

// FORGOT PASSWORD
async function resetPassword() {
  const email = document.getElementById("customerId").value.trim();
  const message = document.getElementById("message");

  if (!email) {
    message.textContent = "पहले अपना Registered Gmail डालें।";
    return;
  }

  message.textContent = "Reset Link भेजा जा रहा है...";

  try {
    await sendPasswordResetEmail(auth, email);

    message.textContent =
      "Password Reset Link Gmail पर भेज दिया गया है।";

  } catch (error) {
    console.error("Firebase Password Reset Error:", error);
    message.textContent = "Firebase Error: " + error.code;
  }
}

// STOP MOVIE
function stopMovie() {
  const video = document.getElementById("starMoviePlayer");

  if (video) {
    video.pause();
    video.removeAttribute("src");
    video.load();
  }

  if (currentMovieURL) {
    URL.revokeObjectURL(currentMovieURL);
    currentMovieURL = null;
  }
}

// MOVIE GALLERY
function showCategory(category) {
  const content = document.getElementById("content");

  if (!currentCustomer) {
    content.textContent = "पहले Customer Login करें।";
    return;
  }

  stopMovie();

  if (category === "movie") {

    content.innerHTML = `
      <h2>🎬 Movies Collection</h2>

      <div class="movie-gallery">

        <div class="movie-card">

          <div class="poster poster-one">
            <span>⭐ STAR OTT</span>
            <h2>AAP MUJHE ACHE</h2>
            <p>EXCLUSIVE MOVIE</p>
          </div>

          <h3>AAP MUJHE ACHE</h3>

          <p>Format: MP4</p>

          <button
            type="button"
            onclick="playMovie()">
            ▶ Play Movie
          </button>

        </div>

      </div>
    `;

  } else if (category === "series") {

    content.innerHTML = `
      <h2>📺 Web Series</h2>
      <p>Web Series जल्द उपलब्ध होंगी।</p>
    `;

  } else {

    content.innerHTML = `
      <h2>⭐ STAR OTT Home</h2>

      <p>Movies और Web Series</p>

      <button onclick="showCategory('movie')">
        🎬 Movies देखें
      </button>

      <button onclick="showCategory('series')">
        📺 Web Series देखें
      </button>
    `;
  }
}

// MP4 MOVIE PLAYER
function playMovie() {
  if (!currentCustomer) {
    alert("पहले Customer Login करें।");
    return;
  }

  stopMovie();

  const content = document.getElementById("content");

  content.innerHTML = `
    <div class="movie-player">

      <h2>🎬 AAP MUJHE ACHE</h2>

      <p>मोबाइल से MP4 वीडियो चुनें:</p>

      <input
        type="file"
        id="localMovie"
        accept="video/mp4,video/*"
      >

      <video
        id="starMoviePlayer"
        controls
        controlsList="nodownload"
        disablePictureInPicture
        playsinline
        preload="metadata"
        tabindex="0"
      >
        आपका डिवाइस वीडियो सपोर्ट नहीं करता।
      </video>

      <p id="playerMessage">
        वीडियो चुनने के बाद Play दबाएँ।
      </p>

      <button
        type="button"
        onclick="showCategory('movie')">
        ← Movies पर वापस जाएँ
      </button>

    </div>
  `;

  const fileInput = document.getElementById("localMovie");
  const video = document.getElementById("starMoviePlayer");
  const message = document.getElementById("playerMessage");

  fileInput.addEventListener("change", function() {
    const file = this.files[0];

    if (!file) return;

    if (!file.type.startsWith("video/")) {
      message.textContent = "कृपया MP4 वीडियो चुनें।";
      return;
    }

    if (currentMovieURL) {
      URL.revokeObjectURL(currentMovieURL);
    }

    currentMovieURL = URL.createObjectURL(file);

    video.src = currentMovieURL;
    video.load();

    message.textContent =
      "वीडियो तैयार है। Play दबाएँ।";

    video.focus();
  });

  video.addEventListener("error", function() {
    message.textContent =
      "वीडियो चलाने में समस्या आई। दूसरी MP4 फाइल आजमाएँ।";
  });

  video.addEventListener("ended", function() {
    message.textContent = "वीडियो समाप्त हो गया।";
  });
}

// GOOGLE TV MEDIA REMOTE CONTROLS
document.addEventListener("keydown", function(event) {
  const video = document.getElementById("starMoviePlayer");

  if (!video) return;

  if (event.key === "MediaPlayPause") {
    event.preventDefault();

    video.paused
      ? video.play().catch(() => {})
      : video.pause();
  }

  if (event.key === "MediaPlay") {
    event.preventDefault();
    video.play().catch(() => {});
  }

  if (event.key === "MediaPause") {
    event.preventDefault();
    video.pause();
  }

  if (
    event.key === "ArrowRight" &&
    document.activeElement === video
  ) {
    event.preventDefault();

    video.currentTime = Math.min(
      video.duration || 0,
      video.currentTime + 10
    );
  }

  if (
    event.key === "ArrowLeft" &&
    document.activeElement === video
  ) {
    event.preventDefault();

    video.currentTime = Math.max(
      0,
      video.currentTime - 10
    );
  }

  if (event.key === "Escape" || event.key === "Backspace") {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      showCategory("movie");
    }
  }
});

// CONNECT HTML BUTTONS
window.login = login;
window.resetPassword = resetPassword;
window.showCategory = showCategory;
window.playMovie = playMovie;
