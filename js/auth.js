// ─── Constants ─────────────────────────────────────────────────

// ─── Init Auth Form (Login/Signup toggles) ────────────────────
function initAuthUI() {
  const loginForm  = document.getElementById("login-form");
  const signupForm = document.getElementById("signup-form");
  const btnShowLogin  = document.getElementById("show-login");
  const btnShowSignup = document.getElementById("show-signup");

  if (loginForm && signupForm) {
    btnShowSignup?.addEventListener("click", (e) => {
      e.preventDefault();
      loginForm.classList.add("hidden");
      signupForm.classList.remove("hidden");
    });
    btnShowLogin?.addEventListener("click", (e) => {
      e.preventDefault();
      signupForm.classList.add("hidden");
      loginForm.classList.remove("hidden");
    });

    loginForm.addEventListener("submit", handleLogin);
    signupForm.addEventListener("submit", handleSignup);
  }

  const adminLoginForm = document.getElementById("admin-login-form");
  if (adminLoginForm) {
    adminLoginForm.addEventListener("submit", handleLogin);
  }
}

// ─── Login Logic ───────────────────────────────────────────────
async function handleLogin(e) {
  e.preventDefault();
  const form = e.target;
  const btn = form.querySelector('button[type="submit"]');
  const email = form.email.value.trim().toLowerCase();
  const password = form.password.value;
  const remember = form.remember ? form.remember.checked : true;
  const role = form.dataset.role || 'student'; // Defaults to student if not set

  // Domain validation for student and faculty accounts
  if (role === "student") {
    if (!email.endsWith("@s.amity.edu") && !email.endsWith("@amity.edu")) {
      showToast("Use your student email ID (@s.amity.edu)", "error");
      return;
    }
  } else if (role === "faculty") {
    if (!email.endsWith("@blr.amity.edu")) {
      showToast("Use your faculty email ID (@blr.amity.edu)", "error");
      return;
    }
  }

  btn.disabled = true;
  btn.innerHTML = `<span class="loader-spinner" style="width:20px;height:20px;border-width:2px;display:inline-block;"></span>`;

  try {
    const { user } = await AUTH.signIn(email, password);
    let userData = await DB.getUser(user.uid);
    
    // Fallback for manual Firebase accounts where UID doesn't match the seeded ID
    if (!userData && USE_FIREBASE) {
      console.log("UID lookup failed, searching for profile by email...");
      const snap = await db.collection("users").where("email", "==", email).get();
      if (!snap.empty) {
        userData = { id: snap.docs[0].id, ...snap.docs[0].data() };
        // Optional: Update the document ID to match the actual UID for future speed
        // but for now, just setting userData is enough.
      }
    }

    if (!userData) {
      console.warn("Auth successful but Firestore user document missing for email:", email);
      throw new Error("Account authorized but profile data not found. Please contact admin.");
    }

    saveSession({
      userId: userData.uid,
      email: userData.email,
      role: userData.role,
      vendorId: userData.vendorId || null,
      name: userData.name
    }, remember);

    showToast("Login successful! Redirecting...", "success");

    setTimeout(() => {
      if (userData.role === "admin") window.location.href = "admin.html";
      else if (userData.role === "faculty") window.location.href = "faculty.html";
      else window.location.href = "student.html";
    }, 1000);

  } catch (err) {
    console.error(err);
    showToast(err.message || "Invalid credentials", "error");
    btn.disabled = false;
    btn.innerHTML = "Sign In";
  }
}

// ─── Signup Logic ──────────────────────────────────────────────
async function handleSignup(e) {
  e.preventDefault();
  const form = e.target;
  const btn = form.querySelector('button[type="submit"]');
  const name = form.name.value.trim();
  const email = form.email.value.trim();
  const phone = form.phone.value.trim();
  const dob = form.dob.value;
  const password = form.password.value;
  
  // Password criteria validation
  const passwordRegex = /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_\-+={}\[\]:;"'<>,.?/\\|~`]).{8,}$/;
  if (!passwordRegex.test(password)) {
    showToast("Password must be at least 8 characters long, contain at least one capital letter, one number, and one special character.", "error", 5000);
    return;
  }

  const safeEmail = email.toLowerCase();
  const role = form.dataset.role || 'student';

  if (role === "student") {
    if (!safeEmail.endsWith("@s.amity.edu") && !safeEmail.endsWith("@amity.edu")) {
      showToast("Use your student email ID (@s.amity.edu)", "error");
      return;
    }
  } else if (role === "faculty") {
    if (!safeEmail.endsWith("@blr.amity.edu")) {
      showToast("Use your faculty email ID (@blr.amity.edu)", "error");
      return;
    }
  }

  btn.disabled = true;
  btn.innerHTML = `<span class="loader-spinner" style="width:20px;height:20px;border-width:2px;display:inline-block;"></span>`;

  try {
    // 1. Create standard student account
    const { user } = await AUTH.signUp(email, password);
    
    const newUserData = {
      uid: user.uid,
      name, email, phone, dob,
      role: role,
      password: password, // Stored for local dummy auth
      createdAt: new Date().toISOString()
    };

    // 2. Save user basic data
    await DB.setUser(user.uid, newUserData);

    // 3. Keep them logged in
    saveSession({
      userId: user.uid,
      email,
      role: role,
      vendorId: null,
      name
    }, true);

    // 4. Initial signup notification
    await DB.addNotification({
      userId: user.uid,
      type: "success",
      icon: "🎉",
      message: "Welcome to CampusBites! Order your favourites today.",
      read: false,
      createdAt: new Date().toISOString()
    });

    showToast("Account created successfully!", "success");
    setTimeout(() => {
      if (role === "faculty") window.location.href = "faculty.html";
      else window.location.href = "student.html";
    }, 1000);

  } catch (err) {
    showToast(err.message || "Signup failed", "error");
    btn.disabled = false;
    btn.innerHTML = "Create Account";
  }
}

// ─── Google Auth Logic ─────────────────────────────────────────
async function handleGoogleAuth(role) {
  if (typeof firebase === 'undefined' || !firebase.auth) {
    showToast("Firebase Auth is not initialized properly.", "error");
    return;
  }
  
  try {
    const provider = new firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({
      prompt: 'select_account'
    });
    
    showToast("Opening Google Sign-In...", "info");
    const result = await firebase.auth().signInWithPopup(provider);
    const user = result.user;
    
    let userData = await DB.getUser(user.uid);
    let isNewUser = false;
    
    if (!userData) {
      isNewUser = true;
      const emailDomain = user.email.split('@')[1];
      
      // Basic domain check to warn users, but we'll let them in for testing
      if (role === 'student' && !emailDomain.includes('amity.edu')) {
         showToast("Note: Please use your student email ID (@s.amity.edu)", "warning");
      } else if (role === 'faculty' && !emailDomain.includes('blr.amity.edu')) {
         showToast("Note: Please use your faculty email ID (@blr.amity.edu)", "warning");
      }
      
      userData = {
        uid: user.uid,
        name: user.displayName || 'Campus User',
        email: user.email,
        phone: user.phoneNumber || '',
        dob: '', 
        role: role,
        createdAt: new Date().toISOString()
      };
      
      await DB.setUser(user.uid, userData);
      
      await DB.addNotification({
        userId: user.uid,
        type: "success",
        icon: "🎉",
        message: "Welcome to CampusBites! Order your favourites today.",
        read: false,
        createdAt: new Date().toISOString()
      });
    }
    
    saveSession({
      userId: userData.uid,
      email: userData.email,
      role: userData.role || role,
      vendorId: userData.vendorId || null,
      name: userData.name
    }, true);
    
    showToast(isNewUser ? "Google account created successfully!" : "Google Login successful!", "success");
    
    const finalRole = userData.role || role;
    setTimeout(() => {
      if (finalRole === "faculty") window.location.href = "faculty.html";
      else window.location.href = "student.html";
    }, 1000);
    
  } catch (error) {
    if (error.code !== 'auth/popup-closed-by-user') {
      console.error("Google Auth Error:", error);
      showToast(error.message || "Google Sign-In failed", "error");
    }
  }
}

// ─── Role Guard ────────────────────────────────────────────────
// Call this on every protected page load
function protectRoute(requiredRole = null) {
  const session = getSession();
  const path = window.location.pathname;

  // 1. Unauthenticated users get bounced to index
  if (!isSessionValid(session)) {
    if (!path.endsWith("index.html") && path !== "/") {
      window.location.href = "index.html";
    }
    return null;
  }

  // 2. We no longer auto-redirect on index.html so users can freely view the landing page.

  // 3. Ensure role matches
  if (requiredRole && session.role !== requiredRole) {
    if (session.role === "admin") window.location.href = "admin.html";
    else if (session.role === "faculty") window.location.href = "faculty.html";
    else window.location.href = "student.html";
    return session;
  }

  return session;
}

// ─── Logout Helper ─────────────────────────────────────────────
async function performLogout() {
  await AUTH.signOut();
  clearSession();
  window.location.href = "index.html";
}

document.addEventListener("DOMContentLoaded", initAuthUI);
