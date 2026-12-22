import { firebaseConfig, tiktokAuthUrl } from "./firebase-config.js";

const $ = (id) => document.getElementById(id);
const configFields = ["apiKey", "authDomain", "projectId", "appId"];
const isConfigured = configFields.every(
  (field) =>
    typeof firebaseConfig[field] === "string" &&
    firebaseConfig[field].trim() !== "",
);

const authSetupNotice = $("authSetupNotice");
const loginChoices = $("loginChoices");
const accountView = $("accountView");
const loginMessage = $("loginMessage");
const authModeToggle = $("authModeToggle");
const loginTitle = $("loginTitle");
const loginDescription = $("loginDescription");
const googleButton = $("googleLogin");
const googleLoginLabel = $("googleLoginLabel");
const facebookButton = $("facebookLogin");
const facebookLoginLabel = $("facebookLoginLabel");
const tiktokButton = $("tiktokLogin");
const tiktokLoginLabel = $("tiktokLoginLabel");
const tiktokSetupNotice = $("tiktokSetupNotice");
const phoneInput = $("phone");
const phoneForm = $("phoneLogin");
const verificationForm = $("verificationForm");
const verificationInput = $("verificationCode");
const logoutButton = $("logoutButton");
const callbackParams = new URLSearchParams(window.location.hash.slice(1));
const tiktokToken = callbackParams.get("tiktok_token");
const tiktokError = callbackParams.get("tiktok_error");
let isSignUpMode = false;

function setAuthMode(signUp) {
  isSignUpMode = signUp;
  loginTitle.textContent = signUp
    ? "Buat akun Eko Market Radar"
    : "Masuk ke Eko Market Radar";
  loginDescription.textContent = signUp
    ? "Pilih metode daftar. Akun baru dibuat otomatis saat pertama kali berhasil masuk."
    : "Masuk dengan metode yang Anda gunakan saat mendaftar.";
  googleLoginLabel.textContent = signUp
    ? "Daftar atau masuk dengan Google"
    : "Lanjutkan dengan Google";
  facebookLoginLabel.textContent = signUp
    ? "Daftar atau masuk dengan Facebook"
    : "Lanjutkan dengan Facebook";
  tiktokLoginLabel.textContent = signUp
    ? "Daftar atau masuk dengan TikTok"
    : "Lanjutkan dengan TikTok";
  authModeToggle.textContent = signUp
    ? "Sudah punya akun? Masuk"
    : "Belum punya akun? Daftar";
}

authModeToggle.addEventListener("click", () => {
  setAuthMode(!isSignUpMode);
  setMessage("");
});

if (tiktokToken || tiktokError) {
  window.history.replaceState(
    null,
    "",
    window.location.pathname + window.location.search,
  );
}

function setMessage(message) {
  loginMessage.textContent = message;
}

function setLoginControlsDisabled(disabled) {
  for (const control of loginChoices.querySelectorAll("button, input")) {
    control.disabled = disabled;
  }
}

function getUserMessage(error) {
  switch (error.code) {
    case "auth/unauthorized-domain":
      return "Domain situs ini belum diizinkan. Tambahkan domainnya di Firebase Authentication → Settings → Authorized domains.";
    case "auth/popup-blocked":
      return "Popup Google diblokir browser. Izinkan popup untuk situs ini, lalu coba lagi.";
    case "auth/popup-closed-by-user":
      return "Login Google dibatalkan. Anda bisa mencoba lagi kapan saja.";
    case "auth/operation-not-allowed":
      return "Metode login ini belum diaktifkan di Firebase Authentication.";
    case "auth/account-exists-with-different-credential":
      return "Email ini sudah terdaftar dengan metode login lain. Masuk memakai metode tersebut.";
    case "auth/invalid-credential":
      return "Login ditolak oleh penyedia. Periksa konfigurasi provider di Firebase Console.";
    case "auth/invalid-phone-number":
      return "Nomor telepon tidak valid. Gunakan nomor aktif yang diawali +62.";
    case "auth/too-many-requests":
      return "Terlalu banyak percobaan. Tunggu beberapa saat sebelum mencoba lagi.";
    case "auth/captcha-check-failed":
    case "auth/missing-app-credential":
    case "auth/invalid-app-credential":
      return "Verifikasi keamanan gagal. Periksa domain Firebase dan coba lagi.";
    case "auth/network-request-failed":
      return "Koneksi terputus. Periksa internet Anda dan coba lagi.";
    case "auth/invalid-verification-code":
      return "Kode OTP salah atau sudah kedaluwarsa. Periksa SMS dan coba lagi.";
    case "auth/code-expired":
      return "Kode OTP sudah kedaluwarsa. Minta kode baru.";
    default:
      return "Login gagal. Periksa koneksi dan pengaturan Firebase, lalu coba lagi.";
  }
}

if (!isConfigured) {
  authSetupNotice.hidden = false;
  authSetupNotice.textContent =
    "Login belum aktif: lengkapi Firebase di firebase-config.js, aktifkan Google, Facebook, dan Phone di Firebase Console, lalu deploy backend TikTok.";
  setLoginControlsDisabled(true);
} else {
  authSetupNotice.hidden = false;
  authSetupNotice.textContent = "Menghubungkan layanan login…";
  setLoginControlsDisabled(true);
  try {
    const [
      { initializeApp },
      {
        getAuth,
        GoogleAuthProvider,
        FacebookAuthProvider,
        signInWithPopup,
        RecaptchaVerifier,
        signInWithPhoneNumber,
        onAuthStateChanged,
        signOut,
        signInWithCustomToken,
      },
    ] = await Promise.all([
      import("https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js"),
      import("https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js"),
    ]);

    const app = initializeApp(firebaseConfig);
    const auth = getAuth(app);
    auth.languageCode = "id";
    const googleProvider = new GoogleAuthProvider();
    googleProvider.setCustomParameters({ prompt: "select_account" });
    const facebookProvider = new FacebookAuthProvider();
    authSetupNotice.hidden = true;
    setLoginControlsDisabled(false);
    const validTikTokAuthUrl = (() => {
      try {
        return new URL(tiktokAuthUrl).protocol === "https:";
      } catch {
        return false;
      }
    })();
    tiktokButton.disabled = !validTikTokAuthUrl;
    tiktokSetupNotice.hidden = validTikTokAuthUrl;
    if (!validTikTokAuthUrl) {
      tiktokSetupNotice.textContent =
        "TikTok memerlukan Firebase Functions. Deploy backend lalu isi URL-nya di firebase-config.js.";
    }
    let recaptchaVerifier = null;
    let confirmationResult = null;

    onAuthStateChanged(auth, (user) => {
      loginChoices.hidden = Boolean(user);
      accountView.hidden = !user;
      authModeToggle.hidden = Boolean(user);
      $("loginOpen").textContent = user ? "Akun" : "Masuk";
      if (user) {
        $("accountName").textContent =
          user.displayName || user.email || user.phoneNumber || "Pengguna";
        setMessage("Anda sudah masuk.");
      } else {
        $("accountName").textContent = "";
      }
    });

    async function signInWithProvider(button, provider, providerName) {
      button.disabled = true;
      setMessage(`Menghubungkan ke ${providerName}…`);
      try {
        await signInWithPopup(auth, provider);
      } catch (error) {
        console.error(`${providerName} sign-in failed:`, error.code);
        setMessage(getUserMessage(error));
      } finally {
        button.disabled = false;
      }
    }

    googleButton.addEventListener("click", () =>
      signInWithProvider(googleButton, googleProvider, "Google"),
    );
    facebookButton.addEventListener("click", () =>
      signInWithProvider(facebookButton, facebookProvider, "Facebook"),
    );

    tiktokButton.addEventListener("click", () => {
      const popup = window.open(
        tiktokAuthUrl,
        "eko-tiktok-login",
        "popup,width=520,height=720",
      );
      if (popup) {
        setMessage("Membuka halaman login TikTok…");
      } else {
        setMessage("Popup diblokir. Izinkan popup untuk situs ini lalu coba lagi.");
      }
    });

    phoneForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const digits = phoneInput.value.replace(/\D/g, "");
      let localNumber = digits.startsWith("0062")
        ? digits.slice(4)
        : digits.startsWith("62")
          ? digits.slice(2)
          : digits;
      if (localNumber.startsWith("0")) localNumber = localNumber.slice(1);

      if (localNumber.length < 9 || localNumber.length > 13) {
        phoneInput.setCustomValidity(
          "Masukkan nomor telepon Indonesia yang valid.",
        );
        phoneInput.reportValidity();
        phoneInput.setCustomValidity("");
        return;
      }

      const phoneNumber = `+62${localNumber}`;
      const sendButton = phoneForm.querySelector("button[type=submit]");
      sendButton.disabled = true;
      setMessage("Meminta verifikasi keamanan…");

      try {
        recaptchaVerifier?.clear();
        recaptchaVerifier = new RecaptchaVerifier(auth, "recaptcha-container", {
          size: "invisible",
        });
        confirmationResult = await signInWithPhoneNumber(
          auth,
          phoneNumber,
          recaptchaVerifier,
        );
        verificationForm.hidden = false;
        verificationInput.focus();
        setMessage("Kode verifikasi dikirim. Periksa SMS Anda.");
      } catch (error) {
        console.error("Phone sign-in failed:", error.code);
        recaptchaVerifier?.clear();
        recaptchaVerifier = null;
        setMessage(getUserMessage(error));
      } finally {
        sendButton.disabled = false;
      }
    });

    verificationForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const code = verificationInput.value.trim();
      if (!confirmationResult || !/^\d{6}$/.test(code)) {
        setMessage("Masukkan kode OTP 6 digit yang dikirim melalui SMS.");
        verificationInput.focus();
        return;
      }

      const verifyButton = verificationForm.querySelector("button[type=submit]");
      verifyButton.disabled = true;
      setMessage("Memverifikasi kode…");
      try {
        await confirmationResult.confirm(code);
        confirmationResult = null;
        verificationForm.hidden = true;
        phoneForm.reset();
        verificationForm.reset();
      } catch (error) {
        console.error("SMS verification failed:", error.code);
        setMessage(getUserMessage(error));
      } finally {
        verifyButton.disabled = false;
      }
    });

    logoutButton.addEventListener("click", async () => {
      logoutButton.disabled = true;
      try {
        await signOut(auth);
        setMessage("Anda sudah keluar.");
      } catch (error) {
        console.error("Sign-out failed:", error.code);
        setMessage("Tidak dapat keluar saat ini. Coba lagi.");
      } finally {
        logoutButton.disabled = false;
      }
    });

    if (tiktokToken) {
      setMessage("Menyelesaikan login TikTok…");
      try {
        await signInWithCustomToken(auth, tiktokToken);
        setMessage("Login TikTok berhasil.");
        if (window.opener) window.setTimeout(() => window.close(), 700);
      } catch (error) {
        console.error("TikTok custom-token sign-in failed:", error.code);
        setMessage(getUserMessage(error));
      }
    } else if (tiktokError) {
      setMessage(
        tiktokError === "cancelled"
          ? "Login TikTok dibatalkan."
          : "Login TikTok gagal. Coba lagi atau periksa konfigurasi backend.",
      );
      if (window.opener) window.setTimeout(() => window.close(), 1800);
    }
  } catch (error) {
    console.error("Firebase Auth initialization failed:", error);
    authSetupNotice.hidden = false;
    authSetupNotice.textContent =
      "Firebase Auth tidak dapat dimuat. Periksa koneksi internet dan konfigurasi firebase-config.js.";
    setLoginControlsDisabled(true);
  }
}
