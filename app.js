/* =========================================================
   STUDENTHUB
   COMPLETE APPLICATION
   ========================================================= */

/* =========================================================
   SUPABASE CONFIG
   ========================================================= */

const SUPABASE_URL =
  "https://csmizeuuywlonuysktka.supabase.co";

const SUPABASE_ANON_KEY =
  "sb_publishable_KVMi8il5yurqMPr6DD8PCA_cDEXdcF0";

let supabaseClient = null;

let presenceHeartbeat = null;
let activeUsersRefreshTimer = null;
let careRealtimeChannel = null;
let careRealtimeRefreshTimer = null;
let presenceIdleTimer = null;
let lastPresenceActivity = Date.now();

const PRESENCE_IDLE_MS = 5 * 60 * 1000;
const PRESENCE_HEARTBEAT_MS = 60 * 1000;

/* =========================================================
   GLOBAL STATE
   ========================================================= */

const state = {
  user: null,
  profile: null,
  classes: [],
  currentPage: "home",
  isAdmin: false,
  accountSuspended: false,
  adminStudents: [],
  adminClasses: [],
  adminChapters: [],
  adminAuditLog: [],
  adminEnrollments: [],
  adminReports: [],
  adminSection: "dashboard",

  academicSummary: null,
  scoreDetails: [],
  chapters: [],

  feedPosts: [],
  feedComments: [],
  feedReactions: [],

  activeUsers: [],

  calendarEvents: [],
  notifications: [],

  careMessages: [],
  // Keep a separate in-memory fallback per thread if a temporary read fails.
  careMessagesByConversation: {},
  pinnedMessages: [],
  messageReactions: [],
  conversations: [],
  classmates: [],
  currentConversationId: null,
  currentConversationType: null,
  showNewMessage: false,
  searchQuery: "",
  searchResults: [],
  replyToMessage: null,
  careSearchQuery: "",
  careUnreadCount: 0,
  careReadAt: null,

  flashcardDecks: [],
  currentDeck: null,
  flashcards: [],

  quizSets: [],
  currentQuiz: null,
  quizQuestions: [],

  studyChecklist: [],
  assignments: [],
  notes: [],
  studySessions: [],

  notificationPreferences: null,
  privacySettings: null,
  publicPrivacySettings: {},

  currentClassId: null,
  currentCourseId: "cna-foundations",
  currentLessonId: null,
  courseProgress: [],
  calendarDate: new Date(),

  timer: {
    interval: null,
    seconds: 25 * 60,
    remaining: 25 * 60,
    running: false,
    mode: "focus"
  },

  loading: false,
  initialized: false,
  authStarting: false
};

/* =========================================================
   HELPERS
   ========================================================= */

/* STUDENTHUB ICON SYSTEM */
function iconSvg(name, size = 20) {
  const paths = {
    home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    catalog: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22z"/><path d="M4 5.5V22M8 7h8M8 11h8M8 15h5"/>',
    "my-learning": '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/>',
    assessments: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3.5h6M8 10h8M8 14h5M8 17h3"/>',
    credentials: '<circle cx="12" cy="9" r="6"/><path d="m8 14-1 8 5-3 5 3-1-8M10 9l1.3 1.3L14.5 7"/>',
    notifications: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>',
    messages: '<path d="M21 11.5a8.5 8.5 0 0 1-9 8.5 9.8 9.8 0 0 1-4-.8L3 21l1.8-4.3A8 8 0 0 1 3 11.5 8.5 8.5 0 0 1 12 3a8.5 8.5 0 0 1 9 8.5Z"/><path d="M8 12h8M8 8.5h5"/>',
    'care-team': '<path d="M20.8 8.8c0 5.2-8.8 11-8.8 11s-8.8-5.8-8.8-11A4.8 4.8 0 0 1 12 6.1a4.8 4.8 0 0 1 8.8 2.7Z"/><path d="M12 8v6M9 11h6"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/>',
    progress: '<path d="M4 19V5M4 19h17"/><path d="m7 15 4-4 3 2 6-7"/>',
    gradebook: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12h7M9 16h7"/>',
    analytics: '<path d="M4 19V5M4 19h17"/><path d="M8 15v-3M12 15V8M16 15v-5M20 15V4"/>',
    reports: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12h7M9 16h4"/>',
    'chapter-tracker': '<path d="M5 4.5A2.5 2.5 0 0 1 7.5 2H20v17H7.5A2.5 2.5 0 0 0 5 21z"/><path d="M5 4.5V21M9 7h7M9 11h7"/>',
    flashcards: '<rect x="5" y="5" width="14" height="16" rx="2"/><path d="M8 3h11a2 2 0 0 1 2 2v13M9 10h6M9 14h5"/>',
    'quiz-maker': '<path d="M8 3h8l4 4v14H4V7z"/><path d="M14 3v5h6M8 13l2 2 5-5"/>',
    'study-timer': '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6M12 2v3"/>',
    'study-checklist': '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="m8 9 1.5 1.5L12 8M14 9h2M8 15l1.5 1.5L12 14M14 15h2"/>',
    install: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M10 18h4M12 6v7M9 10l3 3 3-3"/>',
    admin: '<path d="M12 3 20 6v5c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6z"/><path d="m9 12 2 2 4-4"/>',
    book: '<path d="M3 5.5A2.5 2.5 0 0 1 5.5 3H20v17H5.5A2.5 2.5 0 0 0 3 22z"/><path d="M3 5.5V22M8 7h8M8 11h7"/>',
    profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
    assignments: '<path d="M8 4h12v17H4V4h2M8 2h8v4H8z"/><path d="m8 13 2 2 5-5"/>',
    close: '<path d="m18 6-12 12M6 6l12 12"/>'
  };
  const body = paths[name] || '<circle cx="12" cy="12" r="8"/>';
  return '<svg class="ui-icon" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + body + '</svg>';
}

function $(selector) {
  return document.querySelector(selector);
}

function escapeHtml(value) {
  if (value === null || value === undefined) return "";

  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function formatDate(dateValue) {
  if (!dateValue) return "—";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

function formatDateTime(dateValue) {
  if (!dateValue) return "—";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

function formatTime(dateValue) {
  if (!dateValue) return "—";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit"
  });
}

function getGreeting() {
  const hour = new Date().getHours();

  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function getUserRole() {
  if (state.isAdmin) return "Administrator";
  const accountType = state.profile?.account_type || state.user?.user_metadata?.account_type;
  const labels = {
    student: "Student",
    professional: "Healthcare Professional",
    educator: "Educator",
    clinical_instructor: "Clinical Instructor",
    school_admin: "School Administrator",
    organization: "Healthcare Organization"
  };
  return labels[accountType] || "Learner";
}

function getDisplayName() {
  return (
    state.profile?.display_name ||
    state.profile?.full_name ||
    state.profile?.name ||
    state.user?.user_metadata?.full_name ||
    state.user?.user_metadata?.name ||
    state.user?.email?.split("@")[0] ||
    "Student"
  );
}

function getInitials(name) {
  if (!name) return "?";

  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function getLetterClass(letter) {
  if (!letter) return "";

  const normalized = String(letter).toUpperCase();

  if (normalized === "A") return "grade-a";
  if (normalized === "B") return "grade-b";
  if (normalized === "C") return "grade-c";
  if (normalized === "D") return "grade-d";
  if (normalized === "F") return "grade-f";

  return "";
}

function calculateLetterGrade(score) {
  const numericScore = Number(score);

  if (Number.isNaN(numericScore)) return "—";
  if (numericScore >= 90) return "A";
  if (numericScore >= 80) return "B";
  if (numericScore >= 70) return "C";
  if (numericScore >= 60) return "D";

  return "F";
}

function calculateGPA(score) {
  const numericScore = Number(score);

  if (Number.isNaN(numericScore)) return 0;
  if (numericScore >= 90) return 4;
  if (numericScore >= 80) return 3;
  if (numericScore >= 70) return 2;
  if (numericScore >= 60) return 1;

  return 0;
}

function getProfileAvatarUrl(profile) {
  if (!profile?.avatar_url) return "";
  if (profile.id && state.user && String(profile.id) === String(state.user.id)) return profile.avatar_url;
  const preferences = profile.id ? state.publicPrivacySettings?.[String(profile.id)] : null;
  return preferences?.show_profile_picture === false ? "" : profile.avatar_url;
}

function getPublicPrivacySettings(userId) {
  if (!userId) return null;
  return state.publicPrivacySettings?.[String(userId)] || null;
}

function showLoading(message = "Loading MedPath...") {
  const app = $("#app");

  if (!app) return;

  app.innerHTML = `
    <div class="loading-screen">
      <div class="loading-spinner"></div>
      <div class="loading-title">MedPath</div>
      <div class="loading-message">${escapeHtml(message)}</div>
    </div>
  `;
}

function showBootError(error) {
  const app = $("#app");

  if (!app) return;

  const message =
    error?.message ||
    String(error) ||
    "An unknown error occurred.";

  app.innerHTML = `
    <div class="boot-error">
      <div class="boot-error-card">
        <div class="boot-error-icon">⚠️</div>
        <h1>MedPath couldn't load</h1>
        <p>${escapeHtml(message)}</p>
        <button class="primary-button" id="retry-app">
          Try Again
        </button>
      </div>
    </div>
  `;

  $("#retry-app")?.addEventListener("click", () => {
    window.location.reload();
  });
}

function showMessage(message, type = "success") {
  const existing = document.querySelector(".studenthub-toast");

  if (existing) existing.remove();

  const toast = document.createElement("div");

  toast.className = `studenthub-toast ${type}`;

  toast.textContent = message;

  document.body.appendChild(toast);

  setTimeout(() => {
    toast.classList.add("visible");
  }, 10);

  setTimeout(() => {
    toast.classList.remove("visible");

    setTimeout(() => {
      toast.remove();
    }, 200);
  }, 3000);
}

function getCurrentClass() {
  if (!state.classes.length) return null;

  return (
    state.classes.find(
      (item) => item.id === state.currentClassId
    ) || state.classes[0]
  );
}

/* =========================================================
   SUPABASE INITIALIZATION
   ========================================================= */

async function setupCareRealtime() {
  if (!supabaseClient || !state.user) return;

  if (careRealtimeChannel) {
    await supabaseClient.removeChannel(careRealtimeChannel);
    careRealtimeChannel = null;
  }

  careRealtimeChannel = supabaseClient
    .channel("studenthub-care-team-realtime")
    .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, (payload) => {
      const conversationId = payload.new?.conversation_id || payload.old?.conversation_id;
      if (conversationId && conversationId !== state.currentConversationId) return;
      scheduleCareRealtimeRefresh();
    })
    .on("postgres_changes", { event: "*", schema: "public", table: "message_reactions" }, (payload) => {
      const messageId = payload.new?.message_id || payload.old?.message_id;
      if (messageId && !state.careMessages.some((message) => message.id === messageId)) return;
      scheduleCareRealtimeRefresh();
    })
    .on("postgres_changes", { event: "*", schema: "public", table: "pinned_messages" }, () => {
      scheduleCareRealtimeRefresh();
    })
    .on("postgres_changes", { event: "*", schema: "public", table: "user_presence" }, (payload) => {
      const userId = payload.new?.user_id || payload.old?.user_id;
      if (
        userId &&
        userId !== state.user?.id &&
        !state.classmates.some((classmate) => classmate.id === userId)
      ) return;
      scheduleCareRealtimeRefresh(true);
    })
    .subscribe((status) => {
      if (status === "CHANNEL_ERROR") {
        console.warn("Care Team realtime channel error.");
      }
    });
}

function scheduleCareRealtimeRefresh(presenceOnly = false) {
  if (!supabaseClient || !state.user) return;
  if (careRealtimeRefreshTimer) clearTimeout(careRealtimeRefreshTimer);

  careRealtimeRefreshTimer = setTimeout(async () => {
    careRealtimeRefreshTimer = null;

    if (state.currentPage !== "care-team" && state.currentPage !== "messages") return;

    try {
      const conversation = state.conversations.find(
        (item) => item.id === state.currentConversationId
      );

      if (
        state.currentPage === "messages" &&
        state.currentConversationId &&
        (
          state.currentConversationType === "direct" ||
          conversation?.type === "direct"
        )
      ) {
        state.currentConversationType = "direct";
        await hydrateDirectMessage();
      } else if (state.currentPage === "care-team") {
        await hydrateCareTeam();
      } else if (state.currentPage === "messages") {
        await hydrateMessages();
      }
    } catch (error) {
      console.warn("Care Team realtime refresh failed:", error);
    }
  }, presenceOnly ? 500 : 250);
}

function initializeSupabase() {
  if (
    !window.supabase ||
    typeof window.supabase.createClient !== "function"
  ) {
    throw new Error(
      "Supabase did not load. Check that the Supabase CDN script is above app.js in index.html."
    );
  }

  supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
  );

  return supabaseClient;
}

/* =========================================================
   AUTHENTICATION
   ========================================================= */

async function getCurrentUser() {
  if (!supabaseClient) return null;

  const {
    data,
    error
  } = await supabaseClient.auth.getUser();

  if (error) {
    console.error("Unable to get current user:", error);
    return null;
  }

  return data?.user || null;
}

async function signIn(email, password) {
  if (!supabaseClient) {
    throw new Error("Supabase is not initialized.");
  }

  const {
    data,
    error
  } = await supabaseClient.auth.signInWithPassword({
    email,
    password
  });

  if (error) throw error;

  return data;
}

async function resendConfirmationEmail(email) {
  if (!supabaseClient) {
    throw new Error("Supabase is not initialized.");
  }

  const cleanEmail = String(email || "").trim();

  if (!cleanEmail) {
    throw new Error("Enter your email address first.");
  }

  const { error } = await supabaseClient.auth.resend({
    type: "signup",
    email: cleanEmail,
    options: {
      emailRedirectTo: window.location.origin
    }
  });

  if (error) throw error;
}

async function handleResendConfirmation() {
  const email = $("#login-email")?.value.trim();
  const button = $("#resend-confirmation");
  const message = $("#login-error");

  if (!email) {
    if (message) {
      message.className = "form-error";
      message.textContent = "Enter your email address first.";
    }
    $("#login-email")?.focus();
    return;
  }

  if (button) {
    button.disabled = true;
    button.textContent = "Sending...";
  }

  try {
    await resendConfirmationEmail(email);

    if (message) {
      message.className = "form-success";
      message.textContent = "Confirmation email sent. Check your inbox and spam folder.";
    }
  } catch (error) {
    console.error("Resend confirmation error:", error);

    if (message) {
      message.className = "form-error";
      message.textContent = error?.message || "Unable to resend confirmation email.";
    }
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = "Resend Confirmation Email";
    }
  }
}

async function signUp(fullName, email, password, accountType, profession) {
  if (!supabaseClient) {
    throw new Error("Supabase is not initialized.");
  }

  const {
    data,
    error
  } = await supabaseClient.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        display_name: fullName,
        account_type: accountType,
        profession
      },
      emailRedirectTo: window.location.origin
    }
  });

  if (error) throw error;

  return data;
}

async function updatePassword(password) {
  if (!supabaseClient) {
    throw new Error("Supabase is not initialized.");
  }

  const {
    data,
    error
  } = await supabaseClient.auth.updateUser({
    password
  });

  if (error) throw error;

  return data;
}

async function resetPassword(email) {
  if (!supabaseClient) {
    throw new Error("Supabase is not initialized.");
  }

  const { error } =
    await supabaseClient.auth.resetPasswordForEmail(
      email,
      {
        redirectTo: window.location.origin
      }
    );

  if (error) throw error;
}

async function signOut() {
  if (!supabaseClient) return;

  await supabaseClient.auth.signOut();

  resetState();

  renderLogin();
}

function resetState() {
  state.user = null;
  state.profile = null;
  state.classes = [];
  state.currentPage = "home";

  state.academicSummary = null;
  state.scoreDetails = [];
  state.chapters = [];

  state.feedPosts = [];
  state.feedComments = [];
  state.feedReactions = [];

  state.activeUsers = [];

  state.calendarEvents = [];
  state.notifications = [];

  state.careMessages = [];
  state.pinnedMessages = [];
  state.messageReactions = [];
  state.conversations = [];
  state.classmates = [];
  state.currentConversationId = null;
  state.currentConversationType = null;
  state.showNewMessage = false;
  state.replyToMessage = null;
  state.careSearchQuery = "";
  state.careUnreadCount = 0;
  state.careReadAt = null;

  state.flashcardDecks = [];
  state.currentDeck = null;
  state.flashcards = [];

  state.quizSets = [];
  state.currentQuiz = null;
  state.quizQuestions = [];

  state.studyChecklist = [];
  state.notes = [];
  state.studySessions = [];

  state.notificationPreferences = null;
  state.privacySettings = null;
  state.publicPrivacySettings = {};

  state.currentClassId = null;
}

/* =========================================================
   LOGIN
   ========================================================= */

function renderLogin() {
  const app = $("#app");

  if (!app) return;

  app.innerHTML = `
    <div class="auth-page">
      <div class="auth-card">

        <div class="auth-logo">
          <div class="auth-logo-mark"><img src="assets/studenthub-mark.svg" alt="MedPath logo" /></div>

          <div>
            <h1>MedPath</h1>
            <p>
              Healthcare education for every stage of your career.
            </p>
          </div>
        </div>

        <div class="auth-heading">
          <h2>Welcome back</h2>
          <p>Sign in to continue to MedPath.</p>
        </div>

        <form id="login-form">

          <label class="field-label">
            Email
          </label>

          <input
            id="login-email"
            class="text-input"
            type="email"
            autocomplete="email"
            placeholder="you@example.com"
            required
          />

          <label class="field-label">
            Password
          </label>

          <input
            id="login-password"
            class="text-input"
            type="password"
            autocomplete="current-password"
            placeholder="Enter your password"
            required
          />

          <div id="login-error" class="form-error"></div>

          <button
            class="primary-button auth-submit"
            type="submit"
          >
            Sign In
          </button>

        </form>

        <button
          class="text-button"
          id="forgot-password"
          type="button"
        >
          Forgot your password?
        </button>

        <button
          class="text-button"
          id="resend-confirmation"
          type="button"
        >
          Resend Confirmation Email
        </button>

        <button
          class="text-button"
          id="create-account"
          type="button"
        >
          Create an account
        </button>

      </div>
    </div>
  `;

  $("#login-form")?.addEventListener(
    "submit",
    handleLogin
  );

  $("#forgot-password")?.addEventListener(
    "click",
    handleForgotPassword
  );

  $("#create-account")?.addEventListener(
    "click",
    renderSignUp
  );

  $("#resend-confirmation")?.addEventListener(
    "click",
    handleResendConfirmation
  );
}

function renderSignUp() {
  const app = $("#app");
  if (!app) return;

  app.innerHTML = `
    <div class="auth-page">
      <div class="auth-card">
        <div class="auth-logo">
          <div class="auth-logo-mark"><img src="assets/studenthub-mark.svg" alt="MedPath logo" /></div>
          <div>
            <h1>MedPath</h1>
            <p>Healthcare education for every stage of your career.</p>
          </div>
        </div>

        <div class="auth-heading">
          <h2>Create your account</h2>
          <p>Choose your learning path and build your healthcare knowledge.</p>
        </div>

        <form id="signup-form">
          <label class="field-label">Full name</label>
          <input id="signup-name" class="text-input" type="text" autocomplete="name" placeholder="Your full name" required />

          <label class="field-label" for="signup-account-type">I am joining as</label>
          <select id="signup-account-type" class="text-input" required>
            <option value="student">Student / Trainee</option>
            <option value="professional">Working Healthcare Professional</option>
            <option value="educator">Educator</option>
            <option value="clinical_instructor">Clinical Instructor</option>
            <option value="school_admin">School Administrator</option>
            <option value="organization">Healthcare Organization</option>
          </select>

          <label class="field-label" for="signup-profession">Profession or field</label>
          <select id="signup-profession" class="text-input" required>
            <option value="">Select your profession</option>
            <option value="cna">CNA / Nursing Assistant</option>
            <option value="lpn_lvn">LPN / LVN</option>
            <option value="rn">Registered Nurse (RN)</option>
            <option value="aprn">Advanced Practice Nurse (APRN)</option>
            <option value="emt_paramedic">EMT / Paramedic</option>
            <option value="medical_assistant">Medical Assistant</option>
            <option value="patient_care_technician">Patient Care Technician</option>
            <option value="medication_aide">Medication Aide / Med Tech</option>
            <option value="phlebotomy">Phlebotomy</option>
            <option value="radiology_imaging">Radiology / Medical Imaging</option>
            <option value="laboratory">Laboratory / Clinical Laboratory</option>
            <option value="therapy_rehabilitation">Therapy / Rehabilitation</option>
            <option value="respiratory_therapy">Respiratory Therapy</option>
            <option value="pharmacy">Pharmacy</option>
            <option value="other_healthcare">Other Healthcare Field</option>
            <option value="exploring">Exploring Healthcare</option>
          </select>

          <label class="field-label">Email</label>
          <input id="signup-email" class="text-input" type="email" autocomplete="email" placeholder="you@example.com" required />

          <label class="field-label">Password</label>
          <input id="signup-password" class="text-input" type="password" autocomplete="new-password" placeholder="At least 6 characters" required />

          <label class="field-label">Confirm password</label>
          <input id="signup-confirm" class="text-input" type="password" autocomplete="new-password" placeholder="Re-enter your password" required />

          <div id="signup-message" class="form-error"></div>

          <button class="primary-button auth-submit" type="submit">
            Create Account
          </button>
        </form>

        <button class="text-button" id="back-to-login" type="button">
          Back to Sign In
        </button>
      </div>
    </div>
  `;

  $("#signup-form")?.addEventListener("submit", handleSignUp);
  $("#back-to-login")?.addEventListener("click", renderLogin);
}

async function handleSignUp(event) {
  event.preventDefault();

  const fullName = $("#signup-name")?.value.trim();
  const email = $("#signup-email")?.value.trim();
  const accountType = $("#signup-account-type")?.value || "student";
  const profession = $("#signup-profession")?.value || "";
  const password = $("#signup-password")?.value || "";
  const confirm = $("#signup-confirm")?.value || "";
  const message = $("#signup-message");
  const button = document.querySelector('#signup-form button[type="submit"]');

  if (message) message.textContent = "";

  if (!fullName || !email || !profession || !password || !confirm) {
    if (message) message.textContent = "Please complete every field.";
    return;
  }

  if (password.length < 6) {
    if (message) message.textContent = "Password must be at least 6 characters.";
    return;
  }

  if (password !== confirm) {
    if (message) message.textContent = "Passwords do not match.";
    return;
  }

  if (button) {
    button.disabled = true;
    button.textContent = "Creating Account...";
  }

  try {
    const data = await signUp(fullName, email, password, accountType, profession);

    if (data?.session?.user) {
      state.user = data.session.user;
      await startAuthenticatedApp();
      return;
    }

    renderSignupConfirmation(email);

  } catch (error) {
    console.error(error);

    if (message) {
      message.className = "form-error";
      message.textContent = error?.message || "Unable to create your account.";
    }

    if (button) {
      button.disabled = false;
      button.textContent = "Create Account";
    }
  }
}

function renderSignupConfirmation(email = "") {
  const app = $("#app");
  if (!app) return;

  const safeEmail = escapeHtml(email || "your email address");

  app.innerHTML = `
    <div class="auth-page">
      <div class="auth-card auth-confirmation-card">
        <div class="auth-logo">
          <div class="auth-logo-mark"><img src="assets/studenthub-mark.svg" alt="MedPath logo" /></div>
          <div>
            <h1>MedPath</h1>
            <p>Healthcare education for every stage of your career.</p>
          </div>
        </div>

        <div class="auth-confirmation-icon" aria-hidden="true">✉️</div>

        <div class="auth-heading">
          <h2>Check your email</h2>
          <p>We've sent a confirmation email to <strong>${safeEmail}</strong>.</p>
        </div>

        <div class="auth-confirmation-copy">
          <p>Open the email and tap the confirmation link to activate your MedPath account.</p>
          <p>Don't see it? Check your spam or junk folder.</p>
        </div>

        <button
          class="primary-button auth-submit"
          id="confirmation-resend"
          type="button"
        >
          Resend Confirmation Email
        </button>

        <button
          class="text-button"
          id="confirmation-back-login"
          type="button"
        >
          Back to Sign In
        </button>

        <div id="confirmation-message" class="form-error"></div>
      </div>
    </div>
  `;

  $("#confirmation-resend")?.addEventListener("click", async () => {
    const button = $("#confirmation-resend");
    const message = $("#confirmation-message");

    if (button) {
      button.disabled = true;
      button.textContent = "Sending...";
    }

    try {
      await resendConfirmationEmail(email);

      if (message) {
        message.className = "form-success";
        message.textContent = "A new confirmation email has been sent.";
      }
    } catch (error) {
      if (message) {
        message.className = "form-error";
        message.textContent = error?.message || "Unable to resend confirmation email.";
      }
    } finally {
      if (button) {
        button.disabled = false;
        button.textContent = "Resend Confirmation Email";
      }
    }
  });

  $("#confirmation-back-login")?.addEventListener("click", renderLogin);
}

function renderResetPassword() {
  const app = $("#app");
  if (!app) return;

  app.innerHTML = `
    <div class="auth-page">
      <div class="auth-card">
        <div class="auth-logo">
          <div class="auth-logo-mark"><img src="assets/studenthub-mark.svg" alt="MedPath logo" /></div>
          <div>
            <h1>MedPath</h1>
            <p>Healthcare education for every stage of your career.</p>
          </div>
        </div>

        <div class="auth-heading">
          <h2>Set a new password</h2>
          <p>Choose a new password for your MedPath account.</p>
        </div>

        <form id="reset-password-form">
          <label class="field-label">New password</label>
          <input id="reset-password" class="text-input" type="password" autocomplete="new-password" placeholder="At least 6 characters" required />

          <label class="field-label">Confirm new password</label>
          <input id="reset-confirm" class="text-input" type="password" autocomplete="new-password" placeholder="Re-enter your password" required />

          <div id="reset-message" class="form-error"></div>

          <button class="primary-button auth-submit" type="submit">
            Update Password
          </button>
        </form>
      </div>
    </div>
  `;

  $("#reset-password-form")?.addEventListener("submit", handleResetPassword);
}

async function handleResetPassword(event) {
  event.preventDefault();

  const password = $("#reset-password")?.value || "";
  const confirm = $("#reset-confirm")?.value || "";
  const message = $("#reset-message");
  const button = document.querySelector('#reset-password-form button[type="submit"]');

  if (message) message.textContent = "";

  if (password.length < 6) {
    if (message) message.textContent = "Password must be at least 6 characters.";
    return;
  }

  if (password !== confirm) {
    if (message) message.textContent = "Passwords do not match.";
    return;
  }

  if (button) {
    button.disabled = true;
    button.textContent = "Updating...";
  }

  try {
    await updatePassword(password);

    if (message) {
      message.className = "form-success";
      message.textContent = "Password updated successfully. Returning to sign in...";
    }

    setTimeout(() => {
      resetState();
      renderLogin();
    }, 1200);
  } catch (error) {
    console.error(error);

    if (message) {
      message.className = "form-error";
      message.textContent = error?.message || "Unable to update your password.";
    }

    if (button) {
      button.disabled = false;
      button.textContent = "Update Password";
    }
  }
}

async function handleLogin(event) {
  event.preventDefault();

  const email = $("#login-email")?.value.trim();
  const password = $("#login-password")?.value || "";
  const errorElement = $("#login-error");
  const button = document.querySelector(
    '#login-form button[type="submit"]'
  );

  if (errorElement) {
    errorElement.textContent = "";
  }

  if (!email || !password) {
    if (errorElement) {
      errorElement.textContent =
        "Please enter your email and password.";
    }

    return;
  }

  if (button) {
    button.disabled = true;
    button.textContent = "Signing In...";
  }

  try {
    await signIn(email, password);
  } catch (error) {
    console.error(error);

    if (errorElement) {
      errorElement.textContent =
        error?.message ||
        "Unable to sign in.";
    }

    if (button) {
      button.disabled = false;
      button.textContent = "Sign In";
    }
  }
}

async function handleForgotPassword() {
  const email = $("#login-email")?.value.trim();

  if (!email) {
    alert("Enter your email address first.");
    $("#login-email")?.focus();
    return;
  }

  try {
    await resetPassword(email);

    alert(
      "If that email is registered, a password reset link has been sent."
    );
  } catch (error) {
    alert(
      error?.message ||
      "Unable to send the password reset email."
    );
  }
}

/* =========================================================
   PROFILE
   ========================================================= */

async function loadProfile() {
  if (!supabaseClient || !state.user) return null;

  const {
    data,
    error
  } = await supabaseClient
    .from("profiles")
    .select("*")
    .eq("id", state.user.id)
    .maybeSingle();

  if (error) {
    console.error("Profile load error:", error);
    return null;
  }

  state.profile = data || null;
  state.accountSuspended = state.profile?.account_status === "suspended";

  return state.profile;
}

/* =========================================================
   CLASSES
   ========================================================= */

function isCnaProgram(value) {
  return /\bcna\b/i.test(String(value || ""));
}

function getClassProgram(classItem) {
  if (!classItem) return "";
  return (
    classItem.program ||
    classItem.program_name ||
    classItem.course ||
    classItem.course_name ||
    classItem.name ||
    ""
  );
}

function getClassLabel(classItem) {
  const program = getClassProgram(classItem);

  // The current MedPath class is the CNA program.
  // Keep the visible class selector as "CNA" even if the
  // existing Supabase class name is something like "Fall 2026".
  if (isCnaProgram(program)) return "CNA";

  if (state.classes.length === 1 && classItem?.id === state.classes[0]?.id) {
    return "CNA";
  }

  return classItem?.name || "Class";
}

function getStoredClassId() {
  try {
    return localStorage.getItem("studenthub-current-class-id");
  } catch {
    return null;
  }
}

function storeCurrentClassId(classId) {
  try {
    if (classId) localStorage.setItem("studenthub-current-class-id", String(classId));
  } catch {}
}

function getCurrentClass() {
  if (!state.classes.length) return null;
  return state.classes.find((item) => String(item.id) === String(state.currentClassId)) || state.classes[0];
}

function getChaptersForClass(classItem = getCurrentClass()) {
  if (!classItem) return [];

  const program = getClassProgram(classItem);
  const classId = String(classItem.id || "");
  const isCurrentCnaClass =
    isCnaProgram(program) ||
    (state.classes.length === 1 &&
      String(state.classes[0]?.id || "") === classId);

  return state.chapters.filter((chapter) => {
    const chapterClassId = chapter.class_id ?? chapter.classId ?? null;
    const chapterProgram =
      chapter.program ||
      chapter.program_name ||
      chapter.course ||
      chapter.course_name ||
      null;

    // Existing chapters are the CNA curriculum.
    if (isCurrentCnaClass) {
      if (chapterClassId && String(chapterClassId) === classId) return true;
      if (chapterProgram) return isCnaProgram(chapterProgram);
      return true;
    }

    // Future programs can use class/program metadata when present.
    if (chapterClassId) return String(chapterClassId) === classId;
    if (chapterProgram) {
      return String(chapterProgram).toLowerCase() === String(program).toLowerCase();
    }

    return false;
  });
}

async function loadClasses() {
  if (!supabaseClient || !state.user) return [];

  const { data, error } = await supabaseClient
    .from("enrollments")
    .select(`
      id,
      student_id,
      class_id,
      role,
      enrolled_at,
      classes (
        id,
        name,
        invite_code,
        created_by,
        created_at
      )
    `)
    .eq("student_id", state.user.id);

  if (error) {
    console.error("Class load error:", error);
    state.classes = [];
    state.currentClassId = null;
    return [];
  }

  state.classes = (data || []).map((item) => item.classes).filter(Boolean);

  const storedClassId = getStoredClassId();

  if (storedClassId && state.classes.some((item) => String(item.id) === String(storedClassId))) {
    state.currentClassId = storedClassId;
  } else if (
    !state.currentClassId ||
    !state.classes.some((item) => String(item.id) === String(state.currentClassId))
  ) {
    state.currentClassId = state.classes[0]?.id || null;
  }

  storeCurrentClassId(state.currentClassId);
  return state.classes;
}

/* =========================================================
   ACADEMIC DATA
   ========================================================= */

async function loadAcademicSummary() {
  if (!supabaseClient || !state.user) return null;

  const {
    data,
    error
  } = await supabaseClient
    .from("student_academic_summary")
    .select("*")
    .eq("user_id", state.user.id)
    .maybeSingle();

  if (error) {
    console.error("Academic summary error:", error);
    state.academicSummary = null;
    return null;
  }

  state.academicSummary = data || null;

  return state.academicSummary;
}

async function loadScoreDetails() {
  if (!supabaseClient || !state.user) return [];

  const {
    data,
    error
  } = await supabaseClient
    .from("student_score_details")
    .select("*")
    .eq("user_id", state.user.id)
    .order("test_date", {
      ascending: false
    });

  if (error) {
    console.error("Score details error:", error);
    state.scoreDetails = [];
    return [];
  }

  state.scoreDetails = data || [];

  return state.scoreDetails;
}

async function loadChapters() {
  if (!supabaseClient) return [];

  const {
    data,
    error
  } = await supabaseClient
    .from("chapters")
    .select("*")
    .order("chapter_number", {
      ascending: true
    });

  if (error) {
    console.error("Chapter load error:", error);
    state.chapters = [];
    return [];
  }

  state.chapters = (data || []).sort((a, b) =>
    String(a.chapter_number ?? "").localeCompare(
      String(b.chapter_number ?? ""),
      undefined,
      { numeric: true, sensitivity: "base" }
    )
  );

  return state.chapters;
}

/* =========================================================
   FEED
   ========================================================= */

async function loadFeed() {
  if (!supabaseClient) return [];

  const {
    data,
    error
  } = await supabaseClient
    .from("feed_posts")
    .select(`
      *,
      profiles (
        id,
        display_name,
        full_name,
        avatar_url
      )
    `)
    .order("pinned", {
      ascending: false
    })
    .order("created_at", {
      ascending: false
    });

  if (error) {
    console.error("Feed load error:", error);
    state.feedPosts = [];
    return [];
  }

  state.feedPosts = data || [];

  return state.feedPosts;
}

async function loadFeedComments(postId) {
  if (!supabaseClient) return [];

  const {
    data,
    error
  } = await supabaseClient
    .from("feed_comments")
    .select(`
      *,
      profiles (
        id,
        display_name,
        full_name,
        avatar_url
      )
    `)
    .eq("post_id", postId)
    .order("created_at", {
      ascending: true
    });

  if (error) {
    console.error("Comment load error:", error);
    return [];
  }

  return data || [];
}

async function loadPostReactionCounts(postId) {
  if (!supabaseClient) return {};

  const {
    data,
    error
  } = await supabaseClient
    .from("feed_reactions")
    .select("reaction,user_id")
    .eq("post_id", postId);

  if (error) return {};

  const counts = {};

  (data || []).forEach((item) => {
    counts[item.reaction] =
      (counts[item.reaction] || 0) + 1;
  });

  return counts;
}

function renderFeed() {
  if (!state.feedPosts.length) {
    return `
      <div class="empty-state">
        <div class="empty-icon">📰</div>
        <h3>No posts yet</h3>
        <p>
          Be the first person to post something.
        </p>
      </div>
    `;
  }

  return `
    <div class="feed-list">

      ${state.feedPosts
        .map((post) => {
          const profile = post.profiles || {};

          const name =
            profile.display_name ||
            profile.full_name ||
            "Student";
          const avatarUrl = getProfileAvatarUrl(profile);

          return `
            <article
              class="feed-post"
              data-post-id="${escapeHtml(post.id)}"
            >

              <div class="feed-post-header">

                <div class="avatar">
                  ${
                    avatarUrl
                      ? `<img
                          src="${escapeHtml(
                            avatarUrl
                          )}"
                          alt=""
                        />`
                      : escapeHtml(
                          getInitials(name)
                        )
                  }
                </div>

                <div class="feed-post-meta">
                  <strong>
                    ${escapeHtml(name)}
                  </strong>

                  <span>
                    ${formatDateTime(
                      post.created_at
                    )}
                  </span>
                </div>

                ${
                  post.pinned
                    ? `
                      <span class="pinned-label">
                        📌 Pinned
                      </span>
                    `
                    : ""
                }

              </div>

              <div class="feed-post-content">
                ${escapeHtml(post.content)}
              </div>

              <div class="feed-post-actions">

                <button
                  class="feed-action"
                  data-reaction="like"
                  data-post-id="${escapeHtml(
                    post.id
                  )}"
                >
                  👍 Like
                </button>

                <button
                  class="feed-action"
                  data-comment-post="${escapeHtml(
                    post.id
                  )}"
                >
                  💬 Comment
                </button>

                ${
                  state.user?.id === post.user_id
                    ? `
                      <button
                        class="feed-action"
                        data-edit-post="${escapeHtml(
                          post.id
                        )}"
                      >
                        ✏️ Edit
                      </button>

                      <button
                        class="feed-action danger-action"
                        data-delete-post="${escapeHtml(
                          post.id
                        )}"
                      >
                        🗑️ Delete
                      </button>
                    `
                    : ""
                }

              </div>

              <div
                class="feed-comments"
                id="comments-${escapeHtml(
                  post.id
                )}"
              ></div>

            </article>
          `;
        })
        .join("")}

    </div>
  `;
}

function attachFeedEvents() {
  document
    .querySelectorAll("[data-reaction]")
    .forEach((button) => {
      button.addEventListener("click", async () => {
        await reactToPost(
          button.dataset.postId,
          button.dataset.reaction
        );
      });
    });

  document
    .querySelectorAll("[data-comment-post]")
    .forEach((button) => {
      button.addEventListener("click", () => {
        openCommentDialog(
          button.dataset.commentPost
        );
      });
    });

  document
    .querySelectorAll("[data-edit-post]")
    .forEach((button) => {
      button.addEventListener("click", () => {
        editPost(button.dataset.editPost);
      });
    });

  document
    .querySelectorAll("[data-delete-post]")
    .forEach((button) => {
      button.addEventListener("click", () => {
        deletePost(button.dataset.deletePost);
      });
    });
}

async function reactToPost(postId, reaction) {
  if (!supabaseClient || !state.user) return;

  const {
    error
  } = await supabaseClient
    .from("feed_reactions")
    .upsert(
      {
        post_id: postId,
        user_id: state.user.id,
        reaction
      },
      {
        onConflict:
          "post_id,user_id,reaction"
      }
    );

  if (error) {
    showMessage(
      error.message ||
      "Unable to add reaction.",
      "error"
    );

    return;
  }

  await loadFeed();

  const feed = $("#feed-content");

  if (feed) {
    feed.innerHTML = renderFeed();
    attachFeedEvents();
  }
}

async function openCreatePostDialog() {
  const content = prompt(
    "What would you like to post?"
  );

  if (!content || !content.trim()) return;

  if (!supabaseClient || !state.user) return;

  const {
    error
  } = await supabaseClient
    .from("feed_posts")
    .insert({
      user_id: state.user.id,
      content: content.trim()
    });

  if (error) {
    showMessage(
      error.message ||
      "Unable to create your post.",
      "error"
    );

    return;
  }

  await loadFeed();

  const feed = $("#feed-content");

  if (feed) {
    feed.innerHTML = renderFeed();
    attachFeedEvents();
  }

  showMessage("Post created.");
}

async function editPost(postId) {
  const post = state.feedPosts.find(
    (item) => item.id === postId
  );

  if (!post) return;

  const updatedContent = prompt(
    "Edit your post:",
    post.content
  );

  if (
    updatedContent === null ||
    !updatedContent.trim()
  ) {
    return;
  }

  const {
    error
  } = await supabaseClient
    .from("feed_posts")
    .update({
      content: updatedContent.trim(),
      updated_at: new Date().toISOString()
    })
    .eq("id", postId)
    .eq("user_id", state.user.id);

  if (error) {
    showMessage(
      error.message ||
      "Unable to edit the post.",
      "error"
    );

    return;
  }

  await loadFeed();

  const feed = $("#feed-content");

  if (feed) {
    feed.innerHTML = renderFeed();
    attachFeedEvents();
  }

  showMessage("Post updated.");
}

async function deletePost(postId) {
  if (
    !confirm(
      "Are you sure you want to delete this post?"
    )
  ) {
    return;
  }

  const {
    error
  } = await supabaseClient
    .from("feed_posts")
    .delete()
    .eq("id", postId)
    .eq("user_id", state.user.id);

  if (error) {
    showMessage(
      error.message ||
      "Unable to delete the post.",
      "error"
    );

    return;
  }

  await loadFeed();

  const feed = $("#feed-content");

  if (feed) {
    feed.innerHTML = renderFeed();
    attachFeedEvents();
  }

  showMessage("Post deleted.");
}

async function openCommentDialog(postId) {
  const content = prompt(
    "Write a comment:"
  );

  if (!content || !content.trim()) return;

  await createComment(
    postId,
    content.trim()
  );
}

async function createComment(postId, content) {
  if (!supabaseClient || !state.user) return;

  const {
    error
  } = await supabaseClient
    .from("feed_comments")
    .insert({
      post_id: postId,
      user_id: state.user.id,
      content
    });

  if (error) {
    showMessage(
      error.message ||
      "Unable to create the comment.",
      "error"
    );

    return;
  }

  showMessage("Comment added.");
}

/* =========================================================
   PRESENCE
   ========================================================= */

async function loadActiveUsers() {
  if (!supabaseClient) return [];

  const {
    data,
    error
  } = await supabaseClient
    .from("user_presence")
    .select(`
      user_id,
      status,
      last_seen_at,
      profiles (
        id,
        display_name,
        full_name,
        avatar_url
      )
    `)
    .order("last_seen_at", {
      ascending: false
    });

  if (error) {
    console.error(
      "Presence load error:",
      error
    );

    state.activeUsers = [];

    return [];
  }

  await loadPublicPrivacySettings((data || []).map((item) => item.user_id).filter(Boolean));
  state.activeUsers = (data || []).filter((item) => {
    const preferences = getPublicPrivacySettings(item.user_id);
    return String(item.user_id) === String(state.user?.id) || (
      preferences?.show_online_status !== false &&
      String(item.status || "offline").toLowerCase() !== "offline"
    );
  });

  return state.activeUsers;
}

async function updatePresence(status = "online") {
  if (!supabaseClient || !state.user) return;
  if (status !== "offline" && state.privacySettings?.show_online_status === false) status = "offline";

  const {
    error
  } = await supabaseClient
    .from("user_presence")
    .upsert({
      user_id: state.user.id,
      status,
      last_seen_at:
        new Date().toISOString()
    });

  if (error) {
    console.error(
      "Presence update error:",
      error
    );
  }
}

function renderActiveUsers() {
  if (!state.activeUsers.length) {
    return `
      <div class="empty-state compact">
        <div class="empty-icon">👥</div>
        <p>No active users yet.</p>
      </div>
    `;
  }

  return `
    <div class="active-user-list">

      ${state.activeUsers
        .slice(0, 8)
        .map((item) => {
          const profile =
            item.profiles || {};

          const name =
            profile.display_name ||
            profile.full_name ||
            "Student";

          const status =
            item.status || "offline";
          const avatarUrl = getProfileAvatarUrl(profile);

          return `
            <div class="active-user">

              <div class="presence-avatar-wrapper">

                <div class="avatar">
                  ${
                    avatarUrl
                      ? `<img
                          src="${escapeHtml(
                            avatarUrl
                          )}"
                          alt=""
                        />`
                      : escapeHtml(
                          getInitials(name)
                        )
                  }
                </div>

                <span
                  class="presence-dot ${escapeHtml(
                    status
                  )}"
                ></span>

              </div>

              <div class="active-user-info">
                <strong>
                  ${escapeHtml(name)}
                </strong>

                <span>
                  ${escapeHtml(status)}
                </span>
              </div>

            </div>
          `;
        })
        .join("")}

    </div>
  `;
}

/* =========================================================
   SIDEBAR
   ========================================================= */

function renderSidebar() {
  const studyPages = ["flashcards", "quiz-maker", "study-timer", "study-checklist", "chapter-tracker"];
  const studyExpanded = studyPages.includes(state.currentPage);
  return `
    <aside class="sidebar" id="sidebar">
      <div class="sidebar-brand">
        <div class="brand-mark"><img src="assets/studenthub-mark.svg" alt="MedPath logo" /></div>
        <div class="brand-text"><strong>MedPath</strong><span>Healthcare Learning Platform</span></div>
      </div>
      <nav class="sidebar-nav">
        <div class="nav-section-label">WORKSPACE</div>
        ${navButton("home","⌂","Home")}
        ${navButton("notifications","♧","Notifications")}
        ${navButton("messages","✉","Messages")}
        ${navButton("care-team","♡","The Care Team")}
        ${navButton("search","⌕","Search")}
        <div class="nav-section-label">LEARNING</div>
        ${navButton("catalog","▤","Course Catalog")}
        ${navButton("my-learning","▱","My Learning")}
        ${navButton("assessments","☑","Assessments & Practice")}
        ${navButton("credentials","✧","Credentials & CE")}
        <div class="nav-section-label">ACADEMICS</div>
        ${navButton("progress","▦","Academic Overview")}
        ${navButton("gradebook","▤","Gradebook")}
        ${navButton("analytics","↗","Performance Analytics")}
        ${navButton("reports","▧","Reports & Calculations")}
        <div class="nav-section-label">LEARNING</div>
        <button class="nav-item study-tools-toggle ${studyExpanded ? "active" : ""}" id="study-tools-toggle" type="button" aria-expanded="${studyExpanded}">
          <span class="nav-icon">${iconSvg("book")}</span><span>Study Tools</span><span class="nav-chevron">${studyExpanded ? "⌄" : "›"}</span>
        </button>
        <div class="sidebar-subnav" id="study-tools-nav" ${studyExpanded ? "" : "hidden"}>
          ${navButton("chapter-tracker","▣","Chapter Tracker")}
          ${navButton("flashcards","▤","Flashcards")}
          ${navButton("quiz-maker","✓","Quiz Maker")}
          ${navButton("study-timer","◷","Study Timer")}
          ${navButton("study-checklist","☑","Study Checklist")}
        </div>
        ${navButton("install","▣","Install MedPath")}
        ${state.isAdmin ? `<div class="nav-section-label">ADMINISTRATION</div>${navButton("admin","⬡","Admin Console")}` : ""}
      </nav>
      <div class="sidebar-footer">
        <div class="sidebar-user">
          <div class="avatar">${escapeHtml(getInitials(getDisplayName()))}</div>
          <div class="sidebar-user-info"><strong>${escapeHtml(getDisplayName())}</strong><span class="role-badge ${state.isAdmin ? "admin" : "student"}">${escapeHtml(getUserRole())}</span></div>
        </div>
      </div>
    </aside>
  `;
}

function navButton(page, icon, label) {
  return `
    <button
      class="nav-item ${
        state.currentPage === page
          ? "active"
          : ""
      }"
      data-page="${escapeHtml(page)}"
    >
      <span class="nav-icon">
        ${iconSvg(page)}
      </span>

      <span>
        ${escapeHtml(label)}
      </span>
    </button>
  `;
}

/* =========================================================
   TOPBAR
   ========================================================= */

/* =========================================================
   INSTALL STUDENTHUB
   ========================================================= */

function renderInstallMedPath() {
  const standalone =
    window.matchMedia?.("(display-mode: standalone)")?.matches ||
    window.navigator.standalone === true;

  return `
    <section class="page install-page">
      <div class="page-header">
        <div>
          <p class="eyebrow">STUDENTHUB APP</p>
          <h1>Student Hub App 📱</h1>
          <p>Add the Student Hub App to your Home Screen and use it like a real app.</p>
        </div>
      </div>
      <section class="panel install-panel">
        <div class="install-hero">
          <div class="install-logo"><img src="assets/studenthub-mark.svg" alt="MedPath logo"></div>
          <div>
            <h2>${standalone ? "Student Hub App is already installed" : "Take Student Hub App with you"}</h2>
            <p>${standalone ? "You're currently using the installed Student Hub App." : "Student Hub App for quick access from your Home Screen."}</p>
          </div>
        </div>
        <div class="install-actions">
          <button type="button" class="primary-button install-page-button" id="install-page-button" ${standalone ? "disabled" : ""}>
            ${standalone ? "✓ Already Installed" : "📱 Student Hub App"}
          </button>
        </div>
        <div class="install-instructions-grid">
          <article class="install-instruction-card">
            <div class="install-instruction-icon">🍎</div>
            <h3>iPhone / iPad</h3>
            <ol><li>Open MedPath in Safari.</li><li>Tap <strong>Share</strong>.</li><li>Tap <strong>Add to Home Screen</strong>.</li><li>Tap <strong>Add</strong>.</li></ol>
          </article>
          <article class="install-instruction-card">
            <div class="install-instruction-icon">🤖</div>
            <h3>Android</h3>
            <ol><li>Open MedPath in your browser.</li><li>Open the browser menu.</li><li>Tap <strong>Install app</strong> or <strong>Add to Home Screen</strong>.</li><li>Confirm.</li></ol>
          </article>
        </div>
        <div class="install-instructions-grid install-desktop-grid">
          <article class="install-instruction-card">
            <div class="install-instruction-icon">💻</div>
            <h3>Windows / Mac / Chromebook</h3>
            <ol><li>Open MedPath in Chrome or Edge.</li><li>Look for the install icon in the address bar, or open the browser menu.</li><li>Choose <strong>Install MedPath</strong> or <strong>Install page as app</strong>.</li><li>Confirm the install prompt.</li></ol>
          </article>
          <article class="install-instruction-card">
            <div class="install-instruction-icon">🔄</div>
            <h3>Keep MedPath Updated</h3>
            <p>MedPath checks for updated app files through your browser. After an update, reload the app to use the newest version.</p>
            <div class="install-update-actions">
              <button type="button" class="secondary-button" id="check-app-updates">Check for Updates</button>
              <span id="app-update-status" class="install-update-status" role="status" aria-live="polite">Version v1.0.0</span>
            </div>
          </article>
        </div>
        <div class="install-note">
          <strong>What you get</strong>
          <span>Quick Home Screen access in an app-style window, using your existing MedPath account and class data.</span>
        </div>
        <section class="install-whats-new">
          <div>
            <p class="eyebrow">CURRENT RELEASE</p>
            <h3>What’s New · v1.0.0</h3>
          </div>
          <ul>
            <li>MedPath home and student tools in one place.</li>
            <li>Account sign-in and password reset flows.</li>
            <li>Care Team messaging and notifications.</li>
            <li>Installable app experience on supported devices.</li>
          </ul>
          <details class="install-help">
            <summary>Need help installing?</summary>
            <p><strong>On iPhone or iPad:</strong> use Safari, tap Share, choose Add to Home Screen, then tap Add. If you don’t see the option, scroll through the Share menu.</p>
            <p><strong>On Android:</strong> open MedPath in Chrome, tap the three-dot menu, then choose Install app or Add to Home Screen.</p>
            <p><strong>On a computer:</strong> use Chrome or Edge and look for the install icon near the address bar or the Install option in the browser menu.</p>
            <p>If installation is unavailable, you can still use MedPath in your browser.</p>
          </details>
        </section>
      </section>
    </section>
  `;
}

function attachInstallPageEvents() {
  const button = $("#install-page-button");
  if (button) {
    const refresh = () => {
      const installed = window.matchMedia?.("(display-mode: standalone)")?.matches || window.navigator.standalone === true;
      button.disabled = installed;
      button.textContent = installed ? "✓ Already Installed" : "📱 Student Hub App";
    };
    if (!button.disabled) {
      button.addEventListener("click", () => {
        if (typeof window.studentHubInstall === "function") window.studentHubInstall();
      });
    }
    window.addEventListener("medpath-install-available", refresh);
    window.addEventListener("medpath-app-installed", refresh);
  }

  const updateButton = $("#check-app-updates");
  const updateStatus = $("#app-update-status");
  if (updateButton && updateStatus) {
    updateButton.addEventListener("click", async () => {
      if (updateButton.dataset.reload === "true") {
        window.location.reload();
        return;
      }
      updateButton.disabled = true;
      updateStatus.textContent = "Checking for updates…";
      try {
        if (!("serviceWorker" in navigator)) {
          updateStatus.textContent = "Your browser updates MedPath when you reopen it.";
          return;
        }
        const registration = await navigator.serviceWorker.getRegistration("./");
        if (!registration) {
          await navigator.serviceWorker.register("./sw.js");
          updateStatus.textContent = "Update support is now enabled. Reload MedPath and check again.";
          return;
        }
        registration.addEventListener("updatefound", () => {
          const worker = registration.installing;
          if (!worker) return;
          worker.addEventListener("statechange", () => {
            if (worker.state === "installed" && navigator.serviceWorker.controller) {
              updateStatus.textContent = "A new version is ready. Reload to finish updating.";
              updateButton.textContent = "Reload MedPath";
              updateButton.dataset.reload = "true";
            }
          });
        });
        await registration.update();
        if (registration.waiting) {
          updateStatus.textContent = "A new version is ready. Reload to finish updating.";
          updateButton.textContent = "Reload MedPath";
          updateButton.dataset.reload = "true";
        } else if (updateButton.dataset.reload !== "true") {
          updateStatus.textContent = "Check complete. If app files changed, your browser will refresh them; reopen MedPath if needed.";
        }
      } catch (error) {
        console.error("MedPath update check failed:", error);
        updateStatus.textContent = "Couldn’t check right now. Check your connection and try again.";
      } finally {
        updateButton.disabled = false;
      }
    });
  }
}

function renderTopbar() {
  const unread =
    state.notifications.filter(
      (item) => !item.read
    ).length;

  return `
    <header class="topbar">

      <div class="topbar-left">

        <button
          class="mobile-menu-button"
          id="mobile-menu-button"
          aria-label="Open menu"
        >
          ${iconSvg("book",22)}
        </button>

        <div class="topbar-title">
          ${escapeHtml(
            getPageTitle()
          )}
        </div>

      </div>

      <div class="topbar-actions">

        <button class="topbar-theme-button" id="theme-toggle" type="button" aria-label="Switch color theme" title="Switch color theme"><span class="theme-sun">☼</span><span class="theme-moon">☾</span></button>
        <button class="topbar-search-button" id="topbar-search-button" title="Search MedPath" aria-label="Search MedPath" type="button">${iconSvg("search")} <span>Search</span></button>

        <button
          class="topbar-icon-button"
          id="messages-button"
          title="Messages"
          aria-label="Messages"
        >
          ${iconSvg("messages")}
        </button>

        <button
          class="topbar-icon-button notification-button"
          id="notifications-button"
          title="Notifications"
          aria-label="Notifications"
        >
          ${iconSvg("notifications")}

          <span
            class="notification-badge ${
              unread ? "has-unread" : ""
            }"
            id="notification-badge"
          >
            ${unread}
          </span>

        </button>

        <button
          class="account-button"
          id="account-button"
          aria-label="Account"
        >

          <span class="avatar small-avatar">
            ${state.profile?.avatar_url
              ? '<img src="' + escapeHtml(state.profile.avatar_url) + '" alt="" />'
              : escapeHtml(getInitials(getDisplayName()))}
          </span>

          <span class="account-name">
            ${escapeHtml(
              getDisplayName()
            )}
          </span>

          <span class="account-role-badge role-badge ${state.isAdmin ? "admin" : "student"}">${escapeHtml(getUserRole())}</span>

          <span class="account-chevron">
            ⌄
          </span>

        </button>

      </div>

      <div
        class="account-menu"
        id="account-menu"
        hidden
      >

        <div class="account-menu-role">
          <span class="account-menu-role-label">Signed in as</span>
          <span class="role-badge ${state.isAdmin ? "admin" : "student"}">${escapeHtml(getUserRole())}</span>
        </div>

        <button data-account-action="profile">
          👤 My Profile
        </button>

        <button data-account-action="details">
          ⚙️ Account Details
        </button>

        <button data-account-action="security">
          🔐 Password & Security
        </button>

        <button data-account-action="privacy">
          🛡️ Privacy
        </button>

        <button data-account-action="appearance">
          🎨 Appearance / Theme
        </button>

        <button data-account-action="export">
          📦 Export My Data
        </button>

        <button data-account-action="notifications">
          🔔 Notification Settings
        </button>

        <button
          data-account-action="signout"
          class="danger-menu-item"
        >
          🚪 Sign Out
        </button>

      </div>

      <div
        class="notification-panel"
        id="notification-panel"
        hidden
      >

        <div class="notification-panel-header">

          <strong>
            Notifications
          </strong>

          <button
            id="close-notifications"
          >
            ×
          </button>

        </div>

        <div
          id="notification-list"
          class="notification-list"
        >
          ${renderNotifications()}
        </div>

      </div>

    </header>
  `;
}

function getPageTitle() {
  const titles = {
    home: "Learning Home",
    catalog: "Course Catalog",
    "my-learning": "My Learning",
    assessments: "Assessments & Practice",
    credentials: "Credentials & Continuing Education",
    calendar: "Calendar",
    assignments: "Assignments",
    notifications: "Notifications",
    messages: "Messages",
    "care-team": "The Care Team",
    flashcards: "Flashcards",
    "quiz-maker": "Quiz Maker",
    "study-timer": "Study Timer",
    "study-checklist":
      "Study Checklist",
    "chapter-tracker":
      "Chapter Tracker",
    progress: "Academic Overview",
    gradebook: "Detailed Gradebook",
    analytics: "Performance Analytics",
    reports: "Reports & Calculations",
    install: "Install MedPath",
    profile: "My Profile",
    account: "Account",
    search: "Search"
  };

  return (
    titles[state.currentPage] ||
    "MedPath"
  );
}

/* =========================================================
   APP SHELL
   ========================================================= */

function renderAppShell() {
  const app = $("#app");

  if (!app) return;

  app.innerHTML = `
    <div class="app-shell">

      ${renderSidebar()}

      <div
        class="mobile-overlay"
        id="mobile-overlay"
      ></div>

      <div class="main-area">

        ${renderTopbar()}

        <main
          class="page-container"
          id="page-container"
        >
          ${renderPageContent()}
        </main>

      </div>

    </div>
  `;

  attachShellEvents();

  window.dispatchEvent(new Event("studenthub-shell-ready"));
}

function attachShellEvents() {
  $("#study-tools-toggle")?.addEventListener("click", () => {
    const submenu = $("#study-tools-nav");
    const toggle = $("#study-tools-toggle");
    if (!submenu || !toggle) return;
    submenu.hidden = !submenu.hidden;
    toggle.setAttribute("aria-expanded", String(!submenu.hidden));
    const chevron = toggle.querySelector(".nav-chevron");
    if (chevron) chevron.textContent = submenu.hidden ? "›" : "⌄";
  });
  document
    .querySelectorAll("[data-page]")
    .forEach((button) => {
      button.addEventListener(
        "click",
        () => {
          navigate(
            button.dataset.page
          );
        }
      );
    });

  $("#mobile-menu-button")
    ?.addEventListener(
      "click",
      openMobileMenu
    );

  $("#mobile-overlay")
    ?.addEventListener(
      "click",
      closeMobileMenu
    );

  $("#account-button")
    ?.addEventListener(
      "click",
      toggleAccountMenu
    );

  $("#notifications-button")
    ?.addEventListener(
      "click",
      () => navigate("notifications")
    );

  $("#close-notifications")
    ?.addEventListener(
      "click",
      closeNotificationPanel
    );

  $("#messages-button")
    ?.addEventListener(
      "click",
      () => navigate("messages")
    );

  $("#topbar-search-button")?.addEventListener("click", () => navigate("search"));
  $("#theme-toggle")?.addEventListener("click", () => toggleTheme());

  document
    .querySelectorAll(
      "[data-account-action]"
    )
    .forEach((button) => {
      button.addEventListener(
        "click",
        () => {
          handleAccountAction(
            button.dataset
              .accountAction
          );
        }
      );
    });
}

function openMobileMenu() {
  $("#sidebar")
    ?.classList.add("open");

  $("#mobile-overlay")
    ?.classList.add("visible");
}

function closeMobileMenu() {
  $("#sidebar")
    ?.classList.remove("open");

  $("#mobile-overlay")
    ?.classList.remove("visible");
}

function toggleAccountMenu() {
  const menu = $("#account-menu");

  if (!menu) return;

  menu.hidden = !menu.hidden;

  closeNotificationPanel();
}

function toggleNotificationPanel() {
  const panel =
    $("#notification-panel");

  if (!panel) return;

  panel.hidden = !panel.hidden;

  const menu =
    $("#account-menu");

  if (menu) {
    menu.hidden = true;
  }
}

function closeNotificationPanel() {
  const panel =
    $("#notification-panel");

  if (panel) {
    panel.hidden = true;
  }
}

/* =========================================================
   ROUTER
   ========================================================= */

async function navigate(page) {
  state.currentPage = page;

  closeMobileMenu();

  renderAppShell();

  await hydratePage(page);
}

function renderPageContent() {
  switch (state.currentPage) {
    case "home":
      return renderHome();

    case "catalog":
      return renderCourseCatalog();

    case "course-detail":
      return renderCourseDetail();

    case "lesson":
      return renderLesson();

    case "my-learning":
      return renderMyLearning();

    case "assessments":
      return medpathAssessmentSession ? renderAssessmentQuestion() : renderAssessmentsHub();

    case "credentials":
      return renderCredentialsHub();

    case "calendar":
      return renderCalendar();

    case "assignments":
      return renderAssignments();

    case "notifications":
      return renderNotificationPage();

    case "messages":
      return renderMessagesPage();

    case "care-team":
      return renderCareTeam();

    case "flashcards":
      return renderFlashcards();

    case "quiz-maker":
      return renderQuizMaker();

    case "study-timer":
      return renderStudyTimer();

    case "study-checklist":
      return renderStudyChecklist();

    case "chapter-tracker":
      return renderChapterTracker();

    case "progress":
      return renderProgress();

    case "gradebook":
      return renderGradebook();

    case "analytics":
      return renderAnalytics();

    case "reports":
      return renderAcademicReports();

    case "install":
      return renderInstallMedPath();

    case "profile":
      return renderProfile();

    case "account":
      return renderAccount();

    case "admin":
      return renderAdmin();
    case "search":
      return renderSearch();

    default:
      return renderHome();
  }
}

async function hydratePage(page) {
  if (page === "home") {
    await hydrateHome();
  }

  if (page === "catalog") attachCatalogEvents();
  if (page === "assessments") attachAssessmentEvents();

  if (page === "course-detail" || page === "lesson" || page === "my-learning") {
    loadCourseProgress();
    attachLearningEngineEvents();
  }

  if (page === "calendar") {
    await hydrateCalendar();
  }

  if (page === "assignments") {
    await hydrateAssignments();
  }

  if (page === "notifications") {
    await hydrateNotificationsPage();
  }

  if (page === "messages") {
    await hydrateMessages();
  }

  if (page === "care-team") {
    await hydrateCareTeam();
  }

  if (page === "flashcards") {
    await hydrateFlashcards();
  }

  if (page === "quiz-maker") {
    await hydrateQuizMaker();
  }

  if (page === "study-timer") {
    await hydrateStudyTimer();
  }

  if (page === "study-checklist") {
    await hydrateStudyChecklist();
  }

  if (page === "chapter-tracker") {
    await hydrateChapterTracker();
  }

  if (["progress", "gradebook", "analytics", "reports"].includes(page)) {
    await hydrateAcademicPage(page);
  }

  if (page === "install") {
    attachInstallPageEvents();
  }

  if (page === "profile") {
    await hydrateProfile();
  }

  if (page === "account") {
    await hydrateAccount();
  }
  if (page === "admin") {
    await hydrateAdmin();
  }

  if (page === "search") {
    await hydrateSearch();
  }
}


const STUDENTHUB_PATHWAYS=[
{id:"nursing",category:"nursing",title:"Nursing & Patient Care",subtitle:"Build foundational and advanced nursing knowledge.",roles:"CNA · LPN/LVN · RN · APRN",icon:"✚",available:true,detail:"Your existing CNA class, chapter tracker, gradebook, and study tools remain available here. Additional nursing pathways can be added as course content is published."},
{id:"ems",category:"ems",title:"Emergency Medical Services",subtitle:"Explore prehospital care, assessment, and emergency response.",roles:"EMT · AEMT · Paramedic",icon:"✚",detail:"A pathway preview for EMS education. Course modules will appear here when published."},
{id:"allied",category:"allied",title:"Allied Health",subtitle:"Support patient care across clinical settings.",roles:"Medical Assistant · PCT · Medication Aide",icon:"＋",detail:"A pathway preview for allied health education. Course modules will appear here when published."},
{id:"diagnostics",category:"diagnostics",title:"Diagnostics & Imaging",subtitle:"Learn the foundations of testing and diagnostic services.",roles:"Phlebotomy · Laboratory · Radiology",icon:"⌕",detail:"A pathway preview for diagnostics and imaging education. Course modules will appear here when published."},
{id:"rehab",category:"rehab",title:"Rehabilitation & Therapy",subtitle:"Explore recovery, mobility, and therapeutic care.",roles:"PT · PTA · OT · OTA · Respiratory Therapy",icon:"↗",detail:"A pathway preview for rehabilitation and therapy education. Course modules will appear here when published."},
{id:"pharmacy",category:"allied",title:"Medication & Pharmacy",subtitle:"Strengthen medication-safety and pharmacy knowledge.",roles:"Medication Aide · Pharmacy Technician · Nursing",icon:"＋",detail:"A pathway preview for medication and pharmacy education. Course modules will appear here when published."},
{id:"professional",category:"professional",title:"Professional Development",subtitle:"Build communication, leadership, and workplace skills.",roles:"Every healthcare professional",icon:"◇",detail:"A pathway preview for professional development. Courses will appear here when published."},
{id:"exploring",category:"professional",title:"Explore Healthcare",subtitle:"Discover healthcare roles and plan your learning journey.",roles:"Future healthcare students",icon:"◎",detail:"A starting point for people exploring healthcare careers. Introductory learning content can be added here."}
];

/* =========================================================
   COURSE LEARNING ENGINE — INITIAL CNA COURSE
   Progress is intentionally device-local until the secure
   learning-progress database migration is verified.
   ========================================================= */

const STUDENTHUB_COURSES = [{
  id: "cna-foundations",
  title: "CNA Foundations",
  subtitle: "A guided introduction to nursing assistant care.",
  profession: "Certified Nursing Assistant",
  level: "Foundational",
  estimatedMinutes: 75,
  description: "Build a strong foundation in the role of the nursing assistant, resident rights, infection prevention, safety, personal care, and communication.",
  modules: [
    {
      id: "cna-role",
      title: "Module 1 · The CNA Role & Person-Centered Care",
      description: "Understand your responsibilities and the importance of dignity, choice, and communication.",
      lessons: [
        { id: "cna-role-1", title: "The Nursing Assistant's Role", minutes: 8, sections: [
          { heading: "Your role on the care team", body: "Nursing assistants provide hands-on support with activities of daily living, observe changes, report concerns, and help maintain a safe, respectful environment. You work under the direction of licensed nursing staff and follow the care plan, facility policies, and your authorized scope of practice." },
          { heading: "Know your boundaries", body: "Do not perform tasks you have not been trained and authorized to perform. When a request is outside your role or you are unsure, pause and ask the nurse for direction. Never guess, change a treatment plan, or make promises about clinical outcomes." },
          { heading: "Observation matters", body: "You spend meaningful time with residents. Notice changes in appearance, behavior, appetite, mobility, skin condition, comfort, and usual routines. Report new or worsening concerns promptly to the nurse, using clear and objective descriptions." }
        ]},
        { id: "cna-role-2", title: "Resident Rights & Person-Centered Care", minutes: 9, sections: [
          { heading: "Dignity, privacy, and choice", body: "Treat each person as an individual. Knock before entering, explain care before beginning, provide privacy, use the person's preferred name, and support reasonable choices about daily routines whenever possible." },
          { heading: "Respect and independence", body: "Encourage residents to do what they can safely do for themselves. Offer assistance without rushing or taking over. Respect cultural preferences, communication needs, personal belongings, and the right to refuse care." },
          { heading: "If care is refused", body: "Stay calm, listen, and do not argue or force care. Explain the purpose in a respectful way, preserve the person's dignity, and report the refusal to the nurse according to facility policy." }
        ]}
      ]
    },
    {
      id: "cna-safety",
      title: "Module 2 · Infection Prevention & Safety",
      description: "Practice everyday habits that reduce risk and protect residents and staff.",
      lessons: [
        { id: "cna-safety-1", title: "Hand Hygiene & Standard Precautions", minutes: 10, sections: [
          { heading: "Hand hygiene comes first", body: "Clean your hands at the moments required by your training and facility policy, including before and after resident contact, after removing gloves, and after contact with potentially contaminated surfaces. Use soap and water or an approved alcohol-based hand rub as appropriate to the situation." },
          { heading: "Standard precautions", body: "Treat blood, body fluids, non-intact skin, and mucous membranes as potentially infectious. Select personal protective equipment based on the expected exposure and follow the facility's instructions for putting it on and removing it safely." },
          { heading: "Gloves are not hand hygiene", body: "Change gloves between tasks and residents as required. Remove gloves without contaminating your hands, then perform hand hygiene. Never wash or reuse disposable gloves." }
        ]},
        { id: "cna-safety-2", title: "Resident Safety & Fall Prevention", minutes: 9, sections: [
          { heading: "Prepare the environment", body: "Keep walkways clear, place needed items within reach, ensure adequate lighting, and follow the care plan for footwear, mobility aids, and transfer assistance. Check that the call light is accessible before leaving." },
          { heading: "Follow the care plan", body: "Use the transfer method and level of assistance documented for the resident. Do not improvise a lift or transfer when equipment, staff, or instructions are missing. Ask for help when a task requires it." },
          { heading: "Respond to a fall", body: "Stay with the resident, call for the nurse and follow facility emergency procedures. Do not move the person unless there is immediate danger or the response protocol directs it. Report what you observed without guessing about injuries." }
        ]}
      ]
    },
    {
      id: "cna-daily-care",
      title: "Module 3 · Daily Care & Communication",
      description: "Support comfort and independence while communicating important observations.",
      lessons: [
        { id: "cna-daily-1", title: "Personal Care, Comfort & Dignity", minutes: 10, sections: [
          { heading: "Plan before you begin", body: "Review the care plan, gather supplies, explain each step, and provide privacy. Encourage the resident to participate as much as they safely can. Keep the person covered except for the area being cared for." },
          { heading: "Respect preferences", body: "Ask about preferences and explain options. Use gentle, respectful communication and allow enough time. Be alert for pain, shortness of breath, dizziness, skin changes, or distress and report concerns to the nurse." },
          { heading: "Finish safely", body: "Leave the resident comfortable, the bed and equipment in the position required by the care plan, personal items and call light within reach, and the area clean and safe. Perform hand hygiene." }
        ]},
        { id: "cna-daily-2", title: "Observation, Reporting & Team Communication", minutes: 9, sections: [
          { heading: "Be specific and objective", body: "Describe what you saw, heard, or measured rather than making assumptions. For example, report that a resident ate only a few bites of lunch rather than labeling the resident as uncooperative." },
          { heading: "Use the right communication path", body: "Report urgent changes immediately to the nurse. Follow facility procedures for routine observations, documentation, and handoff communication. Protect confidential information and discuss resident details only with authorized people for care-related reasons." },
          { heading: "Close the loop", body: "If you report a concern, make sure the appropriate staff member receives the message. If the resident's condition worsens or you do not receive needed direction, escalate according to facility policy." }
        ]}
      ]
    }
  ]
}];

function getActiveCourse() {
  return STUDENTHUB_COURSES.find(course => course.id === state.currentCourseId) || STUDENTHUB_COURSES[0];
}

function getCourseLessons(course = getActiveCourse()) {
  return course.modules.flatMap(module => module.lessons.map(lesson => ({ ...lesson, moduleId: module.id, moduleTitle: module.title })));
}

function getCourseProgressStorageKey() {
  return "studenthub-course-progress:" + String(state.user?.id || "guest");
}

function loadCourseProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(getCourseProgressStorageKey()) || "[]");
    state.courseProgress = Array.isArray(saved) ? saved.filter(id => typeof id === "string") : [];
  } catch (error) {
    console.warn("Course progress could not be loaded from this device:", error);
    state.courseProgress = [];
  }
  return state.courseProgress;
}

function saveCourseProgress() {
  try {
    localStorage.setItem(getCourseProgressStorageKey(), JSON.stringify(state.courseProgress));
    return true;
  } catch (error) {
    console.warn("Course progress could not be saved on this device:", error);
    showMessage("Progress could not be saved on this device.", "error");
    return false;
  }
}

function getCourseProgressSummary(course = getActiveCourse()) {
  const lessons = getCourseLessons(course);
  const completed = lessons.filter(lesson => state.courseProgress.includes(lesson.id)).length;
  return { completed, total: lessons.length, percent: lessons.length ? Math.round(completed / lessons.length * 100) : 0 };
}

function renderCourseProgress(course = getActiveCourse()) {
  const progress = getCourseProgressSummary(course);
  return `<div class="course-progress-block"><div class="course-progress-label"><strong>${progress.percent}% complete</strong><span>${progress.completed} of ${progress.total} lessons</span></div><div class="course-progress-track" role="progressbar" aria-label="Course progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress.percent}"><span style="width:${progress.percent}%"></span></div></div>`;
}

function renderCourseDetail() {
  loadCourseProgress();
  const course = getActiveCourse();
  const progress = getCourseProgressSummary(course);
  const modules = course.modules.map((module, index) => `
    <section class="course-module">
      <div class="course-module-heading"><div><span class="eyebrow">MODULE ${index + 1}</span><h2>${escapeHtml(module.title.replace(/^Module \d+ · /, ""))}</h2><p>${escapeHtml(module.description)}</p></div><span class="course-module-count">${module.lessons.length} lessons</span></div>
      <div class="course-lesson-list">${module.lessons.map((lesson, lessonIndex) => {
        const done = state.courseProgress.includes(lesson.id);
        return `<button class="course-lesson-row" type="button" data-open-lesson="${lesson.id}"><span class="course-lesson-number ${done ? "complete" : ""}">${done ? "✓" : String(lessonIndex + 1).padStart(2,"0")}</span><span class="course-lesson-copy"><strong>${escapeHtml(lesson.title)}</strong><small>${lesson.minutes} min · Reading lesson</small></span><span class="course-lesson-status">${done ? "Completed" : "Start lesson"} →</span></button>`;
      }).join("")}</div>
    </section>`).join("");
  return `<section class="page learning-platform-page course-engine-page">
    <button class="course-back-link" type="button" data-page="catalog">← Course Catalog</button>
    <div class="course-hero"><div><span class="eyebrow">CNA LEARNING PATHWAY · FOUNDATIONAL</span><h1>${escapeHtml(course.title)}</h1><p>${escapeHtml(course.description)}</p><div class="course-hero-meta"><span>${course.modules.length} modules</span><span>${progress.total} lessons</span><span>${course.estimatedMinutes} min estimated</span></div></div><div class="course-hero-icon">${iconSvg("book",36)}</div></div>
    <div class="course-progress-panel"><div class="course-progress-top"><div><span class="eyebrow">YOUR PROGRESS</span><h2>Keep moving forward</h2></div><strong>${progress.percent}%</strong></div>${renderCourseProgress(course)}<p>Progress is currently saved on this device for your account. It is not yet synced across devices.</p></div>
    <div class="course-module-list">${modules}</div>
    <p class="catalog-footnote">Educational study material only. Follow your instructor, current facility policies, care plans, and applicable scope-of-practice requirements. This course does not issue a credential or replace required training or state testing.</p>
  </section>`;
}

function renderLesson() {
  loadCourseProgress();
  const course = getActiveCourse();
  const lessons = getCourseLessons(course);
  const index = lessons.findIndex(lesson => lesson.id === state.currentLessonId);
  const lesson = lessons[index];
  if (!lesson) return renderCourseDetail();
  const done = state.courseProgress.includes(lesson.id);
  const sections = lesson.sections.map(section => `<section class="lesson-content-section"><h2>${escapeHtml(section.heading)}</h2><p>${escapeHtml(section.body)}</p></section>`).join("");
  return `<section class="page learning-platform-page course-engine-page">
    <button class="course-back-link" type="button" data-page="course-detail">← Back to ${escapeHtml(course.title)}</button>
    <div class="lesson-layout">
      <article class="lesson-reader">
        <div class="lesson-reader-top"><span class="eyebrow">${escapeHtml(lesson.moduleTitle)}</span><span class="lesson-duration">${lesson.minutes} min read</span></div>
        <h1>${escapeHtml(lesson.title)}</h1>
        <p class="lesson-intro">Build your understanding, then mark this lesson complete when you're ready.</p>
        <div class="lesson-content">${sections}</div>
        <div class="lesson-completion-panel"><div><strong>${done ? "Lesson completed" : "Finished reading?"}</strong><p>${done ? "Your progress is saved on this device." : "Mark this lesson complete to update your course progress."}</p></div><button class="primary-button" type="button" data-complete-lesson="${lesson.id}" ${done ? "disabled" : ""}>${done ? "✓ Completed" : "Mark as complete"}</button></div>
        <div class="lesson-pagination"><button class="secondary-button" type="button" data-lesson-index="${index - 1}" ${index === 0 ? "disabled" : ""}>← Previous lesson</button><button class="primary-button" type="button" data-lesson-index="${index + 1}" ${index === lessons.length - 1 ? "disabled" : ""}>Next lesson →</button></div>
      </article>
      <aside class="lesson-sidebar"><span class="eyebrow">COURSE PROGRESS</span><h2>${escapeHtml(course.title)}</h2>${renderCourseProgress(course)}<p>${index + 1} of ${lessons.length} lessons</p><button class="course-sidebar-link" type="button" data-page="course-detail">View all modules and lessons →</button></aside>
    </div>
  </section>`;
}

function attachLearningEngineEvents() {
  document.querySelectorAll("[data-open-course]").forEach(button => button.addEventListener("click", () => {
    state.currentCourseId = button.dataset.openCourse || "cna-foundations";
    navigate("course-detail");
  }));
  document.querySelectorAll("[data-open-lesson]").forEach(button => button.addEventListener("click", () => {
    state.currentLessonId = button.dataset.openLesson;
    navigate("lesson");
  }));
  document.querySelectorAll("[data-complete-lesson]").forEach(button => button.addEventListener("click", () => {
    const lessonId = button.dataset.completeLesson;
    if (!state.courseProgress.includes(lessonId)) {
      state.courseProgress = [...state.courseProgress, lessonId];
      if (saveCourseProgress()) {
        showMessage("Lesson marked complete.");
        renderAppShell();
        attachLearningEngineEvents();
      }
    }
  }));
  document.querySelectorAll("[data-lesson-index]").forEach(button => button.addEventListener("click", () => {
    const nextIndex = Number(button.dataset.lessonIndex);
    const lessons = getCourseLessons();
    if (Number.isInteger(nextIndex) && lessons[nextIndex]) {
      state.currentLessonId = lessons[nextIndex].id;
      navigate("lesson");
    }
  }));
}

function renderCourseCatalog(){return `<section class="page learning-platform-page"><div class="platform-page-intro"><div><span class="eyebrow">LEARN WITHOUT LIMITS</span><h1>Course Catalog</h1><p>Explore learning pathways across the healthcare community.</p></div><div class="catalog-intro-mark">${iconSvg("catalog",30)}</div></div><div class="catalog-availability-note"><span class="catalog-availability-dot"></span><div><strong>Start learning today</strong><p>The current live learning workspace is the existing CNA program. Other pathways are previews while their courses are being developed.</p></div></div><div class="catalog-toolbar"><label class="catalog-search-wrap">${iconSvg("search",18)}<input id="catalog-search" type="search" placeholder="Search roles, professions, or pathways..." aria-label="Search healthcare pathways"><button id="catalog-search-clear" class="catalog-search-clear" type="button" aria-label="Clear search" hidden>${iconSvg("close",16)}</button></label></div><div class="catalog-filters" role="group" aria-label="Filter pathways"><button class="catalog-filter active" type="button" data-filter="all" aria-pressed="true">All pathways</button><button class="catalog-filter" type="button" data-filter="nursing" aria-pressed="false">Nursing</button><button class="catalog-filter" type="button" data-filter="ems" aria-pressed="false">Emergency services</button><button class="catalog-filter" type="button" data-filter="allied" aria-pressed="false">Allied health</button><button class="catalog-filter" type="button" data-filter="diagnostics" aria-pressed="false">Diagnostics</button><button class="catalog-filter" type="button" data-filter="rehab" aria-pressed="false">Rehabilitation</button><button class="catalog-filter" type="button" data-filter="professional" aria-pressed="false">Professional development</button></div><div class="catalog-results-heading"><div><span class="eyebrow">DISCOVER YOUR DIRECTION</span><h2>Healthcare learning pathways</h2></div><span id="catalog-result-count" aria-live="polite">8 pathways</span></div><div class="pathway-grid" id="pathway-grid">${STUDENTHUB_PATHWAYS.map(renderPathwayCard).join("")}</div><div class="catalog-no-results" id="catalog-no-results" hidden><span>${iconSvg("search",24)}</span><h3>No pathways found</h3><p>Try another search term or choose a different category.</p><button class="secondary-button" id="catalog-reset" type="button">Clear filters</button></div><p class="catalog-footnote">Pathway previews show areas MedPath is designed to support. Course availability depends on published learning content; no enrollment, completion, or credential is implied.</p></section>`;}
function renderPathwayCard(p){return `<article class="pathway-card" data-category="${p.category}" data-search="${escapeHtml((p.title+" "+p.subtitle+" "+p.roles+" "+p.detail).toLowerCase())}"><div class="pathway-card-top"><span class="pathway-icon">${p.icon}</span><span class="pathway-status ${p.available?"available":""}">${p.available?"CNA learning available":"Pathway preview"}</span></div><h3>${escapeHtml(p.title)}</h3><p>${escapeHtml(p.subtitle)}</p><div class="pathway-roles">${escapeHtml(p.roles)}</div><div class="pathway-card-bottom">${p.available?'<button class="pathway-action" type="button" data-open-course="cna-foundations">Explore CNA course <span>→</span></button><button class="pathway-action secondary" type="button" data-open-cna>Open chapter tracker <span>→</span></button>':'<button class="pathway-action secondary" type="button" data-pathway-preview="'+p.id+'" aria-expanded="false">Explore pathway <span>→</span></button>'}</div><div class="pathway-detail" id="pathway-detail-${p.id}" hidden>${escapeHtml(p.detail)}</div></article>`;}
function attachCatalogEvents(){const grid=$("#pathway-grid");if(!grid)return;const search=$("#catalog-search");const clearSearch=$("#catalog-search-clear");const noResults=$("#catalog-no-results");const count=$("#catalog-result-count");let filter="all";const update=()=>{const q=(search?.value||"").trim().toLowerCase();let n=0;grid.querySelectorAll(".pathway-card").forEach(card=>{const show=(filter==="all"||card.dataset.category===filter)&&(!q||card.dataset.search.includes(q));card.hidden=!show;if(show)n++;});if(count)count.textContent=n+" of "+STUDENTHUB_PATHWAYS.length+" pathways";if(noResults)noResults.hidden=n!==0;if(clearSearch)clearSearch.hidden=!q;};const setFilter=(next)=>{filter=next;document.querySelectorAll("[data-filter]").forEach(btn=>{const active=btn.dataset.filter===filter;btn.classList.toggle("active",active);btn.setAttribute("aria-pressed",String(active));});update();};search?.addEventListener("input",update);clearSearch?.addEventListener("click",()=>{if(search)search.value="";search?.focus();update();});document.querySelectorAll("[data-filter]").forEach(btn=>btn.addEventListener("click",()=>setFilter(btn.dataset.filter)));$("#catalog-reset")?.addEventListener("click",()=>{if(search)search.value="";setFilter("all");});grid.querySelectorAll("[data-open-course]").forEach(btn=>btn.addEventListener("click",()=>{state.currentCourseId=btn.dataset.openCourse||"cna-foundations";navigate("course-detail");}));grid.querySelectorAll("[data-open-cna]").forEach(btn=>btn.addEventListener("click",()=>navigate("chapter-tracker")));grid.querySelectorAll("[data-pathway-preview]").forEach(btn=>btn.addEventListener("click",()=>{const detail=grid.querySelector("#pathway-detail-"+btn.dataset.pathway);if(detail){detail.hidden=!detail.hidden;btn.setAttribute("aria-expanded",String(!detail.hidden));btn.innerHTML=detail.hidden?'Explore pathway <span>→</span>':'Close preview <span>↑</span>';}}));}
function renderMyLearning() {
  loadCourseProgress();
  const classes = state.classes || [];
  const course = getActiveCourse();
  const lessons = getCourseLessons(course);
  const progress = getCourseProgressSummary(course);
  const nextLesson = lessons.find(lesson => !state.courseProgress.includes(lesson.id));
  const moduleCards = course.modules.map((module,index) => {
    const completed = module.lessons.filter(lesson => state.courseProgress.includes(lesson.id)).length;
    const percent = module.lessons.length ? Math.round(completed/module.lessons.length*100) : 0;
    return `<article class="my-learning-module"><div class="my-learning-module-top"><span class="my-learning-module-number">0${index+1}</span><span class="my-learning-module-count">${completed}/${module.lessons.length} complete</span></div><h3>${escapeHtml(module.title.replace(/^Module \\d+ · /,""))}</h3><p>${escapeHtml(module.description)}</p><div class="my-learning-mini-track" role="progressbar" aria-label="${escapeHtml(module.title)} progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><span style="width:${percent}%"></span></div><small>${percent}% completed</small><button type="button" class="my-learning-module-link" data-open-course="cna-foundations">View module lessons →</button></article>`;
  }).join("");
  const nextAction = nextLesson ? `<button type="button" class="my-learning-resume-button" data-open-lesson="${nextLesson.id}">Continue learning <span>→</span></button>` : `<button type="button" class="my-learning-resume-button" data-open-course="cna-foundations">Review completed course <span>→</span></button>`;
  return `<section class="page learning-platform-page my-learning-dashboard">
    <div class="platform-page-intro"><div><span class="eyebrow">YOUR PERSONAL WORKSPACE</span><h1>My Learning</h1><p>Your learning, your pace. Pick up where you left off and see how far you've come.</p></div><div class="catalog-intro-mark">${iconSvg("my-learning",30)}</div></div>
    <section class="my-learning-stat-grid" aria-label="Learning summary">
      <article class="my-learning-stat"><span class="my-learning-stat-icon">${iconSvg("catalog",20)}</span><div><strong>${classes.length+1}</strong><span>Learning spaces</span></div></article>
      <article class="my-learning-stat"><span class="my-learning-stat-icon">${iconSvg("progress",20)}</span><div><strong>${progress.percent}%</strong><span>Course progress</span></div></article>
      <article class="my-learning-stat"><span class="my-learning-stat-icon">${iconSvg("assessments",20)}</span><div><strong>${progress.completed}</strong><span>Lessons completed</span></div></article>
      <article class="my-learning-stat"><span class="my-learning-stat-icon">${iconSvg("book",20)}</span><div><strong>${progress.total-progress.completed}</strong><span>Lessons remaining</span></div></article>
    </section>
    <section class="my-learning-continue"><div class="my-learning-continue-copy"><span class="eyebrow">PICK UP WHERE YOU LEFT OFF</span><h2>${nextLesson?escapeHtml(nextLesson.title):"You've completed this course!"}</h2><p>${nextLesson?"Your next lesson is ready whenever you are. Keep building your knowledge one step at a time.":"You've completed every lesson in this learning pathway. You can revisit any lesson whenever you want."}</p><div class="my-learning-continue-meta"><span>${progress.completed} of ${progress.total} lessons completed</span><span>·</span><span>${progress.percent}% progress</span></div>${nextAction}</div><div class="my-learning-ring" role="img" aria-label="${progress.percent}% course progress" style="--progress-angle:${progress.percent*3.6}deg"><div><strong>${progress.percent}%</strong><span>complete</span></div></div></section>
    <div class="my-learning-section-heading"><div><span class="eyebrow">YOUR ACTIVE PATHWAY</span><h2>${escapeHtml(course.title)}</h2></div><button class="my-learning-subtle-link" type="button" data-open-course="cna-foundations">Open full course →</button></div>
    <div class="my-learning-module-grid">${moduleCards}</div>
    <section class="my-learning-lesson-panel"><div class="my-learning-section-heading"><div><span class="eyebrow">YOUR CHECKLIST</span><h2>Lesson progress</h2></div><span class="my-learning-progress-label">${progress.completed}/${progress.total} done</span></div><div class="my-learning-lesson-list">${lessons.map((lesson,index)=>{const done=state.courseProgress.includes(lesson.id);return `<button type="button" class="my-learning-lesson-row" data-open-lesson="${lesson.id}"><span class="my-learning-lesson-state ${done?"is-done":""}">${done?"✓":String(index+1).padStart(2,"0")}</span><span class="my-learning-lesson-copy"><strong>${escapeHtml(lesson.title)}</strong><small>${escapeHtml(lesson.moduleTitle)} · ${lesson.minutes} min</small></span><span class="my-learning-lesson-status">${done?"Review lesson":"Start lesson"} →</span></button>`;}).join("")}</div></section>
    ${classes.length?`<section class="my-learning-classes"><div class="my-learning-section-heading"><div><span class="eyebrow">EXISTING CLASS WORKSPACES</span><h2>Class learning</h2></div></div><div class="my-learning-list">${classes.map(c=>`<article class="my-learning-card"><span class="pathway-icon">${iconSvg("book",22)}</span><div><h3>${escapeHtml(c.name||c.title||"Healthcare class")}</h3><p>Existing MedPath class workspace</p></div><button type="button" class="pathway-action" data-page="chapter-tracker">Open chapter tracker →</button></article>`).join("")}</div></section>`:""}
    <div class="my-learning-footer"><span>${iconSvg("info",16)}</span><p>Course progress is currently saved in this browser on this device. Cloud synchronization will be added after the learning-progress database and security policies are verified.</p><button type="button" data-page="catalog">Explore more pathways →</button></div>
  </section>`;
}

const MEDPATH_FOUNDATIONS_ASSESSMENT = [
{question:"A resident refuses a bath right now. What should you do?",choices:["Force the bath because it is scheduled","Respect the refusal, ask about their concern, and report it according to policy","Ask another resident to persuade them","Document that the resident is difficult"],answer:1,explanation:"Residents may participate in decisions about their care and refuse care. Respond respectfully and notify the nurse according to facility policy."},
{question:"When should you perform hand hygiene?",choices:["Only at the beginning of your shift","Only when hands look dirty","At required moments, including before and after resident contact and after glove removal","Only after handling food"],answer:2,explanation:"Hand hygiene is required at multiple points during care. Gloves do not replace hand hygiene."},
{question:"You notice a resident is suddenly more confused than usual. What is the best action?",choices:["Assume it is normal aging","Wait until the next shift","Promptly report the change to the nurse using objective observations","Give the resident medication"],answer:2,explanation:"A sudden change from a person's usual condition should be reported promptly. Describe observations; do not diagnose or give medication outside your role."},
{question:"Before assisting a resident with a transfer, what should you do first?",choices:["Use the method you remember from another resident","Check the care plan and gather required help or equipment","Ask the resident to hold your neck","Move quickly"],answer:1,explanation:"Follow the care plan and your training. Get required assistance and equipment; never improvise an unsafe transfer."},
{question:"A resident call light is ringing while you finish another task. What is the best response?",choices:["Ignore it because another aide will answer","Respond promptly or arrange for someone to respond","Turn it off remotely","Tell the resident to wait until rounds"],answer:1,explanation:"Call lights are requests for assistance. Respond promptly within your role, or make sure another team member responds."},
{question:"Which statement is objective reporting?",choices:["The resident is acting crazy today","The resident is probably getting sick","The resident ate about one-quarter of lunch and declined fluids","The resident is being difficult"],answer:2,explanation:"Objective reporting describes observable facts without labels, assumptions, or diagnoses."},
{question:"You find a spill on the floor in a resident hallway. What should you do?",choices:["Walk around it and leave it","Warn others and follow facility procedure to secure and clean the area","Cover it with a towel and leave","Wait for housekeeping"],answer:1,explanation:"Address hazards promptly according to facility procedure. Keep people away from the hazard and get appropriate help."},
{question:"A resident asks you to explain a medication side effect. What should you do?",choices:["Give your best guess","Tell them to stop taking it","Refer the question to the nurse or appropriate licensed professional","Search online and give advice"],answer:2,explanation:"Medication teaching and clinical advice are outside the nursing assistant role. Refer questions to the nurse or appropriate licensed professional."},
{question:"How do you protect a resident's privacy during personal care?",choices:["Close the door or curtain and expose only the area being cared for","Leave the door open","Discuss care in the hallway","Ask visitors to help without permission"],answer:0,explanation:"Provide privacy, explain care, and keep the resident covered as much as possible throughout the task."},
{question:"You are asked to perform a task you have not been trained or authorized to do. What should you do?",choices:["Try it once","Ask another aide to show you quickly","Pause and ask the nurse or supervisor for direction","Do it if the resident agrees"],answer:2,explanation:"Do not perform tasks outside your training or authorized scope. Pause and ask the nurse or supervisor for direction."}
];
let medpathAssessmentSession = null;
function getMedPathAssessmentHistory(){const key="medpath-assessment-history:"+(state.user?.id||"guest");try{const value=JSON.parse(localStorage.getItem(key)||"[]");return Array.isArray(value)?value:[];}catch(_){return[];}}
function saveMedPathAssessmentAttempt(attempt){const key="medpath-assessment-history:"+(state.user?.id||"guest");try{const history=getMedPathAssessmentHistory();history.unshift(attempt);localStorage.setItem(key,JSON.stringify(history.slice(0,20)));return true;}catch(error){console.warn("Assessment history could not be saved on this device.",error);return false;}}
function renderAssessmentsHub(){const history=getMedPathAssessmentHistory();const best=history.length?Math.max(...history.map(item=>Number(item.score)||0)):null;const last=history[0];return '<section class="page learning-platform-page assessments-page"><div class="platform-page-intro"><div><span class="eyebrow">PRACTICE · PREPARE · GROW</span><h1>Assessments & Practice</h1><p>Check your understanding, learn from explanations, and build confidence one question at a time.</p></div><div class="catalog-intro-mark">'+iconSvg("assessments",30)+'</div></div><div class="assessment-overview-grid"><article class="assessment-overview-card"><span>Attempts completed</span><strong>'+history.length+'</strong><small>Saved on this device</small></article><article class="assessment-overview-card"><span>Personal best</span><strong>'+(best===null?"—":best+"%")+'</strong><small>Your highest practice score</small></article><article class="assessment-overview-card"><span>Latest result</span><strong>'+(last?Number(last.score)+"%":"—")+'</strong><small>'+(last?escapeHtml(new Date(last.completedAt).toLocaleDateString()):"No attempts yet")+'</small></article></div><section class="assessment-feature-card"><div class="assessment-feature-top"><span class="assessment-feature-icon">'+iconSvg("quiz-maker",26)+'</span><span class="assessment-level">FOUNDATIONAL · CNA</span></div><div><span class="eyebrow">MEDPATH PRACTICE CHECK</span><h2>CNA Foundations Checkpoint</h2><p>Review resident rights, infection prevention, safety, observation, communication, and professional boundaries.</p></div><div class="assessment-feature-meta"><span>10 questions</span><span>About 10 minutes</span><span>Explanations included</span></div><button type="button" class="primary-button assessment-start-button" data-assessment-start>'+(history.length?"Start another attempt":"Start practice assessment")+' →</button><p class="assessment-disclaimer">Practice and learning support only. This is not a state certification exam, official competency evaluation, or substitute for approved training materials.</p></section><div class="assessment-tool-heading"><div><span class="eyebrow">MORE WAYS TO STUDY</span><h2>Study tools</h2></div></div><div class="learning-tool-grid"><button class="learning-tool-card" type="button" data-page="quiz-maker"><span>'+iconSvg("quiz-maker",24)+'</span><strong>Quiz Maker</strong><small>Create and practice with question sets.</small><em>Open tool →</em></button><button class="learning-tool-card" type="button" data-page="flashcards"><span>'+iconSvg("flashcards",24)+'</span><strong>Flashcards</strong><small>Review concepts with study decks.</small><em>Open tool →</em></button><button class="learning-tool-card" type="button" data-page="chapter-tracker"><span>'+iconSvg("chapter-tracker",24)+'</span><strong>Chapter Tracker</strong><small>Track your current class material.</small><em>Open tool →</em></button><button class="learning-tool-card" type="button" data-page="gradebook"><span>'+iconSvg("gradebook",24)+'</span><strong>Gradebook</strong><small>Review scores recorded in your existing class.</small><em>Open tool →</em></button></div><p class="catalog-footnote">Practice history is saved in this browser on this device. It is separate from official class grades and is not synced to your account.</p></section>';}
function renderAssessmentQuestion(){const s=medpathAssessmentSession;if(!s)return renderAssessmentsHub();if(s.finished)return renderAssessmentResults();const q=MEDPATH_FOUNDATIONS_ASSESSMENT[s.index];const choices=q.choices.map((choice,i)=>'<button type="button" class="assessment-choice'+(s.selected===i?" is-selected":"")+(s.answered&&i===q.answer?" is-correct":"")+(s.answered&&s.selected===i&&s.selected!==q.answer?" is-incorrect":"")+'" data-assessment-choice="'+i+'" '+(s.answered?"disabled":"")+'><span class="assessment-choice-letter">'+String.fromCharCode(65+i)+'</span><span>'+escapeHtml(choice)+'</span>'+(s.answered&&i===q.answer?"<b>✓</b>":"")+'</button>').join("");return '<section class="page learning-platform-page assessment-run-page"><button type="button" class="assessment-back-link" data-assessment-exit>← Back to assessments</button><div class="assessment-run-heading"><div><span class="eyebrow">CNA FOUNDATIONS CHECKPOINT</span><h1>Practice assessment</h1><p>Choose the best answer. You will see an explanation after checking your response.</p></div><span class="assessment-question-count">'+(s.index+1)+' / '+MEDPATH_FOUNDATIONS_ASSESSMENT.length+'</span></div><div class="assessment-progress-track"><span style="width:'+((s.index+1)/MEDPATH_FOUNDATIONS_ASSESSMENT.length*100)+'%"></span></div><article class="assessment-question-card"><div class="assessment-question-top"><span>QUESTION '+(s.index+1)+'</span><span>'+s.answers.filter(v=>v!==null).length+' answered</span></div><h2>'+escapeHtml(q.question)+'</h2><div class="assessment-choice-list">'+choices+'</div>'+(s.answered?'<div class="assessment-feedback '+(s.selected===q.answer?"feedback-correct":"feedback-incorrect")+'"><strong>'+(s.selected===q.answer?"Correct!":"Not quite — review this concept.")+'</strong><p>'+escapeHtml(q.explanation)+'</p></div>':"")+'<div class="assessment-question-actions">'+(s.answered?'<button type="button" class="primary-button" data-assessment-next>'+(s.index===MEDPATH_FOUNDATIONS_ASSESSMENT.length-1?"See results":"Next question →")+'</button>':'<button type="button" class="primary-button" data-assessment-submit '+(s.selected===null?"disabled":"")+'>Check answer</button>')+'</div></article></section>';}
function renderAssessmentResults(){const s=medpathAssessmentSession;const total=MEDPATH_FOUNDATIONS_ASSESSMENT.length;const correct=s.answers.filter((a,i)=>a===MEDPATH_FOUNDATIONS_ASSESSMENT[i].answer).length;const score=Math.round(correct/total*100);const reviews=MEDPATH_FOUNDATIONS_ASSESSMENT.map((q,i)=>'<article class="assessment-review-item"><div><span class="assessment-review-number">'+(i+1)+'</span><strong>'+escapeHtml(q.question)+'</strong><span class="'+(s.answers[i]===q.answer?"review-correct":"review-incorrect")+'">'+(s.answers[i]===q.answer?"Correct":"Review this answer")+'</span></div><p><b>Correct answer:</b> '+escapeHtml(q.choices[q.answer])+'</p><small>'+escapeHtml(q.explanation)+'</small></article>').join("");return '<section class="page learning-platform-page assessment-results-page"><div class="assessment-result-hero"><span class="eyebrow">PRACTICE COMPLETE</span><div class="assessment-result-score">'+score+'%</div><h1>'+(score>=75?"Nice work — keep building on it!":"Good effort. Every attempt is progress.")+'</h1><p>You answered '+correct+' of '+total+' questions correctly.</p><span class="assessment-result-status">'+(score>=75?"Strong practice result":"Review the explanations and try again")+'</span></div><div class="assessment-review-card"><div class="assessment-tool-heading"><div><span class="eyebrow">LEARN FROM YOUR ANSWERS</span><h2>Answer review</h2></div></div>'+reviews+'</div><div class="assessment-results-actions"><button type="button" class="primary-button" data-assessment-retry>Try again</button><button type="button" class="secondary-button" data-assessment-exit>Back to assessments</button></div><p class="assessment-disclaimer">This practice score is for learning feedback only. It is not an official grade, certification result, or state exam score.</p></section>';}
function attachAssessmentEvents(){document.querySelector("[data-assessment-start]")?.addEventListener("click",()=>{medpathAssessmentSession={index:0,selected:null,answered:false,answers:Array(MEDPATH_FOUNDATIONS_ASSESSMENT.length).fill(null),finished:false};renderAppShell();attachAssessmentEvents();});document.querySelectorAll("[data-assessment-choice]").forEach(button=>button.addEventListener("click",()=>{if(!medpathAssessmentSession||medpathAssessmentSession.answered)return;medpathAssessmentSession.selected=Number(button.dataset.assessmentChoice);renderAppShell();attachAssessmentEvents();}));document.querySelector("[data-assessment-submit]")?.addEventListener("click",()=>{if(!medpathAssessmentSession||medpathAssessmentSession.selected===null)return;medpathAssessmentSession.answers[medpathAssessmentSession.index]=medpathAssessmentSession.selected;medpathAssessmentSession.answered=true;renderAppShell();attachAssessmentEvents();});document.querySelector("[data-assessment-next]")?.addEventListener("click",()=>{const s=medpathAssessmentSession;if(!s)return;if(s.index<MEDPATH_FOUNDATIONS_ASSESSMENT.length-1){s.index++;s.selected=null;s.answered=false;}else{s.finished=true;const correct=s.answers.filter((a,i)=>a===MEDPATH_FOUNDATIONS_ASSESSMENT[i].answer).length;saveMedPathAssessmentAttempt({score:Math.round(correct/MEDPATH_FOUNDATIONS_ASSESSMENT.length*100),correct,total:MEDPATH_FOUNDATIONS_ASSESSMENT.length,completedAt:new Date().toISOString()});}renderAppShell();attachAssessmentEvents();});document.querySelector("[data-assessment-retry]")?.addEventListener("click",()=>{medpathAssessmentSession={index:0,selected:null,answered:false,answers:Array(MEDPATH_FOUNDATIONS_ASSESSMENT.length).fill(null),finished:false};renderAppShell();attachAssessmentEvents();});document.querySelectorAll("[data-assessment-exit]").forEach(button=>button.addEventListener("click",()=>{medpathAssessmentSession=null;navigate("assessments");}));}

function renderCredentialsHub(){return `<section class="page learning-platform-page"><div class="platform-page-intro"><div><span class="eyebrow">PROFESSIONAL GROWTH</span><h1>Credentials & Continuing Education</h1><p>A home for learning completions, professional development, and future renewal support.</p></div><div class="catalog-intro-mark">${iconSvg("credentials",30)}</div></div><div class="credentials-info-panel"><span>${iconSvg("credentials",30)}</span><div><h2>Build your professional learning record</h2><p>MedPath is being expanded to support course completion records and continuing education workflows across healthcare professions.</p><p>Accreditation, CE approval, and credential issuance will only be displayed when formally verified and supported.</p></div></div><div class="learning-tool-grid"><button class="learning-tool-card" type="button" data-page="my-learning"><span>${iconSvg("book",24)}</span><strong>Course completions</strong><small>Find your available learning in My Learning.</small><em>View My Learning →</em></button><button class="learning-tool-card" type="button" data-page="profile"><span>${iconSvg("profile",24)}</span><strong>Professional profile</strong><small>Review your profile and learning identity.</small><em>View profile →</em></button></div></section>`;}
/* =========================================================
   HOME
   ========================================================= */

function renderHome() {
  const summary = getComputedAcademicSummary();
  const average = summary.overall_average == null ? "—" : Number(summary.overall_average).toFixed(1) + "%";
  const gpa = summary.GPA == null ? "—" : Number(summary.GPA).toFixed(2);
  const tests = Number(summary.total_tests || 0);
  const classes = Number(state.classes?.length || 0);
  return `
    <section class="page home-dashboard">
      <section class="home-hero">
        <div class="home-hero-content">
          <span class="eyebrow">YOUR HEALTHCARE LEARNING SPACE</span>
          <h1>${escapeHtml(getGreeting())}, <span>${escapeHtml(getDisplayName())}</span></h1>
          <p>Every step forward builds confidence. Keep learning, keep growing, and keep moving toward your goals.</p>
          <div class="home-hero-meta"><span class="home-role-pill">${iconSvg("profile",15)} ${escapeHtml(getUserRole())}</span><span class="home-hero-note">Your learning journey starts here</span></div>
          <button type="button" class="home-hero-cta" data-page="catalog">Explore courses <span aria-hidden="true">→</span></button>
        </div>
        <div class="home-hero-art" aria-hidden="true"><div class="home-orbit home-orbit-one"></div><div class="home-orbit home-orbit-two"></div><img src="assets/studenthub-mark.svg" alt=""><span class="home-art-plus">+</span></div>
        <div class="home-hero-glow" aria-hidden="true"></div>
      </section>
      <div class="home-section-heading"><div><span class="eyebrow">A QUICK LOOK</span><h2>Your overview</h2></div><span class="home-section-caption">A snapshot of your MedPath activity</span></div>
      <section class="home-metric-grid" aria-label="Academic overview">
        <article class="home-metric-card metric-teal"><span class="home-metric-icon">${iconSvg("progress",22)}</span><div><span>Overall average</span><strong>${average}</strong><small>${tests ? "Based on recorded scores" : "Your scores will appear here"}</small></div></article>
        <article class="home-metric-card metric-blue"><span class="home-metric-icon">${iconSvg("gradebook",22)}</span><div><span>Grade point average</span><strong>${gpa}</strong><small>${tests ? "Calculated from recorded scores" : "Ready when you are"}</small></div></article>
        <article class="home-metric-card metric-gold"><span class="home-metric-icon">${iconSvg("assessments",22)}</span><div><span>Recorded assessments</span><strong>${tests}</strong><small>Scores in your academic tracker</small></div></article>
        <article class="home-metric-card metric-violet"><span class="home-metric-icon">${iconSvg("catalog",22)}</span><div><span>My classes</span><strong>${classes}</strong><small>${classes === 1 ? "Class connected to your account" : "Classes connected to your account"}</small></div></article>
      </section>
      <div class="home-section-heading home-actions-heading"><div><span class="eyebrow">JUMP RIGHT IN</span><h2>Quick actions</h2></div></div>
      <section class="home-action-grid" aria-label="Quick actions">
        <button type="button" class="home-action-card" data-page="catalog"><span>${iconSvg("catalog",22)}</span><strong>Browse courses</strong><small>Explore healthcare pathways</small><b aria-hidden="true">↗</b></button>
        <button type="button" class="home-action-card" data-page="assessments"><span>${iconSvg("assessments",22)}</span><strong>Assessments</strong><small>Practice what you know</small><b aria-hidden="true">↗</b></button>
        <button type="button" class="home-action-card" data-page="flashcards"><span>${iconSvg("flashcards",22)}</span><strong>Flashcards</strong><small>Review key concepts</small><b aria-hidden="true">↗</b></button>
        <button type="button" class="home-action-card" data-page="progress"><span>${iconSvg("analytics",22)}</span><strong>Academic overview</strong><small>Track your performance</small><b aria-hidden="true">↗</b></button>
      </section>
      <div class="home-content-grid">
        <section class="panel home-content-panel status-panel"><div class="panel-header"><div><span class="home-panel-icon">${iconSvg("progress",18)}</span><h2>Academic status</h2></div><button type="button" class="home-text-link" data-page="progress">View details <span>→</span></button></div><div id="status-report-content">${renderAcademicStatus()}</div></section>
        <section class="panel home-content-panel feed-panel"><div class="panel-header"><div><span class="home-panel-icon">${iconSvg("messages",18)}</span><h2>Community feed</h2></div><button class="small-button" id="create-post-button">+ Create post</button></div><div id="feed-content">${renderFeed()}</div></section>
        <section class="panel home-content-panel active-panel"><div class="panel-header"><div><span class="home-panel-icon">${iconSvg("profile",18)}</span><h2>Community online</h2></div><span class="home-live-label"><i></i> Live activity</span></div><div id="active-users-content">${renderActiveUsers()}</div></section>
      </div>
    </section>
  `;
}

async function hydrateHome() {
  await Promise.all([
    loadAcademicSummary(),
    loadScoreDetails(),
    loadFeed(),
    loadActiveUsers(),
    loadNotifications()
  ]);

  const status =
    $("#status-report-content");

  const feed =
    $("#feed-content");

  const active =
    $("#active-users-content");

  if (status) {
    status.innerHTML =
      renderAcademicStatus();
  }

  if (feed) {
    feed.innerHTML =
      renderFeed();

    attachFeedEvents();
  }

  if (active) {
    active.innerHTML =
      renderActiveUsers();
  }

  $("#create-post-button")
    ?.addEventListener(
      "click",
      openCreatePostDialog
    );
}

function getComputedAcademicSummary() {
  const scores = (state.scoreDetails || []).filter((item) => Number.isFinite(Number(item.score)));
  const values = scores.map((item) => Number(item.score));
  const total_tests = scores.length;
  if (!total_tests) {
    return { total_tests: 0, overall_average: null, GPA: null, gpa: null, overall_letter_grade: null, score_consistency: null, total_classes: state.classes?.length || 0 };
  }
  const overall_average = values.reduce((sum, value) => sum + value, 0) / values.length;
  const gradePoints = scores.map((item) => item.grade_points != null && Number.isFinite(Number(item.grade_points)) ? Number(item.grade_points) : calculateGPA(item.score));
  const GPA = gradePoints.reduce((sum, value) => sum + value, 0) / gradePoints.length;
  const variance = values.reduce((sum, value) => sum + Math.pow(value - overall_average, 2), 0) / values.length;
  const standardDeviation = Math.sqrt(variance);
  const score_consistency = values.length > 1 ? Math.max(0, Math.min(100, 100 - standardDeviation)) : null;
  return { total_tests, overall_average, GPA, gpa: GPA, overall_letter_grade: calculateLetterGrade(overall_average), score_consistency, total_classes: state.classes?.length || 0 };
}

function renderAcademicStatus() {
  const computedSummary = getComputedAcademicSummary();
  const rawSummary = state.academicSummary || {};
  const summary = {
    ...computedSummary,
    ...rawSummary,
    total_tests: rawSummary.total_tests ?? computedSummary.total_tests,
    overall_average: rawSummary.overall_average ?? computedSummary.overall_average,
    GPA: rawSummary.GPA ?? rawSummary.gpa ?? computedSummary.GPA,
    gpa: rawSummary.gpa ?? rawSummary.GPA ?? computedSummary.gpa,
    score_consistency: rawSummary.score_consistency ?? computedSummary.score_consistency,
    total_classes: rawSummary.total_classes ?? state.classes?.length ?? 0
  };

  const tests =
    Number(
      summary?.total_tests || 0
    );

  const chaptersCompleted =
    new Set(
      state.scoreDetails
        .map(
          (item) =>
            item.chapter_id
        )
        .filter(Boolean)
    ).size;

  const latest =
    state.scoreDetails[0];

  if (!tests && !state.scoreDetails.length) {
    return `
      <div class="empty-state">

        <div class="empty-icon">
          📊
        </div>

        <h3>
          No academic data yet
        </h3>

        <p>
          Add your first score in Chapter Tracker.
        </p>

      </div>
    `;
  }

  const average =
    summary?.overall_average !==
      null &&
    summary?.overall_average !==
      undefined
      ? `${Number(
          summary.overall_average
        ).toFixed(2)}%`
      : "—";

  const gpa =
    summary?.GPA !== undefined &&
    summary?.GPA !== null
      ? Number(
          summary.GPA
        ).toFixed(2)
      : summary?.gpa !== undefined &&
        summary?.gpa !== null
      ? Number(
          summary.gpa
        ).toFixed(2)
      : "—";

  const letter =
    summary?.overall_letter_grade ||
    calculateLetterGrade(
      summary?.overall_average
    );

  const consistency =
    summary?.score_consistency !==
      null &&
    summary?.score_consistency !==
      undefined
      ? Number(
          summary.score_consistency
        ).toFixed(2)
      : "—";

  return `
    <div class="status-main">

      <div class="status-average">

        <span>
          Overall Average
        </span>

        <strong>
          ${average}
        </strong>

        <small
          class="${getLetterClass(
            letter
          )}"
        >
          ${escapeHtml(letter)}
        </small>

      </div>

      <div class="status-stats">

        <div class="status-stat">
          <span>GPA</span>
          <strong>${gpa}</strong>
        </div>

        <div class="status-stat">
          <span>Tests</span>
          <strong>${tests}</strong>
        </div>

        <div class="status-stat">
          <span>Consistency</span>
          <strong>
            ${consistency}
          </strong>
        </div>

        <div class="status-stat">
          <span>Chapters</span>
          <strong>
            ${chaptersCompleted}
          </strong>
        </div>

        <div class="status-stat">
          <span>Latest Score</span>
          <strong>
            ${
              latest?.score !==
              undefined
                ? `${Number(
                    latest.score
                  ).toFixed(2)}%`
                : "—"
            }
          </strong>
        </div>

        <div class="status-stat">
          <span>Classes</span>
          <strong>
            ${summary?.total_classes ?? 0}
          </strong>
        </div>

      </div>

    </div>
  `;
}

/* =========================================================
   CALENDAR
   ========================================================= */

async function loadCalendarEvents() {
  if (!supabaseClient || !state.user) return [];

  const { data, error } = await supabaseClient
    .from("calendar_events")
    .select("*")
    .order("start_time", { ascending: true });

  if (error) {
    console.error("Calendar load error:", error);
    state.calendarEvents = [];
    return [];
  }

  state.calendarEvents = data || [];
  return state.calendarEvents;
}

function getCalendarMonthDays(date) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const first = new Date(year, month, 1);
  const startDay = first.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const days = [];

  for (let i = 0; i < startDay; i++) days.push(null);
  for (let day = 1; day <= daysInMonth; day++) {
    days.push(new Date(year, month, day));
  }

  while (days.length % 7 !== 0) days.push(null);
  return days;
}

function renderCalendar() {
  const date = state.calendarDate;

  return `
    <section class="page">
      <div class="page-header">
        <div>
          <p class="eyebrow">STUDENTHUB</p>
          <h1>Calendar</h1>
          <p>Keep track of tests, class events, assignments, and important dates.</p>
        </div>
        <button class="primary-button" id="add-calendar-event">+ Add Event</button>
      </div>

      <div class="panel calendar-panel">
        <div class="calendar-toolbar">
          <button class="secondary-button" id="calendar-prev">←</button>
          <h2>${date.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</h2>
          <button class="secondary-button" id="calendar-next">→</button>
        </div>

        <div class="calendar-weekdays">
          ${["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(day => `<span>${day}</span>`).join("")}
        </div>

        <div class="calendar-grid">
          ${renderCalendarDays()}
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <div><span class="panel-icon">📅</span><h2>This Month</h2></div>
        </div>
        <div id="calendar-events">
          ${renderCalendarEvents()}
        </div>
      </div>
    </section>
  `;
}

function renderCalendarDays() {
  const today = new Date();
  const month = state.calendarDate.getMonth();
  const year = state.calendarDate.getFullYear();
  const days = getCalendarMonthDays(state.calendarDate);

  return days.map(day => {
    if (!day) return '<div class="calendar-day calendar-day-empty"></div>';

    const dayEvents = state.calendarEvents.filter(event => {
      const value = new Date(event.start_time || event.event_date || event.created_at);
      return value.getFullYear() === year &&
        value.getMonth() === month &&
        value.getDate() === day.getDate();
    });

    const isToday =
      day.getFullYear() === today.getFullYear() &&
      day.getMonth() === today.getMonth() &&
      day.getDate() === today.getDate();

    return `
      <div class="calendar-day ${isToday ? "calendar-day-today" : ""}">
        <div class="calendar-day-number">${day.getDate()}</div>
        <div class="calendar-day-events">
          ${dayEvents.slice(0, 3).map(event => `
            <div class="calendar-day-event" title="${escapeHtml(event.title || "Event")}">
              ${escapeHtml(event.title || "Event")}
            </div>
          `).join("")}
          ${dayEvents.length > 3 ? `<div class="calendar-more">+${dayEvents.length - 3} more</div>` : ""}
        </div>
      </div>
    `;
  }).join("");
}

function renderCalendarEvents() {
  const month = state.calendarDate.getMonth();
  const year = state.calendarDate.getFullYear();

  const events = state.calendarEvents.filter(event => {
    const value = new Date(event.start_time || event.event_date || event.created_at);
    return value.getMonth() === month && value.getFullYear() === year;
  });

  if (!events.length) {
    return `
      <div class="empty-state">
        <div class="empty-icon">📅</div>
        <h3>No events this month</h3>
        <p>Add an event to get started.</p>
      </div>
    `;
  }

  return `
    <div class="calendar-event-list">
      ${events.map(event => `
        <article class="calendar-event-card">
          <div class="calendar-event-date">
            ${formatDate(event.start_time || event.event_date)}
          </div>
          <div class="calendar-event-content">
            <strong>${escapeHtml(event.title || event.name || "Calendar Event")}</strong>
            <p>${escapeHtml(event.description || "")}</p>
            ${event.start_time ? `<small>🕐 ${formatTime(event.start_time)}</small>` : ""}
            ${event.location ? `<small>📍 ${escapeHtml(event.location)}</small>` : ""}
          </div>
        </article>
      `).join("")}
    </div>
  `;
}

async function hydrateCalendar() {
  await loadCalendarEvents();

  const container = $("#page-container");
  if (!container) return;

  container.innerHTML = renderCalendar();

  $("#calendar-prev")?.addEventListener("click", async () => {
    state.calendarDate = new Date(
      state.calendarDate.getFullYear(),
      state.calendarDate.getMonth() - 1,
      1
    );
    await navigate("calendar");
  });

  $("#calendar-next")?.addEventListener("click", async () => {
    state.calendarDate = new Date(
      state.calendarDate.getFullYear(),
      state.calendarDate.getMonth() + 1,
      1
    );
    await navigate("calendar");
  });

  $("#add-calendar-event")?.addEventListener("click", addCalendarEvent);
}

async function addCalendarEvent() {
  if (!supabaseClient || !state.user) return;

  const title = prompt("Event title:");
  if (!title?.trim()) return;

  const date = prompt(
    "Event date (YYYY-MM-DD):",
    new Date().toISOString().split("T")[0]
  );
  if (!date) return;

  const description = prompt("Description (optional):");
  const location = prompt("Location (optional):");

  const payload = {
    user_id: state.user.id,
    title: title.trim(),
    description: description?.trim() || null,
    start_time: `${date}T12:00:00`,
    location: location?.trim() || null,
    created_by: state.user.id
  };

  let result = await supabaseClient.from("calendar_events").insert(payload);

  if (result.error) {
    const fallback = { ...payload };
    delete fallback.user_id;
    delete fallback.location;
    result = await supabaseClient.from("calendar_events").insert(fallback);
  }

  if (result.error) {
    showMessage(result.error.message || "Unable to create event.", "error");
    return;
  }

  showMessage("Calendar event added.");
  await navigate("calendar");
}

/* =========================================================
   ASSIGNMENTS
   ========================================================= */

async function loadAssignments() {
  if (!supabaseClient || !state.user) return [];
  const { data, error } = await supabaseClient
    .from("assignments")
    .select("*")
    .eq("user_id", state.user.id)
    .order("due_date", { ascending: true, nullsFirst: false });

  if (error) {
    console.error("Assignments load error:", error);
    state.assignments = [];
    return [];
  }

  state.assignments = data || [];
  return state.assignments;
}

function assignmentStatusLabel(status) {
  return ({
    not_started: "Not Started",
    in_progress: "In Progress",
    completed: "Completed"
  })[status] || "Not Started";
}

function assignmentStatusIcon(status) {
  return ({
    not_started: "○",
    in_progress: "◐",
    completed: "✓"
  })[status] || "○";
}

function assignmentPriorityLabel(priority) {
  return ({
    low: "Low",
    normal: "Normal",
    high: "High"
  })[priority] || "Normal";
}

function assignmentIsOverdue(item) {
  if (!item?.due_date || item.status === "completed") return false;
  const due = new Date(`${item.due_date}T23:59:59`);
  return due.getTime() < Date.now();
}

function renderAssignments() {
  const active = state.assignments.filter(a => a.status !== "completed");
  const completed = state.assignments.filter(a => a.status === "completed");
  const overdue = active.filter(assignmentIsOverdue);

  return `
    <section class="page">
      <div class="page-header">
        <div>
          <p class="eyebrow">STUDENTHUB</p>
          <h1>Assignments</h1>
          <p>Keep track of classwork, due dates, and what still needs to be finished.</p>
        </div>
        <button class="primary-button" id="add-assignment-button" type="button">+ Add Assignment</button>
      </div>

      <div class="assignment-summary-grid">
        <div class="panel assignment-stat">
          <strong>${active.length}</strong>
          <span>Active</span>
        </div>
        <div class="panel assignment-stat">
          <strong>${completed.length}</strong>
          <span>Completed</span>
        </div>
        <div class="panel assignment-stat">
          <strong>${overdue.length}</strong>
          <span>Overdue</span>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <div>
            <span class="panel-icon">📝</span>
            <h2>My Assignments</h2>
          </div>
          <span class="assignment-count">${state.assignments.length} total</span>
        </div>
        ${renderAssignmentList()}
      </div>

      <div class="assignment-modal-backdrop" id="assignment-modal" hidden>
        <div class="assignment-modal" role="dialog" aria-modal="true" aria-labelledby="assignment-modal-title">
          <div class="assignment-modal-header">
            <div>
              <p class="eyebrow" id="assignment-modal-eyebrow">NEW ASSIGNMENT</p>
              <h2 id="assignment-modal-title">Add Assignment</h2>
            </div>
            <button class="icon-button" id="close-assignment-modal" type="button" aria-label="Close">×</button>
          </div>

          <form id="assignment-form" class="assignment-form">
            <input id="assignment-edit-id" type="hidden" />

            <label class="field-label" for="assignment-title">Assignment name</label>
            <input id="assignment-title" class="text-input" type="text" maxlength="200" placeholder="e.g. Chapter 6 worksheet" required />

            <label class="field-label" for="assignment-description">Description</label>
            <textarea id="assignment-description" class="text-input" rows="3" maxlength="2000" placeholder="Optional details"></textarea>

            <div class="assignment-form-grid">
              <div>
                <label class="field-label" for="assignment-due-date">Due date</label>
                <input id="assignment-due-date" class="text-input" type="date" />
              </div>
              <div>
                <label class="field-label" for="assignment-priority">Priority</label>
                <select id="assignment-priority" class="text-input">
                  <option value="low">Low</option>
                  <option value="normal" selected>Normal</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>

            <div id="assignment-status-field" hidden>
              <label class="field-label" for="assignment-status">Status</label>
              <select id="assignment-status" class="text-input">
                <option value="not_started">Not Started</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            <div id="assignment-form-message" class="form-error"></div>

            <div class="assignment-modal-actions">
              <button class="secondary-button" id="cancel-assignment-modal" type="button">Cancel</button>
              <button class="primary-button" id="save-assignment-button" type="submit">Save Assignment</button>
            </div>
          </form>
        </div>
      </div>
    </section>
  `;
}

function renderAssignmentList() {
  if (!state.assignments.length) {
    return `
      <div class="empty-state">
        <div class="empty-icon">📝</div>
        <h3>No assignments yet</h3>
        <p>Add your first class assignment to start tracking your work.</p>
        <button class="secondary-button" type="button" id="empty-add-assignment">+ Add Assignment</button>
      </div>
    `;
  }

  return `
    <div class="assignment-list">
      ${state.assignments.map(item => {
        const overdue = assignmentIsOverdue(item);
        const status = item.status || "not_started";

        return `
          <article class="assignment-item ${overdue ? "assignment-overdue" : ""} ${status === "completed" ? "assignment-completed" : ""}">
            <div class="assignment-main">
              <div class="assignment-title-row">
                <h3>${escapeHtml(item.title || "Assignment")}</h3>
                <span class="assignment-status status-${escapeHtml(status)}">
                  ${assignmentStatusIcon(status)} ${escapeHtml(assignmentStatusLabel(status))}
                </span>
              </div>

              <p>${escapeHtml(item.description || "No description")}</p>

              <div class="assignment-meta">
                <span class="${overdue ? "assignment-meta-overdue" : ""}">
                  📅 ${item.due_date ? escapeHtml(formatDate(item.due_date)) : "No due date"}
                  ${overdue ? " • Overdue" : ""}
                </span>
                <span>⚑ ${escapeHtml(assignmentPriorityLabel(item.priority))}</span>
              </div>
            </div>

            <div class="assignment-actions">
              <button class="secondary-button" data-assignment-status="${escapeHtml(item.id)}" type="button">Change Status</button>
              <button class="secondary-button" data-assignment-edit="${escapeHtml(item.id)}" type="button">Edit</button>
              <button class="danger-action" data-assignment-delete="${escapeHtml(item.id)}" type="button">Delete</button>
            </div>
          </article>
        `;
      }).join("")}
    </div>
  `;
}

function openAssignmentModal(id = null) {
  const modal = $("#assignment-modal");
  if (!modal) return;

  const item = id
    ? state.assignments.find(a => String(a.id) === String(id))
    : null;

  $("#assignment-edit-id").value = item?.id || "";
  $("#assignment-title").value = item?.title || "";
  $("#assignment-description").value = item?.description || "";
  $("#assignment-due-date").value = item?.due_date || "";
  $("#assignment-priority").value = item?.priority || "normal";
  $("#assignment-status").value = item?.status || "not_started";

  const editing = Boolean(item);
  $("#assignment-modal-eyebrow").textContent = editing ? "EDIT ASSIGNMENT" : "NEW ASSIGNMENT";
  $("#assignment-modal-title").textContent = editing ? "Edit Assignment" : "Add Assignment";
  $("#save-assignment-button").textContent = editing ? "Save Changes" : "Save Assignment";
  $("#assignment-status-field").hidden = !editing;

  const message = $("#assignment-form-message");
  if (message) {
    message.className = "form-error";
    message.textContent = "";
  }

  modal.hidden = false;
  document.body.classList.add("modal-open");
  setTimeout(() => $("#assignment-title")?.focus(), 0);
}

function closeAssignmentModal() {
  const modal = $("#assignment-modal");
  if (!modal) return;
  modal.hidden = true;
  document.body.classList.remove("modal-open");
}

async function saveAssignment(event) {
  event.preventDefault();
  if (!supabaseClient || !state.user) return;

  const id = $("#assignment-edit-id")?.value || null;
  const title = $("#assignment-title")?.value.trim();
  const description = $("#assignment-description")?.value.trim() || null;
  const dueDate = $("#assignment-due-date")?.value || null;
  const priority = $("#assignment-priority")?.value || "normal";
  const status = $("#assignment-status")?.value || "not_started";
  const message = $("#assignment-form-message");
  const button = $("#save-assignment-button");

  if (message) {
    message.className = "form-error";
    message.textContent = "";
  }

  if (!title) {
    if (message) message.textContent = "Enter an assignment name.";
    return;
  }

  if (!["low", "normal", "high"].includes(priority)) {
    if (message) message.textContent = "Choose a valid priority.";
    return;
  }

  if (!["not_started", "in_progress", "completed"].includes(status)) {
    if (message) message.textContent = "Choose a valid status.";
    return;
  }

  if (button) {
    button.disabled = true;
    button.textContent = id ? "Saving..." : "Adding...";
  }

  try {
    const currentClass = getCurrentClass();

    if (!currentClass?.id) {
      throw new Error("No class is selected for this assignment. Open Class and select your class, then try again.");
    }

    const values = {
      class_id: currentClass.id,
      title,
      description,
      due_date: dueDate,
      priority,
      status
    };

    let data;

    if (id) {
      const result = await supabaseClient
        .from("assignments")
        .update(values)
        .eq("id", id)
        .eq("user_id", state.user.id)
        .select("*")
        .single();

      if (result.error) throw result.error;
      data = result.data;
    } else {
      const result = await supabaseClient
        .from("assignments")
        .insert({
          user_id: state.user.id,
          ...values
        })
        .select("*")
        .single();

      if (result.error) throw result.error;
      data = result.data;
    }

    if (!data?.id) {
      throw new Error("Assignment was not returned after saving.");
    }

    const existingIndex = state.assignments.findIndex(
      item => String(item.id) === String(data.id)
    );

    if (existingIndex >= 0) {
      state.assignments = state.assignments.map(item =>
        String(item.id) === String(data.id) ? data : item
      );
    } else {
      state.assignments = [...state.assignments, data];
    }

    closeAssignmentModal();
    showMessage(id ? "Assignment updated." : "Assignment saved.");
    await navigate("assignments");
  } catch (error) {
    console.error("Assignment save error:", error);
    if (message) {
      message.className = "form-error";
      message.textContent = error?.message || "Unable to save assignment. Check Supabase permissions.";
    }
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = id ? "Save Changes" : "Save Assignment";
    }
  }
}

async function changeAssignmentStatus(id) {
  const item = state.assignments.find(a => String(a.id) === String(id));
  if (!item) return;

  openAssignmentModal(id);
}

async function deleteAssignment(id) {
  const item = state.assignments.find(a => String(a.id) === String(id));
  if (!item) return;

  if (!confirm(`Delete "${item.title || "this assignment"}"? This cannot be undone.`)) {
    return;
  }

  const { error } = await supabaseClient
    .from("assignments")
    .delete()
    .eq("id", id)
    .eq("user_id", state.user.id);

  if (error) {
    showMessage(error.message || "Unable to delete assignment.", "error");
    return;
  }

  state.assignments = state.assignments.filter(
    assignment => String(assignment.id) !== String(id)
  );

  showMessage("Assignment deleted.");
  await navigate("assignments");
}

async function hydrateAssignments() {
  await loadAssignments();

  const container = $("#page-container");
  if (!container) return;

  container.innerHTML = renderAssignments();

  $("#add-assignment-button")?.addEventListener("click", () => openAssignmentModal());
  $("#empty-add-assignment")?.addEventListener("click", () => openAssignmentModal());
  $("#close-assignment-modal")?.addEventListener("click", closeAssignmentModal);
  $("#cancel-assignment-modal")?.addEventListener("click", closeAssignmentModal);
  $("#assignment-form")?.addEventListener("submit", saveAssignment);

  $("#assignment-modal")?.addEventListener("click", event => {
    if (event.target.id === "assignment-modal") {
      closeAssignmentModal();
    }
  });

  document.querySelectorAll("[data-assignment-status]").forEach(button => {
    button.addEventListener("click", () => changeAssignmentStatus(button.dataset.assignmentStatus));
  });

  document.querySelectorAll("[data-assignment-edit]").forEach(button => {
    button.addEventListener("click", () => openAssignmentModal(button.dataset.assignmentEdit));
  });

  document.querySelectorAll("[data-assignment-delete]").forEach(button => {
    button.addEventListener("click", () => deleteAssignment(button.dataset.assignmentDelete));
  });
}

/* =========================================================
   CARE TEAM
   ========================================================= */

async function loadCareConversations() {
  if (!supabaseClient || !state.user) return [];

  await loadActiveUsers();

  // Load the conversations the signed-in user is actually a member of.
  // This makes private conversations persist in the Messages list even
  // when conversation-level RLS or ordering changes.
  const { data: myMemberships, error: membershipError } = await supabaseClient
    .from("conversation_members")
    .select("conversation_id")
    .eq("user_id", state.user.id);

  if (membershipError) {
    console.error("Conversation membership load error:", membershipError);
    state.conversations = [];
    return [];
  }

  const myConversationIds = [
    ...new Set((myMemberships || []).map((row) => row.conversation_id).filter(Boolean))
  ];

  let conversations = [];

  if (myConversationIds.length) {
    const { data, error } = await supabaseClient
      .from("conversations")
      .select("*")
      .in("id", myConversationIds)
      .order("updated_at", { ascending: false });

    if (error) {
      console.error("Conversation load error:", error);
      state.conversations = [];
      return [];
    }

    conversations = data || [];
  }

  // Direct conversations are also loaded by creator. This is an important
  // fallback for the sender: the creator is always allowed to see the
  // conversation even if membership visibility has not refreshed yet.
  const { data: createdDirects, error: createdDirectError } = await supabaseClient
    .from("conversations")
    .select("*")
    .eq("type", "direct")
    .eq("created_by", state.user.id)
    .order("updated_at", { ascending: false });

  if (!createdDirectError && createdDirects?.length) {
    const existingIds = new Set(conversations.map((conversation) => conversation.id));
    for (const conversation of createdDirects) {
      if (!existingIds.has(conversation.id)) {
        conversations.push(conversation);
      }
    }
  }

  // Last-resort persistence fallback: if a private message was sent,
  // the message row itself gives us the conversation ID. This makes the
  // Messages list resilient even if membership rows are temporarily omitted
  // from a query or cached auth/RLS state.
  const { data: sentMessages, error: sentMessagesError } = await supabaseClient
    .from("messages")
    .select("conversation_id, created_at")
    .eq("sender_id", state.user.id)
    .not("conversation_id", "is", null)
    .order("created_at", { ascending: false })
    .limit(100);

  if (!sentMessagesError && sentMessages?.length) {
    const sentDirectIds = [
      ...new Set(sentMessages.map((row) => row.conversation_id).filter(Boolean))
    ];

    const missingIds = sentDirectIds.filter(
      (id) =>
        !conversations.some(
          (conversation) => conversation.id === id
        )
    );

    if (missingIds.length) {
      const { data: sentDirectConversations, error: sentDirectError } =
        await supabaseClient
          .from("conversations")
          .select("*")
          .eq("type", "direct")
          .in("id", missingIds);

      if (!sentDirectError && sentDirectConversations?.length) {
        conversations.push(...sentDirectConversations);
      }
    }
  }

  // The Care Team is always discoverable, even before a newly registered
  // student has opened it for the first time.
  const { data: groupConversation, error: groupError } = await supabaseClient
    .from("conversations")
    .select("*")
    .eq("type", "group")
    .eq("name", "The Care Team")
    // Pick the oldest matching group consistently if legacy duplicate rows exist.
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!groupError && groupConversation && !conversations.some((item) => item.id === groupConversation.id)) {
    conversations.push(groupConversation);
  }

  let members = [];

  if (conversations.length) {
    const conversationIds = conversations.map((conversation) => conversation.id);

    const { data, error: memberError } = await supabaseClient
      .from("conversation_members")
      .select(`
        conversation_id,
        user_id,
        profiles (
          id,
          display_name,
          full_name,
          avatar_url
        )
      `)
      .in("conversation_id", conversationIds);

    if (memberError) {
      console.error("Conversation member load error:", memberError);
      state.conversations = [];
      return [];
    }

    members = data || [];
  }

  state.conversations = conversations.map((conversation) => {
    const conversationMembers = members.filter(
      (member) => member.conversation_id === conversation.id
    );

    const otherMember = conversationMembers.find(
      (member) => member.user_id !== state.user?.id
    );

    return {
      ...conversation,
      members: conversationMembers,
      otherMember: otherMember?.profiles || null
    };
  });

  const group = state.conversations.find(
    (conversation) =>
      conversation.type === "group" &&
      conversation.name === "The Care Team"
  );

  if (group) {
    const isMember = group.members.some(
      (member) => member.user_id === state.user?.id
    );

    if (!isMember) {
      const { error: joinError } = await supabaseClient
        .from("conversation_members")
        .insert({
          conversation_id: group.id,
          user_id: state.user.id
        });

      if (!joinError) {
        group.members.push({
          user_id: state.user.id,
          profiles: state.profile
        });
      }
    }

    if (!state.currentConversationId && state.currentConversationType !== "direct") {
      state.currentConversationId = group.id;
    }
  }

  return state.conversations;
}
async function loadClassmates() {
  if (!supabaseClient || !state.user) return [];

  const { data, error } = await supabaseClient
    .from("profiles")
    .select("id, display_name, full_name, avatar_url")
    .neq("id", state.user.id)
    .order("display_name", { ascending: true });

  if (error) {
    console.error("Classmate load error:", error);
    state.classmates = [];
    return [];
  }

  state.classmates = data || [];
  return state.classmates;
}

async function markConversationRead() {
  if (!supabaseClient || !state.user || !state.currentConversationId) return;
  const now = new Date().toISOString();
  state.careReadAt = now;
  state.careUnreadCount = 0;
  await supabaseClient.from("message_reads").upsert({
    conversation_id: state.currentConversationId,
    user_id: state.user.id,
    last_read_at: now
  }, { onConflict: "conversation_id,user_id" });
}

function calculateCareUnread() {
  const readAt = state.careReadAt ? new Date(state.careReadAt).getTime() : 0;
  state.careUnreadCount = state.careMessages.filter((message) => {
    const sender = message.sender_id || message.user_id;
    return sender !== state.user?.id && new Date(message.created_at).getTime() > readAt;
  }).length;
  return state.careUnreadCount;
}

async function loadCareReadState() {
  if (!supabaseClient || !state.user || !state.currentConversationId) return null;
  const { data } = await supabaseClient.from("message_reads").select("last_read_at")
    .eq("conversation_id", state.currentConversationId).eq("user_id", state.user.id).maybeSingle();
  state.careReadAt = data?.last_read_at || null;
  return state.careReadAt;
}

async function loadCareMessages() {
  if (!supabaseClient || !state.currentConversationId) {
    state.careMessages = [];
    return [];
  }

  // Load messages without relying on a specific foreign-key relationship
  // between messages and profiles. The current messages table uses
  // sender_id as its required sender field.
  const { data, error } = await supabaseClient
    .from("messages")
    .select("*")
    .eq("conversation_id", state.currentConversationId)
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Conversation message load error:", error);
    // Do not silently erase the visible conversation when a read fails.
    // Keep only this conversation's last-known messages as a temporary fallback.
    state.careMessages = state.careMessagesByConversation[state.currentConversationId] || [];
    showMessage("Messages could not be refreshed. Check your connection and try again.", "error");
    return state.careMessages;
  }

  const messages = data || [];
  const senderIds = [
    ...new Set(
      messages
        .map((message) => message.sender_id || message.user_id)
        .filter(Boolean)
    )
  ];

  let profilesById = {};

  if (senderIds.length) {
    const { data: profiles, error: profileError } = await supabaseClient
      .from("profiles")
      .select("id, display_name, full_name, avatar_url")
      .in("id", senderIds);

    if (profileError) {
      console.warn("Care Team profile load warning:", profileError);
    } else {
      profilesById = Object.fromEntries(
        (profiles || []).map((profile) => [profile.id, profile])
      );
    }
  }

  state.careMessages = messages.map((message) => {
    const senderId = message.sender_id || message.user_id;

    return {
      ...message,
      profiles: profilesById[senderId] || null
    };
  });
  state.careMessagesByConversation[state.currentConversationId] = state.careMessages;

  return state.careMessages;
}

async function loadPinnedMessages() {
  if (!supabaseClient) return [];

  const {
    data,
    error
  } = await supabaseClient
    .from("pinned_messages")
    .select("*");

  if (error) {
    state.pinnedMessages = [];
    return [];
  }

  state.pinnedMessages =
    data || [];

  return state.pinnedMessages;
}

async function loadMessageReactions() {
  if (!supabaseClient) return [];

  const { data, error } = await supabaseClient
    .from("message_reactions")
    .select("*");

  if (error) {
    state.messageReactions = [];
    return [];
  }

  state.messageReactions = data || [];
  return state.messageReactions;
}

const CARE_REACTIONS = ["❤️", "👍", "😂", "😮", "😢", "👏"];

function getMessageReactionCount(messageId, reaction = "❤️") {
  return state.messageReactions.filter(item => item.message_id === messageId && item.reaction === reaction).length;
}

function hasMyMessageReaction(messageId, reaction = "❤️") {
  return state.messageReactions.some(item => item.message_id === messageId && item.user_id === state.user?.id && item.reaction === reaction);
}

function renderMessageReactions(messageId) {
  return CARE_REACTIONS.map((reaction) => {
    const count = getMessageReactionCount(messageId, reaction);
    const active = hasMyMessageReaction(messageId, reaction);
    return "<button type=\"button\" data-react-message=\"" + escapeHtml(messageId) + "\" data-reaction=\"" + reaction + "\" class=\"" + (active ? "active" : "") + "\">" + reaction + (count ? " <span>" + count + "</span>" : "") + "</button>";
  }).join("");
}

function getPresenceStatus(userId) {
  const active = (state.activeUsers || []).find(item => String(item.id || item.user_id) === String(userId));
  if (!active?.last_seen_at) return "Offline";
  const age = Date.now() - new Date(active.last_seen_at).getTime();
  if (!Number.isFinite(age) || age > 2 * 60 * 1000) return "Offline";
  if (String(active.status || "").toLowerCase() === "idle") return "Idle";
  return "Online";
}

function renderPresenceBadge(userId) {
  const status = getPresenceStatus(userId);
  return `<span class="presence-badge ${status.toLowerCase()}"><span class="presence-dot ${status.toLowerCase()}"></span>${status}</span>`;
}

function isMessagePinned(messageId) {
  return state.pinnedMessages.some(
    item => item.message_id === messageId
  );
}

function renderCareTeam() {
  const group = state.conversations.find(
    (conversation) =>
      conversation.type === "group" &&
      conversation.name === "The Care Team"
  );

  return `
    <section class="page">
      <div class="page-header">
        <div>
          <p class="eyebrow">GROUP CHAT</p>
          <h1>The Care Team</h1>
          <p>Your CNA class group chat.</p>
        </div>
      </div>

      <div class="panel care-team-panel">
        <div class="conversation-header">
          <div class="conversation-header-avatar">💬</div>
          <div>
            <strong>The Care Team</strong>
            <span>${group ? "Class group chat" : "Group chat"}</span>
          </div>
        </div>

        <div class="care-team-toolbar care-team-toolbar-expanded">
          <div>
            <strong>Class Chat</strong>
            <span>React, reply, pin, edit, and message your classmates.</span>
          </div>
          <div class="care-team-toolbar-actions">
            <button type="button" class="secondary-button small-button" id="care-members-button">👥 Members</button>
            <button type="button" class="secondary-button small-button" id="new-message-button">+ New Message</button>
          </div>
        </div>
        <div class="care-team-tools">
          <div class="care-search-box">
            <span>🔎</span>
            <input id="care-message-search" class="text-input" type="search" value="${escapeHtml(state.careSearchQuery)}" placeholder="Search messages..." autocomplete="off" />
            ${state.careSearchQuery ? '<button type="button" id="care-search-clear" class="secondary-button small-button">Clear</button>' : ""}
          </div>
          <span class="care-message-count">${state.careMessages.length} message${state.careMessages.length === 1 ? "" : "s"}${state.careUnreadCount ? " · " + state.careUnreadCount + " unread" : ""}</span>
        </div>
        ${state.showNewMessage ? renderNewMessageList() : ""}
        ${renderPinnedMessageStrip()}
        <div class="care-team-messages" id="care-team-messages">
          ${renderCareMessages()}
        </div>

        <form id="care-message-form" class="care-message-form">
          <input
            id="care-message-input"
            class="text-input"
            type="text"
            maxlength="2000"
            placeholder="Message The Care Team..."
            autocomplete="off"
            required
          />
          <button class="primary-button" type="submit">Send</button>
        </form>
      </div>
    </section>
  `;
}

function renderMessagesPage() {
  return `
    <section class="page">
      <div class="page-header">
        <div>
          <p class="eyebrow">MESSAGES</p>
          <h1>Messages</h1>
          <p>Message your CNA classmates one-on-one.</p>
        </div>
      </div>

      <div class="panel messages-page-panel">
        <div class="messages-page-header">
          <div>
            <strong>Your conversations</strong>
            <span>Private messages with classmates</span>
          </div>
          <button class="secondary-button small-button" id="messages-new-button" type="button">
            + New Message
          </button>
        </div>

        <div id="messages-conversation-list">
          ${renderDirectConversationList()}
        </div>

        ${state.showNewMessage ? renderNewMessageList() : ""}
      </div>
    </section>
  `;
}

function renderDirectConversationList() {
  const direct = state.conversations
    .filter((conversation) => conversation.type === "direct")
    .sort((a, b) => {
      const aTime = new Date(a.updated_at || a.created_at).getTime();
      const bTime = new Date(b.updated_at || b.created_at).getTime();
      return bTime - aTime;
    });

  if (!direct.length) {
    return `
      <div class="conversation-empty">
        <div class="empty-icon">💬</div>
        <h3>No direct messages yet</h3>
        <p>Start a private conversation with a classmate.</p>
      </div>
    `;
  }

  return `
    <div class="conversation-list messages-page-list">
      ${direct.map((conversation) => {
        const name =
          conversation.otherMember?.display_name ||
          conversation.otherMember?.full_name ||
          "Classmate";

        return `
          <button
            class="conversation-item"
            data-conversation-id="${escapeHtml(conversation.id)}"
            type="button"
          >
            <span class="conversation-avatar">
              ${getProfileAvatarUrl(conversation.otherMember)
                ? `<img src="${escapeHtml(getProfileAvatarUrl(conversation.otherMember))}" alt="" />`
                : escapeHtml(getInitials(name))}
            </span>
            <span class="conversation-item-text">
              <strong>${escapeHtml(name)}</strong>
              <small>${renderPresenceBadge(conversation.otherMember?.id)}</small>
            </span>
          </button>
        `;
      }).join("")}
    </div>
  `;
}

async function hydrateMessages() {
  state.currentConversationType = null;
  state.currentConversationId = null;

  await loadCareConversations();
  await loadClassmates();

  const container = $("#page-container");
  if (!container) return;

  container.innerHTML = renderMessagesPage();

  $("#messages-new-button")?.addEventListener("click", async () => {
    state.showNewMessage = true;
    await hydrateMessages();
  });

  $("#close-new-message")?.addEventListener("click", async () => {
    state.showNewMessage = false;
    await hydrateMessages();
  });

  document.querySelectorAll("[data-start-dm]").forEach((button) => {
    button.addEventListener("click", () =>
      startDirectMessage(button.dataset.startDm)
    );
  });

  document.querySelectorAll("[data-conversation-id]").forEach((button) => {
    button.addEventListener("click", () =>
      openConversation(button.dataset.conversationId)
    );
  });

  $("#classmate-search")?.addEventListener("input", (event) => {
    const query = event.target.value.trim().toLowerCase();
    const list = $("#classmate-list");
    const filtered = state.classmates.filter((classmate) => {
      const name =
        classmate.display_name ||
        classmate.full_name ||
        "";
      return name.toLowerCase().includes(query);
    });
    if (list) list.innerHTML = renderClassmateList(filtered);
    document.querySelectorAll("[data-start-dm]").forEach((button) => {
      button.addEventListener("click", () =>
        startDirectMessage(button.dataset.startDm)
      );
    });
  });
}

function getDirectMessageDisplayName(conversation) {
  const otherMember = conversation?.otherMember;
  return (
    otherMember?.display_name ||
    otherMember?.full_name ||
    conversation?.name ||
    "Classmate"
  );
}

function renderConversationList() {
  const group = state.conversations.find(
    (conversation) =>
      conversation.type === "group" &&
      conversation.name === "The Care Team"
  );

  const direct = state.conversations
    .filter((conversation) => conversation.type === "direct")
    .sort((a, b) => {
      const aTime = new Date(a.updated_at || a.created_at).getTime();
      const bTime = new Date(b.updated_at || b.created_at).getTime();
      return bTime - aTime;
    });

  return `
    ${group ? `
      <button
        class="conversation-item pinned-conversation ${group.id === state.currentConversationId ? "active" : ""}"
        data-conversation-id="${escapeHtml(group.id)}"
        type="button"
      >
        <span class="conversation-avatar">💬</span>
        <span class="conversation-item-text">
          <strong>The Care Team</strong>
          <small>📌 Pinned group chat · ${group.members?.length || 0} members</small>
        </span>
      </button>
    ` : ""}

    ${direct.map((conversation) => {
      const name = getDirectMessageDisplayName(conversation);

      return `
        <button
          class="conversation-item ${conversation.id === state.currentConversationId ? "active" : ""}"
          data-conversation-id="${escapeHtml(conversation.id)}"
          type="button"
        >
          <span class="conversation-avatar">
            ${getProfileAvatarUrl(conversation.otherMember)
              ? `<img src="${escapeHtml(getProfileAvatarUrl(conversation.otherMember))}" alt="" />`
              : escapeHtml(getInitials(name))}
          </span>
          <span class="conversation-item-text">
            <strong>${escapeHtml(name)}</strong>
            <small>${renderPresenceBadge(conversation.otherMember?.id)}</small>
          </span>
        </button>
      `;
    }).join("")}

    ${!group && !direct.length ? `
      <div class="conversation-empty">No conversations yet.</div>
    ` : ""}
  `;
}

function renderNewMessageList() {
  return `
    <div class="new-message-panel">
      <div class="new-message-header">
        <strong>Start a message</strong>
        <button id="close-new-message" type="button">×</button>
      </div>
      <input
        id="classmate-search"
        class="text-input"
        type="search"
        placeholder="Search classmates..."
      />
      <div id="classmate-list">
        ${renderClassmateList(state.classmates)}
      </div>
    </div>
  `;
}

function renderCareMembers() {
  const members = state.classmates.slice();
  const me = state.profile || { id: state.user?.id, display_name: getDisplayName(), full_name: getDisplayName() };
  if (state.user && !members.some((m) => m.id === state.user.id)) members.unshift(me);
  return members.map((member) => {
    const name = member.display_name || member.full_name || "Student";
    return `
      <div class="care-member-row">
        <div class="avatar small">${getProfileAvatarUrl(member) ? `<img src="${escapeHtml(getProfileAvatarUrl(member))}" alt="" />` : escapeHtml(getInitials(name))}</div>
        <div class="care-member-info"><strong>${escapeHtml(name)}${member.id === state.user?.id ? " (You)" : ""}</strong><span>${member.id === state.user?.id ? "You" : renderPresenceBadge(member.id)}</span></div>
      </div>
    `;
  }).join("");
}

function renderClassmateList(classmates) {
  if (!classmates.length) {
    return '<div class="conversation-empty">No classmates found.</div>';
  }

  return classmates.map((classmate) => {
    const name =
      classmate.display_name ||
      classmate.full_name ||
      "Classmate";

    return `
      <button
        class="classmate-item"
        data-start-dm="${escapeHtml(classmate.id)}"
        type="button"
      >
        <span class="conversation-avatar">
          ${getProfileAvatarUrl(classmate)
            ? `<img src="${escapeHtml(getProfileAvatarUrl(classmate))}" alt="" />`
            : escapeHtml(getInitials(name))}
        </span>
        <span>
          <strong>${escapeHtml(name)}</strong>
          <small>${renderPresenceBadge(classmate.id)} · Send a private message</small>
        </span>
      </button>
    `;
  }).join("");
}

function getFilteredCareMessages() {
  const query = String(state.careSearchQuery || "").trim().toLowerCase();
  if (!query) return state.careMessages;
  return state.careMessages.filter((message) => {
    const profile = message.profiles || {};
    const name = profile.display_name || profile.full_name || "";
    return [message.content, message.message, name].filter(Boolean).join(" ").toLowerCase().includes(query);
  });
}

function renderPinnedMessageStrip() {
  const pinned = state.pinnedMessages.filter((item) => state.careMessages.some((message) => message.id === item.message_id)).slice(0, 5);
  if (!pinned.length) return "";
  return `
    <div class="care-pinned-strip">
      <div class="care-pinned-heading">📌 <strong>Pinned</strong></div>
      <div class="care-pinned-items">
        ${pinned.map((item) => {
          const message = state.careMessages.find((m) => m.id === item.message_id);
          const value = message?.content || message?.message || "Pinned message";
          return `<button type="button" class="care-pinned-item" data-jump-message="${escapeHtml(item.message_id)}">${escapeHtml(value.slice(0, 100))}${value.length > 100 ? "…" : ""}</button>`;
        }).join("")}
      </div>
    </div>
  `;
}

function renderCareMessages() {
  const filteredMessages = getFilteredCareMessages();

  if (!state.careMessages.length) {
    return `
      <div class="empty-state">
        <div class="empty-icon">💬</div>
        <h3>No messages yet</h3>
        <p>Start the conversation.</p>
      </div>
    `;
  }

  if (!filteredMessages.length) {
    return `
      <div class="empty-state">
        <div class="empty-icon">🔎</div>
        <h3>No matching messages</h3>
        <p>Try another search.</p>
      </div>
    `;
  }

  return `
    <div class="care-message-list">
      ${filteredMessages.map((message) => renderCareMessage(message)).join("")}
    </div>
  `;
}
function renderCareMessage(message) {
  const profile =
    message.profiles || {};

  const name =
    profile.display_name ||
    profile.full_name ||
    "Student";

  const mine =
    (message.sender_id || message.user_id) ===
    state.user?.id;
  const avatarUrl = getProfileAvatarUrl(profile);

  const created =
    new Date(
      message.created_at
    );

  const editable =
    mine &&
    !Number.isNaN(
      created.getTime()
    ) &&
    Date.now() -
      created.getTime() <=
      5 * 60 * 1000;

  return `
    <div
      class="care-message ${
        mine ? "mine" : ""
      }"
      data-message-id="${escapeHtml(message.id)}"
    >

      <div class="avatar">
        ${
          avatarUrl
            ? `<img
                src="${escapeHtml(
                  avatarUrl
                )}"
                alt=""
              />`
            : escapeHtml(
                getInitials(name)
              )
        }
      </div>

      <div class="care-message-body">

        <div class="care-message-meta">

          <strong>
            ${escapeHtml(name)}
          </strong>

          <span>
            ${formatDateTime(
              message.created_at
            )}
          </span>

        </div>

        ${message.reply_to_message_id ? (() => {
          const original = state.careMessages.find(item => item.id === message.reply_to_message_id);
          if (!original) return "";
          const originalProfile = original.profiles || {};
          const originalName = originalProfile.display_name || originalProfile.full_name || "Student";
          const originalText = original.content || original.message || "";
          return `
            <button type="button" class="message-reply-preview" data-jump-message="${escapeHtml(original.id)}">
              <strong>↩ Replying to ${escapeHtml(originalName)}</strong>
              <span>${escapeHtml(originalText.slice(0, 140))}${originalText.length > 140 ? "…" : ""}</span>
            </button>
          `;
        })() : ""}

        <div class="care-message-content">
          ${escapeHtml(
            message.content ||
            message.message ||
            ""
          )}
          ${message.edited_at ? '<span class="message-edited">(edited)</span>' : ""}
        </div>

        <div class="care-message-actions">
          <div class="reaction-picker">${renderMessageReactions(message.id)}</div>
          <button type="button" data-reply-message="${escapeHtml(message.id)}">↩ Reply</button>
          <button type="button" data-report-message="${escapeHtml(message.id)}">⚑ Report</button>

          <button
            data-pin-message="${escapeHtml(message.id)}"
            class="${isMessagePinned(message.id) ? "active" : ""}"
          >
            ${isMessagePinned(message.id) ? "📌 Pinned" : "📌 Pin"}
          </button>

          ${
            mine
              ? `
                ${
                  editable
                    ? `
                      <button data-edit-message="${escapeHtml(message.id)}">Edit</button>
                    `
                    : ""
                }
                <button data-delete-message="${escapeHtml(message.id)}">Delete</button>
              `
              : ""
          }
        </div>

      </div>

    </div>
  `;
}

async function refreshCurrentConversation() {
  const conversation = state.conversations.find(
    (item) => String(item.id) === String(state.currentConversationId)
  );

  if (
    state.currentConversationType === "direct" ||
    conversation?.type === "direct"
  ) {
    state.currentConversationType = "direct";
    await hydrateDirectMessage();
  } else {
    state.currentConversationType = "group";
    await hydrateCareTeam();
  }
}

async function openConversation(conversationId) {
  const conversation = state.conversations.find(
    (item) => String(item.id) === String(conversationId)
  );

  if (!conversation) {
    console.warn("Conversation could not be opened:", conversationId);
    showMessage("That conversation could not be found. Refresh Messages and try again.", "error");
    return;
  }

  state.currentConversationId = conversation.id;
  state.currentConversationType = conversation.type === "direct" ? "direct" : "group";
  state.showNewMessage = false;

  if (state.currentConversationType === "direct") {
    // A direct conversation must live on the Messages page. If it was
    // opened from the Care Team sidebar, update the page state as well so
    // realtime refreshes do not mistake the private thread for group chat.
    const pageChanged = state.currentPage !== "messages";
    state.currentPage = "messages";
    if (pageChanged) renderAppShell();
    await hydrateDirectMessage();
  } else {
    state.currentPage = "care-team";
    await hydrateCareTeam();
  }
}

function renderDirectMessageConversation() {
  const conversation = state.conversations.find(
    (item) => item.id === state.currentConversationId
  );

  const name =
    conversation?.otherMember?.display_name ||
    conversation?.otherMember?.full_name ||
    "Classmate";

  return `
    <section class="page">
      <div class="page-header">
        <div>
          <p class="eyebrow">MESSAGES</p>
          <h1>${escapeHtml(name)}</h1>
          <p>Private conversation.</p>
        </div>
        <button class="secondary-button small-button" id="back-to-messages" type="button">← Messages</button>
      </div>

      <div class="panel care-team-panel">
        <div class="conversation-header">
          <div class="conversation-header-avatar">
            ${conversation?.otherMember?.avatar_url
              ? `<img src="${escapeHtml(getProfileAvatarUrl(conversation.otherMember))}" alt="" />`
              : escapeHtml(getInitials(name))}
          </div>
          <div>
            <strong>${escapeHtml(name)}</strong>
            <span>Private message</span>
          </div>
        </div>

        <div class="care-team-messages" id="care-team-messages">
          ${renderCareMessages()}
        </div>

        <form id="care-message-form" class="care-message-form">
          <input
            id="care-message-input"
            class="text-input"
            type="text"
            maxlength="2000"
            placeholder="Write a private message..."
            autocomplete="off"
            required
          />
          <button class="primary-button" type="submit">Send</button>
        </form>
      </div>
    </section>
  `;
}

async function hydrateDirectMessage() {
  await loadCareMessages();
  await loadPinnedMessages();
  await loadMessageReactions();

  const container = $("#page-container");
  if (!container) return;

  state.careSearchQuery = "";
  container.innerHTML = renderDirectMessageConversation();

  $("#back-to-messages")?.addEventListener("click", () => navigate("messages"));
  $("#care-message-form")?.addEventListener("submit", handleCareMessageSubmit);
  renderReplyComposer();

  document.querySelectorAll("[data-edit-message]").forEach((button) => {
    button.addEventListener("click", () => editCareMessage(button.dataset.editMessage));
  });
  document.querySelectorAll("[data-delete-message]").forEach((button) => {
    button.addEventListener("click", () => deleteCareMessage(button.dataset.deleteMessage));
  });
  document.querySelectorAll("[data-react-message]").forEach((button) => {
    button.addEventListener("click", () => toggleMessageReaction(button.dataset.reactMessage, button.dataset.reaction || "❤️"));
  });
  document.querySelectorAll("[data-pin-message]").forEach((button) => {
    button.addEventListener("click", () => togglePinnedMessage(button.dataset.pinMessage));
  });
  document.querySelectorAll("[data-reply-message]").forEach((button) => {
    button.addEventListener("click", () => startReply(button.dataset.replyMessage));
  });
  document.querySelectorAll("[data-jump-message]").forEach((button) => {
    button.addEventListener("click", () => jumpToMessage(button.dataset.jumpMessage));
  });
}

async function startDirectMessage(targetUserId) {
  if (!supabaseClient || !state.user || !targetUserId) return;
  if (String(targetUserId) === String(state.user.id)) return;

  state.currentConversationType = "direct";

  const existing = state.conversations.find((conversation) =>
    conversation.type === "direct" &&
    conversation.members?.some((member) => member.user_id === state.user.id) &&
    conversation.members?.some((member) => member.user_id === targetUserId)
  );

  if (existing) {
    state.currentConversationId = existing.id;
    state.currentConversationType = "direct";
    state.showNewMessage = false;
    state.currentPage = "messages";
    renderAppShell();
    await hydrateDirectMessage();
    return;
  }

  const targetPrivacy = getPublicPrivacySettings(targetUserId);
  if (targetPrivacy?.allow_messages === false) {
    showMessage("This classmate is not accepting new private messages.", "error");
    return;
  }

  const { data: conversation, error } = await supabaseClient
    .from("conversations")
    .insert({
      type: "direct",
      created_by: state.user.id
    })
    .select("*")
    .single();

  if (error) {
    showMessage(error.message || "Unable to start a conversation.", "error");
    return;
  }

  const { error: memberError } = await supabaseClient
    .from("conversation_members")
    .insert([
      { conversation_id: conversation.id, user_id: state.user.id },
      { conversation_id: conversation.id, user_id: targetUserId }
    ]);

  if (memberError) {
    await supabaseClient
      .from("conversations")
      .delete()
      .eq("id", conversation.id);

    showMessage(memberError.message || "Unable to add the classmate.", "error");
    return;
  }

  state.currentConversationId = conversation.id;
  state.currentConversationType = "direct";
  state.showNewMessage = false;
  state.currentPage = "messages";

  renderAppShell();
  await loadCareConversations();
  await hydrateDirectMessage();
}

async function hydrateCareTeam() {
  state.currentConversationType = "group";
  await loadCareConversations();
  await loadClassmates();

  // The Care Team page must always point at the class-wide group,
  // even if the user was previously inside a one-on-one conversation.
  const group = state.conversations.find(
    (conversation) =>
      conversation.type === "group" &&
      conversation.name === "The Care Team"
  );

  state.currentConversationId = group?.id || null;

  await Promise.all([
    loadCareMessages(),
    loadPinnedMessages(),
    loadMessageReactions(),
    loadCareReadState()
  ]);
  calculateCareUnread();
  await markConversationRead();

  const container = $("#page-container");
  if (!container) return;

  container.innerHTML = renderCareTeam();

  $("#care-message-form")?.addEventListener(
    "submit",
    handleCareMessageSubmit
  );
  renderReplyComposer();

  $("#new-message-button")?.addEventListener("click", async () => {
    state.showNewMessage = true;
    const current = state.conversations.find(
      (conversation) => conversation.id === state.currentConversationId
    );
    await hydrateCareTeam();
    if (current) state.currentConversationId = current.id;
  });

  $("#close-new-message")?.addEventListener("click", async () => {
    state.showNewMessage = false;
    await hydrateCareTeam();
  });

  document.querySelectorAll("[data-conversation-id]").forEach((button) => {
    button.addEventListener("click", () =>
      openConversation(button.dataset.conversationId)
    );
  });

  document.querySelectorAll("[data-start-dm]").forEach((button) => {
    button.addEventListener("click", () =>
      startDirectMessage(button.dataset.startDm)
    );
  });

  $("#classmate-search")?.addEventListener("input", (event) => {
    const query = event.target.value.trim().toLowerCase();
    const filtered = state.classmates.filter((classmate) => {
      const name =
        classmate.display_name ||
        classmate.full_name ||
        "";
      return name.toLowerCase().includes(query);
    });
    const list = $("#classmate-list");
    if (list) list.innerHTML = renderClassmateList(filtered);
    document.querySelectorAll("[data-start-dm]").forEach((button) => {
      button.addEventListener("click", () =>
        startDirectMessage(button.dataset.startDm)
      );
    });
  });

  document.querySelectorAll("[data-edit-message]").forEach((button) => {
    button.addEventListener("click", () =>
      editCareMessage(button.dataset.editMessage)
    );
  });

  document.querySelectorAll("[data-delete-message]").forEach((button) => {
    button.addEventListener("click", () =>
      deleteCareMessage(button.dataset.deleteMessage)
    );
  });

  document.querySelectorAll("[data-react-message]").forEach((button) => {
    button.addEventListener("click", () =>
      toggleMessageReaction(button.dataset.reactMessage, button.dataset.reaction || "❤️")
    );
  });

  document.querySelectorAll("[data-pin-message]").forEach((button) => {
    button.addEventListener("click", () =>
      togglePinnedMessage(button.dataset.pinMessage)
    );
  });

  document.querySelectorAll("[data-report-message]").forEach((button) => {
    button.addEventListener("click", () => reportCareMessage(button.dataset.reportMessage));
  });

  document.querySelectorAll("[data-reply-message]").forEach((button) => {
    button.addEventListener("click", () => startReply(button.dataset.replyMessage));
  });

  document.querySelectorAll("[data-jump-message]").forEach((button) => {
    button.addEventListener("click", () => jumpToMessage(button.dataset.jumpMessage));
  });

  $("#care-message-search")?.addEventListener("input", (event) => {
    state.careSearchQuery = event.target.value;
    const list = $("#care-team-messages");
    if (list) list.innerHTML = renderCareMessages();
    document.querySelectorAll("[data-jump-message]").forEach((button) => {
      button.addEventListener("click", () => jumpToMessage(button.dataset.jumpMessage));
    });
  });

  $("#care-search-clear")?.addEventListener("click", () => {
    state.careSearchQuery = "";
    hydrateCareTeam();
  });

  $("#care-members-button")?.addEventListener("click", () => {
    const drawer = document.createElement("div");
    drawer.className = "care-members-drawer";
    drawer.innerHTML = `
      <div class="care-members-card">
        <div class="care-members-header"><strong>Care Team Members</strong><button type="button" id="close-care-members">×</button></div>
        <div class="care-members-list">${renderCareMembers()}</div>
      </div>`;
    document.body.appendChild(drawer);
    $("#close-care-members")?.addEventListener("click", () => drawer.remove());
  });
}

async function handleCareMessageSubmit(
  event
) {
  event.preventDefault();

  const input =
    $("#care-message-input");

  const content =
    input?.value.trim();

  if (!content) return;

  const sent = await sendCareMessage(content);

  if (sent && input) {
    input.value = "";
  }
}

async function sendCareMessage(content) {
  if (!supabaseClient || !state.user) {
    showMessage("Please sign in again before sending a message.", "error");
    return false;
  }

  if (!state.currentConversationId) {
    showMessage(
      "The Care Team conversation did not load. Refresh the page and try again.",
      "error"
    );
    return false;
  }

  const conversation = state.conversations.find(
    (item) => String(item.id) === String(state.currentConversationId)
  );
  const isDirect =
    state.currentConversationType === "direct" ||
    conversation?.type === "direct";

  // A user must be a conversation member for message RLS to allow sending.
  // Re-join the class group if the membership row is missing or was not visible
  // when the chat first loaded.
  if (!isDirect) {
    const { data: membership, error: membershipReadError } = await supabaseClient
      .from("conversation_members")
      .select("user_id")
      .eq("conversation_id", state.currentConversationId)
      .eq("user_id", state.user.id)
      .maybeSingle();

    if (membershipReadError) {
      console.error("Conversation membership check failed:", membershipReadError);
      showMessage("MedPath couldn't verify your Care Team membership. Refresh and try again.", "error");
      return false;
    }

    if (!membership) {
      const { error: joinError } = await supabaseClient
        .from("conversation_members")
        .insert({
          conversation_id: state.currentConversationId,
          user_id: state.user.id
        });

      if (joinError && joinError.code !== "23505") {
        console.error("Care Team membership join failed:", joinError);
        showMessage(joinError.message || "You couldn't be added to The Care Team. Please contact the class admin.", "error");
        return false;
      }
    }
  }

  const payload = {
    user_id: state.user.id,
    sender_id: state.user.id,
    conversation_id: state.currentConversationId,
    content,
    reply_to_message_id: state.replyToMessage?.id || null
  };

  let result = await supabaseClient
    .from("messages")
    .insert(payload)
    .select("*")
    .single();

  if (
    result.error &&
    result.error.message
      ?.toLowerCase()
      .includes("content")
  ) {
    result = await supabaseClient
      .from("messages")
      .insert({
        user_id: state.user.id,
        conversation_id: state.currentConversationId,
        message: content,
        sender_id: state.user.id,
        reply_to_message_id: state.replyToMessage?.id || null
      })
      .select("*")
      .single();
  }

  if (result.error) {
    console.error("Message send error:", result.error);
    showMessage(
      result.error.message || "Unable to send message.",
      "error"
    );
    return false;
  }

  // Preserve the saved row in this thread while the refreshed history loads.
  if (result.data) {
    const conversationId = state.currentConversationId;
    const existing = state.careMessagesByConversation[conversationId] || [];
    state.careMessagesByConversation[conversationId] = [
      ...existing.filter((message) => message.id !== result.data.id),
      result.data
    ].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  }

  state.replyToMessage = null;

  // Keep group chat and one-on-one messages in their own conversation.
  if (isDirect) {
    await hydrateDirectMessage();
  } else {
    await hydrateCareTeam();
  }

  requestAnimationFrame(() => {
    const chat = $("#care-team-messages");
    if (chat) {
      chat.scrollTop = chat.scrollHeight;
    }
  });

  return true;
}

async function editCareMessage(
  messageId
) {
  const message =
    state.careMessages.find(
      (item) =>
        item.id === messageId
    );

  if (!message) return;

  const created =
    new Date(
      message.created_at
    );

  if (
    Date.now() -
      created.getTime() >
    5 * 60 * 1000
  ) {
    showMessage(
      "Messages can only be edited within 5 minutes.",
      "error"
    );

    return;
  }

  const current =
    message.content ||
    message.message ||
    "";

  const updated =
    prompt(
      "Edit your message:",
      current
    );

  if (
    updated === null ||
    !updated.trim()
  ) {
    return;
  }

  const {
    error
  } = await supabaseClient
    .from("messages")
    .update({
      content: updated.trim(),
      edited_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
    .eq("id", messageId)
    .eq(
      "user_id",
      state.user.id
    );

  if (error) {
    showMessage(
      error.message ||
      "Unable to edit message.",
      "error"
    );

    return;
  }

  await refreshCurrentConversation();
}

async function toggleMessageReaction(messageId, reaction = "❤️") {
  if (!supabaseClient || !state.user) return;

  const existing = state.messageReactions.find(
    item =>
      item.message_id === messageId &&
      item.user_id === state.user.id &&
      item.reaction === reaction
  );

  if (existing) {
    const { error } = await supabaseClient
      .from("message_reactions")
      .delete()
      .eq("id", existing.id)
      .eq("user_id", state.user.id);

    if (error) {
      showMessage(error.message || "Unable to remove reaction.", "error");
      return;
    }
  } else {
    const { error } = await supabaseClient
      .from("message_reactions")
      .insert({
        message_id: messageId,
        user_id: state.user.id,
        reaction
      });

    if (error) {
      showMessage(error.message || "Unable to add reaction.", "error");
      return;
    }
  }

  await refreshCurrentConversation();
}

async function togglePinnedMessage(messageId) {
  if (!supabaseClient || !state.user) return;

  const existing = state.pinnedMessages.find(
    item => item.message_id === messageId
  );

  if (existing) {
    const { error } = await supabaseClient
      .from("pinned_messages")
      .delete()
      .eq("id", existing.id);

    if (error) {
      showMessage(error.message || "Unable to unpin message.", "error");
      return;
    }

    showMessage("Message unpinned.");
  } else {
    const { error } = await supabaseClient
      .from("pinned_messages")
      .insert({
        message_id: messageId,
        pinned_by: state.user.id
      });

    if (error) {
      showMessage(error.message || "Unable to pin message.", "error");
      return;
    }

    showMessage("Message pinned.");
  }

  await refreshCurrentConversation();
}

function startReply(messageId) {
  const message = state.careMessages.find(item => item.id === messageId);
  if (!message) return;
  state.replyToMessage = message;
  renderReplyComposer();
  const input = $("#care-message-input");
  if (input) input.focus();
}

function cancelReply() {
  state.replyToMessage = null;
  renderReplyComposer();
}

function renderReplyComposer() {
  document.querySelector(".care-reply-composer")?.remove();
  if (!state.replyToMessage) return;
  const message = state.replyToMessage;
  const profile = message.profiles || {};
  const name = profile.display_name || profile.full_name || "Student";
  const textValue = message.content || message.message || "";
  const form = $("#care-message-form");
  if (!form) return;
  const banner = document.createElement("div");
  banner.className = "care-reply-composer";
  banner.innerHTML = `<div><strong>↩ Replying to ${escapeHtml(name)}</strong><span>${escapeHtml(textValue.slice(0, 160))}${textValue.length > 160 ? "…" : ""}</span></div><button type="button" id="cancel-care-reply">×</button>`;
  form.prepend(banner);
  $("#cancel-care-reply")?.addEventListener("click", cancelReply);
}

function jumpToMessage(messageId) {
  const target = document.querySelector(`[data-message-id="${CSS.escape(String(messageId))}"]`);
  if (!target) return;
  target.scrollIntoView({ behavior: "smooth", block: "center" });
  target.classList.add("message-highlight");
  setTimeout(() => target.classList.remove("message-highlight"), 1400);
}

async function reportCareMessage(messageId) {
  if (!supabaseClient || !state.user) return;
  const message = state.careMessages.find((item) => item.id === messageId);
  if (!message) return;
  const reason = prompt("Why are you reporting this message?", "Inappropriate or concerning content");
  if (!reason || !reason.trim()) return;
  const { error } = await supabaseClient.from("message_reports").insert({
    message_id: messageId,
    reporter_id: state.user.id,
    reason: reason.trim()
  });
  if (error) {
    showMessage(error.message || "Unable to submit report.", "error");
    return;
  }
  showMessage("Report submitted to the admin team.");
}

async function deleteCareMessage(
  messageId
) {
  if (
    !confirm(
      "Delete this message?"
    )
  ) {
    return;
  }

  const {
    error
  } = await supabaseClient
    .from("messages")
    .delete()
    .eq("id", messageId)
    .eq(
      "user_id",
      state.user.id
    );

  if (error) {
    showMessage(
      error.message ||
      "Unable to delete message.",
      "error"
    );

    return;
  }

  await refreshCurrentConversation();
}

/* =========================================================
   FLASHCARDS
   ========================================================= */

async function loadFlashcardDecks() {
  if (!supabaseClient || !state.user)
    return [];

  const {
    data,
    error
  } = await supabaseClient
    .from("flashcard_decks")
    .select("*")
    .eq("user_id", state.user.id)
    .order("created_at", {
      ascending: false
    });

  if (error) {
    console.error(
      "Flashcard deck error:",
      error
    );

    state.flashcardDecks = [];

    return [];
  }

  state.flashcardDecks =
    data || [];

  return state.flashcardDecks;
}

async function loadFlashcards(
  deckId
) {
  if (!supabaseClient) return [];

  const {
    data,
    error
  } = await supabaseClient
    .from("flashcards")
    .select("*")
    .eq("deck_id", deckId)
    .order("created_at", {
      ascending: true
    });

  if (error) {
    console.error(
      "Flashcard load error:",
      error
    );

    state.flashcards = [];

    return [];
  }

  state.flashcards =
    data || [];

  return state.flashcards;
}

const MEDPATH_CNA_FLASHCARDS = [
  ["What is person-centered care?","Care that respects each person's preferences, choices, dignity, and individual needs."],
  ["What should you do if a resident refuses care?","Respect the refusal, avoid arguing or forcing care, and report it to the nurse according to policy."],
  ["When should you perform hand hygiene?","Before and after resident contact, before clean tasks, after body-fluid exposure risk, after touching the resident's surroundings, and whenever hands are soiled."],
  ["What are standard precautions?","Infection-prevention practices used for every resident, based on the potential risk of exposure."],
  ["What should you do before transferring a resident?","Check the care plan, explain the transfer, use the required assistance and equipment, and ensure the environment is safe."],
  ["What is the first action when you notice a spill?","Protect people from slipping, warn others, and follow facility procedures to secure and clean the area."],
  ["What is objective documentation?","Recording observable facts without opinions, assumptions, or judgment."],
  ["What should you do when a resident has a sudden change in condition?","Stay with the resident if needed for safety and promptly report the change to the nurse."],
  ["How do you protect privacy during personal care?","Explain what you are doing, close the door or curtain, cover the resident as much as possible, and share information only appropriately."],
  ["What should you do if asked to perform a task outside your training?","Pause and tell the nurse or supervisor that you need guidance; do not perform a task beyond your training or authorization."],
  ["What is the purpose of a gait belt?","To provide a safer handhold during certain transfers or ambulation when indicated by the care plan and training."],
  ["How should you communicate with a resident who has hearing difficulty?","Face the resident, speak clearly at a normal pace, reduce background noise, and confirm understanding."]
].map((item,index)=>({id:"cna-"+(index+1),question:item[0],answer:item[1]}));

let medpathFlashcardSession = null;

function getFlashcardProgress(){
  try{return JSON.parse(localStorage.getItem("medpath-flashcard-progress:"+(state.user?.id||"guest"))||"{}");}
  catch(error){return {};}
}
function saveFlashcardProgress(progress){
  try{localStorage.setItem("medpath-flashcard-progress:"+(state.user?.id||"guest"),JSON.stringify(progress));}
  catch(error){console.warn("Flashcard progress could not be saved.",error);}
}
function renderFlashcards(){
  return '<section class="page learning-platform-page flashcards-page"><div class="platform-page-intro"><div><span class="eyebrow">STUDY TOOLS · ACTIVE RECALL</span><h1>Flashcards</h1><p>Flip a card, test what you remember, and keep the concepts that need another look in rotation.</p></div><div class="catalog-intro-mark">'+iconSvg("flashcards",30)+'</div></div><div class="flashcard-featured-deck"><div><span class="eyebrow">MEDPATH STARTER DECK</span><h2>CNA Foundations</h2><p>12 essential cards covering resident rights, infection prevention, safety, communication, and daily care.</p><div class="flashcard-feature-meta"><span>12 cards</span><span>Beginner</span><span>Progress saved on this device</span></div></div><button class="primary-button" type="button" data-open-cna-deck>Start studying →</button></div><div class="flashcard-section-heading"><div><span class="eyebrow">YOUR STUDY MATERIALS</span><h2>Your decks</h2></div><button class="primary-button" id="create-deck-button">+ New Deck</button></div><div class="study-tool-grid" id="flashcard-decks">'+renderFlashcardDecks()+'</div><p class="catalog-footnote">Starter-deck review status is saved in this browser on this device. Your own decks and cards are stored in your MedPath account.</p></section>';
}
function renderFlashcardDecks(){
  if(!state.flashcardDecks.length)return '<div class="panel"><div class="empty-state"><div class="empty-icon">🧠</div><h3>No personal decks yet</h3><p>Create a deck for class notes, skills, or topics you want to practice.</p></div></div>';
  return state.flashcardDecks.map(deck=>'<article class="panel study-tool-card"><div class="panel-header"><div><span class="panel-icon">🧠</span><h2>'+escapeHtml(deck.title)+'</h2></div></div><p>'+escapeHtml(deck.description||"Personal flashcard deck")+'</p><button class="primary-button" data-open-deck="'+escapeHtml(deck.id)+'">Review Deck →</button></article>').join("");
}
async function hydrateFlashcards(){
  await loadFlashcardDecks();
  const container=$("#page-container");if(!container)return;
  container.innerHTML=renderFlashcards();
  $("#create-deck-button")?.addEventListener("click",createFlashcardDeck);
  document.querySelector("[data-open-cna-deck]")?.addEventListener("click",()=>startFlashcardReview("cna",MEDPATH_CNA_FLASHCARDS,"CNA Foundations"));
  document.querySelectorAll("[data-open-deck]").forEach(button=>button.addEventListener("click",()=>openFlashcardDeck(button.dataset.openDeck)));
}
async function createFlashcardDeck(){
  const title=prompt("Deck title:");if(!title?.trim())return;
  const description=prompt("Deck description (optional):");
  const {error}=await supabaseClient.from("flashcard_decks").insert({user_id:state.user.id,title:title.trim(),description:description?.trim()||null});
  if(error){showMessage(error.message||"Unable to create deck.","error");return;}
  showMessage("Flashcard deck created.");await hydrateFlashcards();
}
async function openFlashcardDeck(deckId){
  const deck=state.flashcardDecks.find(item=>item.id===deckId);if(!deck)return;
  state.currentDeck=deck;await loadFlashcards(deckId);
  if(!state.flashcards.length){const container=$("#page-container");if(container)container.innerHTML='<section class="page"><div class="page-header"><div><p class="eyebrow">FLASHCARDS</p><h1>'+escapeHtml(deck.title)+'</h1><p>This deck is ready for your first cards.</p></div><button class="secondary-button" id="back-decks">← Decks</button></div><div class="panel empty-state"><div class="empty-icon">🧠</div><h3>No cards yet</h3><p>Add a question and answer to start building this deck.</p><button class="primary-button" id="add-card-button">+ Add first card</button></div></section>';$("#back-decks")?.addEventListener("click",()=>navigate("flashcards"));$("#add-card-button")?.addEventListener("click",()=>addFlashcard(deckId));return;}
  startFlashcardReview("custom:"+deckId,state.flashcards.map(card=>({id:card.id,question:card.question,answer:card.answer})),deck.title);
}
function startFlashcardReview(deckKey,cards,title){
  const saved=getFlashcardProgress()[deckKey]||{};medpathFlashcardSession={deckKey,cards,title,index:0,flipped:false,results:Object.fromEntries(cards.filter(card=>saved[card.id]).map(card=>[card.id,saved[card.id]]))};
  renderFlashcardStudy();
}
function renderFlashcardStudy(){
  const s=medpathFlashcardSession;if(!s)return;
  const card=s.cards[s.index];const known=Object.values(s.results).filter(v=>v==="known").length;const needs=Object.values(s.results).filter(v=>v==="review").length;
  const done=s.cards.filter(item=>s.results[item.id]).length;
  const container=$("#page-container");if(!container)return;
  if(s.index>=s.cards.length){
    const remaining=s.cards.length-done;
    container.innerHTML='<section class="page learning-platform-page flashcard-study-page"><div class="flashcard-complete"><span class="eyebrow">STUDY SESSION COMPLETE</span><div class="flashcard-complete-icon">✓</div><h1>Nice work!</h1><p>You reviewed '+s.cards.length+' cards in '+escapeHtml(s.title)+'.</p><div class="flashcard-summary-grid"><div><strong>'+known+'</strong><span>Know it</span></div><div><strong>'+needs+'</strong><span>Review again</span></div><div><strong>'+remaining+'</strong><span>Not rated</span></div></div><div class="flashcard-study-actions"><button class="primary-button" id="review-missed-cards">Review cards to revisit</button><button class="secondary-button" id="back-to-flashcard-decks">Back to decks</button></div></div></section>';
    $("#review-missed-cards")?.addEventListener("click",()=>{const missed=s.cards.filter(item=>s.results[item.id]!=="known");if(!missed.length){showMessage("You marked every card as known!");return;}startFlashcardReview(s.deckKey,missed,s.title+" · Review again");});
    $("#back-to-flashcard-decks")?.addEventListener("click",()=>{medpathFlashcardSession=null;navigate("flashcards");});return;
  }
  const status=s.results[card.id];container.innerHTML='<section class="page learning-platform-page flashcard-study-page"><button type="button" class="assessment-back-link" id="exit-flashcard-study">← Back to decks</button><div class="flashcard-study-heading"><div><span class="eyebrow">ACTIVE RECALL · '+escapeHtml(s.title.toUpperCase())+'</span><h1>Take a moment. What do you remember?</h1><p>Try to answer before revealing the back of the card.</p></div><span class="flashcard-counter">'+(s.index+1)+' / '+s.cards.length+'</span></div><div class="flashcard-study-progress"><span style="width:'+((s.index+1)/s.cards.length*100)+'%"></span></div><button type="button" class="flashcard-flip-card'+(s.flipped?" is-flipped":"")+'" id="flashcard-flip-card" aria-label="'+(s.flipped?"Show question":"Reveal answer")+'"><span class="flashcard-face-label">'+(s.flipped?"ANSWER":"QUESTION")+'</span><strong>'+(s.flipped?escapeHtml(card.answer):escapeHtml(card.question))+'</strong><span class="flashcard-tap-hint">'+(s.flipped?"Tap to see question":"Tap to reveal answer")+'</span></button><div class="flashcard-rating-label">'+(s.flipped?"How well did you know it?":"")+'</div><div class="flashcard-rating-actions"><button type="button" class="flashcard-rating review" id="flashcard-review" '+(!s.flipped?"disabled":"")+'>↻ Need to review</button><button type="button" class="flashcard-rating known" id="flashcard-known" '+(!s.flipped?"disabled":"")+'>✓ I know this</button></div><div class="flashcard-bottom-nav"><button type="button" class="secondary-button" id="flashcard-prev" '+(s.index===0?"disabled":"")+' >← Previous</button><span>'+done+' of '+s.cards.length+' rated · '+known+' known</span><button type="button" class="secondary-button" id="flashcard-next">'+(s.index===s.cards.length-1?"Finish":"Skip →")+'</button></div>'+(status?'<p class="flashcard-current-status">Previously marked: <b>'+(status==="known"?"Know it":"Needs review")+'</b></p>':"")+'</section>';
  $("#exit-flashcard-study")?.addEventListener("click",()=>{medpathFlashcardSession=null;navigate("flashcards");});
  $("#flashcard-flip-card")?.addEventListener("click",()=>{s.flipped=!s.flipped;renderFlashcardStudy();});
  $("#flashcard-review")?.addEventListener("click",()=>rateFlashcard("review"));
  $("#flashcard-known")?.addEventListener("click",()=>rateFlashcard("known"));
  $("#flashcard-prev")?.addEventListener("click",()=>{if(s.index>0){s.index--;s.flipped=false;renderFlashcardStudy();}});
  $("#flashcard-next")?.addEventListener("click",()=>{s.index++;s.flipped=false;renderFlashcardStudy();});
}
function rateFlashcard(rating){
  const s=medpathFlashcardSession;if(!s)return;
  const card=s.cards[s.index];s.results[card.id]=rating;
  const progress=getFlashcardProgress();progress[s.deckKey]={...(progress[s.deckKey]||{}),...s.results};saveFlashcardProgress(progress);
  s.index++;s.flipped=false;renderFlashcardStudy();
}
async function addFlashcard(deckId){
  const question=prompt("Question:");if(!question?.trim())return;
  const answer=prompt("Answer:");if(!answer?.trim())return;
  const {error}=await supabaseClient.from("flashcards").insert({deck_id:deckId,question:question.trim(),answer:answer.trim()});
  if(error){showMessage(error.message||"Unable to add card.","error");return;}
  await openFlashcardDeck(deckId);
}

/* =========================================================
   QUIZ MAKER
   ========================================================= */

async function loadQuizSets() {
  if (!supabaseClient || !state.user)
    return [];

  const {
    data,
    error
  } = await supabaseClient
    .from("quiz_sets")
    .select("*")
    .eq("user_id", state.user.id)
    .order("created_at", {
      ascending: false
    });

  if (error) {
    state.quizSets = [];
    return [];
  }

  state.quizSets =
    data || [];

  return state.quizSets;
}

async function loadQuizQuestions(
  quizId
) {
  const {
    data,
    error
  } = await supabaseClient
    .from("quiz_questions")
    .select("*")
    .eq("quiz_id", quizId)
    .order("created_at", {
      ascending: true
    });

  if (error) {
    state.quizQuestions = [];
    return [];
  }

  state.quizQuestions =
    data || [];

  return state.quizQuestions;
}

function renderQuizMaker() {
  return `
    <section class="page">

      <div class="page-header">

        <div>

          <p class="eyebrow">
            STUDY TOOLS
          </p>

          <h1>
            Quiz Maker
          </h1>

          <p>
            Build practice quizzes for yourself.
          </p>

        </div>

        <button
          class="primary-button"
          id="create-quiz-button"
        >
          + New Quiz
        </button>

      </div>

      <div class="study-tool-grid">

        ${
          state.quizSets.length
            ? state.quizSets
                .map(
                  (quiz) => `
                    <div class="panel study-tool-card">

                      <div class="panel-header">

                        <div>
                          <span class="panel-icon">
                            📝
                          </span>

                          <h2>
                            ${escapeHtml(
                              quiz.title
                            )}
                          </h2>
                        </div>

                      </div>

                      <p>
                        ${escapeHtml(
                          quiz.description ||
                          "Practice quiz"
                        )}
                      </p>

                      <button
                        class="primary-button"
                        data-open-quiz="${escapeHtml(
                          quiz.id
                        )}"
                      >
                        Open Quiz
                      </button>

                    </div>
                  `
                )
                .join("")
            : `
              <div class="panel">

                <div class="empty-state">

                  <div class="empty-icon">
                    📝
                  </div>

                  <h3>
                    No quizzes yet
                  </h3>

                  <p>
                    Create your first practice quiz.
                  </p>

                </div>

              </div>
            `
        }

      </div>

    </section>
  `;
}

async function hydrateQuizMaker() {
  await loadQuizSets();

  const container =
    $("#page-container");

  if (!container) return;

  container.innerHTML =
    renderQuizMaker();

  $("#create-quiz-button")
    ?.addEventListener(
      "click",
      createQuiz
    );

  document
    .querySelectorAll(
      "[data-open-quiz]"
    )
    .forEach((button) => {
      button.addEventListener(
        "click",
        () =>
          openQuiz(
            button.dataset
              .openQuiz
          )
      );
    });
}

async function createQuiz() {
  const title =
    prompt(
      "Quiz title:"
    );

  if (!title?.trim()) return;

  const description =
    prompt(
      "Quiz description:"
    );

  const {
    error
  } = await supabaseClient
    .from("quiz_sets")
    .insert({
      user_id: state.user.id,
      title: title.trim(),
      description:
        description?.trim() ||
        null
    });

  if (error) {
    showMessage(
      error.message ||
      "Unable to create quiz.",
      "error"
    );

    return;
  }

  await hydrateQuizMaker();

  showMessage("Quiz created.");
}

async function openQuiz(quizId) {
  const quiz =
    state.quizSets.find(
      (item) =>
        item.id === quizId
    );

  if (!quiz) return;

  state.currentQuiz =
    quiz;

  await loadQuizQuestions(
    quizId
  );

  const container =
    $("#page-container");

  if (!container) return;

  container.innerHTML = `
    <section class="page">

      <div class="page-header">

        <div>

          <p class="eyebrow">
            QUIZ MAKER
          </p>

          <h1>
            ${escapeHtml(
              quiz.title
            )}
          </h1>

        </div>

        <button
          class="secondary-button"
          id="back-quizzes"
        >
          ← Quizzes
        </button>

      </div>

      <div class="panel">

        <div class="panel-header">

          <h2>
            Questions
          </h2>

          <button
            class="primary-button"
            id="add-question-button"
          >
            + Add Question
          </button>

        </div>

        ${
          state.quizQuestions.length
            ? `
              <div class="quiz-question-list">

                ${state.quizQuestions
                  .map(
                    (question, index) => `
                      <div class="quiz-question">

                        <strong>
                          ${index + 1}.
                          ${escapeHtml(
                            question.question
                          )}
                        </strong>

                        <p>
                          Type:
                          ${escapeHtml(
                            question.question_type ||
                            "multiple_choice"
                          )}
                        </p>

                      </div>
                    `
                  )
                  .join("")}

              </div>
            `
            : `
              <div class="empty-state">
                <div class="empty-icon">
                  📝
                </div>

                <p>
                  No questions yet.
                </p>
              </div>
            `
        }

      </div>

    </section>
  `;

  $("#back-quizzes")
    ?.addEventListener(
      "click",
      () => navigate("quiz-maker")
    );

  $("#add-question-button")
    ?.addEventListener(
      "click",
      () =>
        addQuizQuestion(
          quizId
        )
    );
}

async function addQuizQuestion(
  quizId
) {
  const question =
    prompt(
      "Question:"
    );

  if (!question?.trim()) return;

  const answer =
    prompt(
      "Correct answer:"
    );

  if (!answer?.trim()) return;

  const {
    error
  } = await supabaseClient
    .from("quiz_questions")
    .insert({
      quiz_id: quizId,
      question:
        question.trim(),
      question_type:
        "multiple_choice",
      options: [],
      correct_answer: [
        answer.trim()
      ]
    });

  if (error) {
    showMessage(
      error.message ||
      "Unable to add question.",
      "error"
    );

    return;
  }

  await openQuiz(
    quizId
  );
}

/* =========================================================
   STUDY TIMER
   ========================================================= */

function renderStudyTimer() {
  const minutes =
    Math.floor(
      state.timer.remaining / 60
    )
      .toString()
      .padStart(2, "0");

  const seconds =
    (
      state.timer.remaining % 60
    )
      .toString()
      .padStart(2, "0");

  return `
    <section class="page">

      <div class="page-header">

        <div>

          <p class="eyebrow">
            STUDY TOOLS
          </p>

          <h1>
            Study Timer
          </h1>

          <p>
            Focus, take breaks, and record your study sessions.
          </p>

        </div>

      </div>

      <div class="panel timer-panel">

        <div class="timer-mode">
          ${
            state.timer.mode === "focus"
              ? "📚 Focus Session"
              : "☕ Break"
          }
        </div>

        <div class="timer-display">
          ${minutes}:${seconds}
        </div>

        <div class="timer-controls">

          <button
            class="primary-button"
            id="timer-start"
          >
            ${
              state.timer.running
                ? "Pause"
                : "Start"
            }
          </button>

          <button
            class="secondary-button"
            id="timer-reset"
          >
            Reset
          </button>

          <button
            class="secondary-button"
            id="timer-break"
          >
            ${
              state.timer.mode === "focus"
                ? "Start Break"
                : "Back to Focus"
            }
          </button>

        </div>

        <div class="timer-presets">

          <button
            class="small-button"
            data-timer="25"
          >
            25 min
          </button>

          <button
            class="small-button"
            data-timer="50"
          >
            50 min
          </button>

          <button
            class="small-button"
            data-timer="10"
          >
            10 min
          </button>

        </div>

      </div>

    </section>
  `;
}

async function hydrateStudyTimer() {
  const container =
    $("#page-container");

  if (!container) return;

  container.innerHTML =
    renderStudyTimer();

  attachTimerEvents();
}

function attachTimerEvents() {
  $("#timer-start")
    ?.addEventListener(
      "click",
      toggleTimer
    );

  $("#timer-reset")
    ?.addEventListener(
      "click",
      resetTimer
    );

  $("#timer-break")
    ?.addEventListener(
      "click",
      toggleBreak
    );

  document
    .querySelectorAll(
      "[data-timer]"
    )
    .forEach((button) => {
      button.addEventListener(
        "click",
        () => {
          setTimer(
            Number(
              button.dataset.timer
            )
          );
        }
      );
    });
}

function renderTimerOnly() {
  const display =
    document.querySelector(
      ".timer-display"
    );

  const button =
    $("#timer-start");

  if (!display) return;

  const minutes =
    Math.floor(
      state.timer.remaining / 60
    )
      .toString()
      .padStart(2, "0");

  const seconds =
    (
      state.timer.remaining % 60
    )
      .toString()
      .padStart(2, "0");

  display.textContent =
    `${minutes}:${seconds}`;

  if (button) {
    button.textContent =
      state.timer.running
        ? "Pause"
        : "Start";
  }
}

function setTimer(minutes) {
  stopTimer();

  state.timer.seconds =
    minutes * 60;

  state.timer.remaining =
    minutes * 60;

  renderTimerOnly();
}

function toggleTimer() {
  if (state.timer.running) {
    stopTimer();
  } else {
    startTimer();
  }

  renderTimerOnly();
}

function startTimer() {
  if (state.timer.running)
    return;

  state.timer.running =
    true;

  state.timer.interval =
    setInterval(
      async () => {
        state.timer.remaining--;

        if (
          state.timer.remaining <=
          0
        ) {
          state.timer.remaining =
            0;

          stopTimer();

          await saveStudySession();

          alert(
            state.timer.mode ===
              "focus"
              ? "Focus session complete!"
              : "Break complete!"
          );

          renderTimerOnly();
          return;
        }

        renderTimerOnly();
      },
      1000
    );
}

function stopTimer() {
  if (state.timer.interval) {
    clearInterval(
      state.timer.interval
    );
  }

  state.timer.interval =
    null;

  state.timer.running =
    false;
}

function resetTimer() {
  stopTimer();

  state.timer.remaining =
    state.timer.seconds;

  renderTimerOnly();
}

function toggleBreak() {
  stopTimer();

  if (
    state.timer.mode ===
    "focus"
  ) {
    state.timer.mode =
      "break";

    state.timer.seconds =
      5 * 60;

    state.timer.remaining =
      5 * 60;
  } else {
    state.timer.mode =
      "focus";

    state.timer.seconds =
      25 * 60;

    state.timer.remaining =
      25 * 60;
  }

  renderTimerOnly();

  const mode =
    document.querySelector(
      ".timer-mode"
    );

  if (mode) {
    mode.textContent =
      state.timer.mode ===
      "focus"
        ? "📚 Focus Session"
        : "☕ Break";
  }
}

async function saveStudySession() {
  if (
    !supabaseClient ||
    !state.user
  ) {
    return;
  }

  const duration =
    Math.max(
      1,
      Math.round(
        state.timer.seconds /
          60
      )
    );

  const {
    error
  } = await supabaseClient
    .from("study_sessions")
    .insert({
      user_id: state.user.id,
      duration_minutes:
        duration,
      session_type:
        state.timer.mode
    });

  if (error) {
    console.error(
      "Study session save error:",
      error
    );
  }
}

/* =========================================================
   STUDY CHECKLIST
   ========================================================= */

async function loadStudyChecklist() {
  if (!supabaseClient || !state.user)
    return [];

  const {
    data,
    error
  } = await supabaseClient
    .from("study_checklist_items")
    .select("*")
    .eq("user_id", state.user.id)
    .order("completed", {
      ascending: true
    })
    .order("created_at", {
      ascending: false
    });

  if (error) {
    state.studyChecklist = [];
    return [];
  }

  state.studyChecklist =
    data || [];

  return state.studyChecklist;
}

function renderStudyChecklist() {
  return `
    <section class="page">

      <div class="page-header">

        <div>

          <p class="eyebrow">
            STUDY TOOLS
          </p>

          <h1>
            Study Checklist
          </h1>

          <p>
            Keep track of what you need to study.
          </p>

        </div>

        <button
          class="primary-button"
          id="add-checklist-button"
        >
          + Add Task
        </button>

      </div>

      <div class="panel">

        <div id="checklist-content">
          ${renderChecklistItems()}
        </div>

      </div>

    </section>
  `;
}

function renderChecklistItems() {
  if (!state.studyChecklist.length) {
    return `
      <div class="empty-state">
        <div class="empty-icon">
          ✅
        </div>

        <h3>
          Your checklist is empty
        </h3>

        <p>
          Add a study task.
        </p>
      </div>
    `;
  }

  return `
    <div class="checklist-list">

      ${state.studyChecklist
        .map(
          (item) => `
            <div class="checklist-item">

              <label>

                <input
                  type="checkbox"
                  data-checklist-toggle="${escapeHtml(
                    item.id
                  )}"
                  ${
                    item.completed
                      ? "checked"
                      : ""
                  }
                />

                <span
                  class="${
                    item.completed
                      ? "completed"
                      : ""
                  }"
                >
                  ${escapeHtml(
                    item.title
                  )}
                </span>

              </label>

              <button
                class="danger-action"
                data-checklist-delete="${escapeHtml(
                  item.id
                )}"
              >
                Delete
              </button>

            </div>
          `
        )
        .join("")}

    </div>
  `;
}

async function hydrateStudyChecklist() {
  await loadStudyChecklist();

  const container =
    $("#page-container");

  if (!container) return;

  container.innerHTML =
    renderStudyChecklist();

  $("#add-checklist-button")
    ?.addEventListener(
      "click",
      addChecklistItem
    );

  attachChecklistEvents();
}

function attachChecklistEvents() {
  document
    .querySelectorAll(
      "[data-checklist-toggle]"
    )
    .forEach((input) => {
      input.addEventListener(
        "change",
        () =>
          toggleChecklistItem(
            input.dataset
              .checklistToggle,
            input.checked
          )
      );
    });

  document
    .querySelectorAll(
      "[data-checklist-delete]"
    )
    .forEach((button) => {
      button.addEventListener(
        "click",
        () =>
          deleteChecklistItem(
            button.dataset
              .checklistDelete
          )
      );
    });
}

async function addChecklistItem() {
  const title =
    prompt(
      "What do you need to study?"
    );

  if (!title?.trim()) return;

  const {
    error
  } = await supabaseClient
    .from("study_checklist_items")
    .insert({
      user_id:
        state.user.id,
      title:
        title.trim()
    });

  if (error) {
    showMessage(
      error.message ||
      "Unable to add task.",
      "error"
    );

    return;
  }

  await hydrateStudyChecklist();
}

async function toggleChecklistItem(
  id,
  completed
) {
  const {
    error
  } = await supabaseClient
    .from(
      "study_checklist_items"
    )
    .update({
      completed,
      completed_at:
        completed
          ? new Date().toISOString()
          : null
    })
    .eq("id", id)
    .eq(
      "user_id",
      state.user.id
    );

  if (error) {
    showMessage(
      error.message ||
      "Unable to update task.",
      "error"
    );

    return;
  }

  await hydrateStudyChecklist();
}

async function deleteChecklistItem(
  id
) {
  if (
    !confirm(
      "Delete this study task?"
    )
  ) {
    return;
  }

  const {
    error
  } = await supabaseClient
    .from(
      "study_checklist_items"
    )
    .delete()
    .eq("id", id)
    .eq(
      "user_id",
      state.user.id
    );

  if (error) {
    showMessage(
      error.message ||
      "Unable to delete task.",
      "error"
    );

    return;
  }

  await hydrateStudyChecklist();
}

/* =========================================================
   CHAPTER TRACKER
   ========================================================= */

function renderChapterTracker() {
  return `
    <section class="page">

      <div class="page-header">

        <div>

          <p class="eyebrow">
            STUDY TOOLS
          </p>

          <h1>
            Chapter Tracker
          </h1>

          <p>
            Track your CNA chapter test scores. MedPath keeps each program's curriculum separate so more programs can be added later.
          </p>

        </div>

      </div>

      <div class="tracker-layout">

        <section class="panel">

          <div class="panel-header">

            <div>
              <span class="panel-icon">
                ➕
              </span>

              <h2>
                Add Score
              </h2>
            </div>

          </div>

          <form
            id="score-form"
            class="score-form"
          >

            <label class="field-label">
              Class
            </label>

            <select
              id="score-class"
              class="text-input"
              required
            >

              <option value="">
                Select a class
              </option>

              ${state.classes.length
                ? state.classes.map((classItem) => `
                    <option
                      value="${escapeHtml(classItem.id)}"
                      ${String(classItem.id) === String(state.currentClassId) ? "selected" : ""}
                    >
                      ${escapeHtml(getClassLabel(classItem))}
                    </option>
                  `).join("")
                : `<option value="cna" selected>CNA</option>`}

            </select>

            <label class="field-label">
              Chapter
            </label>

            <select
              id="score-chapter"
              class="text-input"
              required
            >
              ${renderChapterOptions()}
            </select>

            <label class="field-label">
              Score
            </label>

            <input
              id="score-value"
              class="text-input"
              type="number"
              min="0"
              max="100"
              step="0.01"
              placeholder="Example: 94"
              required
            />

            <label class="field-label">
              Test Date
            </label>

            <input
              id="score-date"
              class="text-input"
              type="date"
              required
            />

            <div
              id="score-form-message"
            ></div>

            <button
              class="primary-button"
              type="submit"
            >
              Save Score
            </button>

          </form>

        </section>

        <section class="panel">

          <div class="panel-header">

            <div>
              <span class="panel-icon">
                📚
              </span>

              <h2>
                Your Scores
              </h2>
            </div>

          </div>

          <div id="score-list">
            ${renderScoreList()}
          </div>

        </section>

      </div>

    </section>
  `;
}

async function hydrateChapterTracker() {
  await Promise.all([
    loadClasses(),
    loadChapters(),
    loadScoreDetails()
  ]);

  const container =
    $("#page-container");

  if (!container) return;

  container.innerHTML =
    renderChapterTracker();

  attachChapterTrackerEvents();
}

function renderScoreList() {
  if (!state.scoreDetails.length) {
    return `
      <div class="empty-state">

        <div class="empty-icon">
          📚
        </div>

        <h3>
          No scores yet
        </h3>

        <p>
          Add your first chapter test score.
        </p>

      </div>
    `;
  }

  return `
    <div class="score-list">

      ${state.scoreDetails
        .map(
          (score) => {
            const letter =
              score.letter_grade ||
              calculateLetterGrade(
                score.score
              );

            return `
              <div class="score-row">

                <div class="score-row-main">

                  <strong>
                    Chapter
                    ${escapeHtml(
                      score.chapter_number ??
                      "—"
                    )}
                  </strong>

                  <span>
                    ${escapeHtml(
                      score.chapter_title ||
                      "Chapter"
                    )}
                  </span>

                </div>

                <div class="score-row-score">

                  <strong>
                    ${Number(
                      score.score
                    ).toFixed(2)}%
                  </strong>

                  <span
                    class="${getLetterClass(
                      letter
                    )}"
                  >
                    ${escapeHtml(
                      letter
                    )}
                  </span>

                </div>

                <div class="score-row-date">
                  ${formatDate(
                    score.test_date
                  )}
                </div>

              </div>
            `;
          }
        )
        .join("")}

    </div>
  `;
}


function renderChapterOptions() {
  const currentClass = getCurrentClass();
  const chapters = getChaptersForClass(currentClass);

  if (!currentClass) {
    return '<option value="">No class assigned</option>';
  }

  if (!chapters.length) {
    return '<option value="">No chapters available for ' +
      escapeHtml(getClassLabel(currentClass)) +
      '</option>';
  }

  return '<option value="">Select a chapter</option>' +
    chapters.map((chapter) => (
      '<option value="' + escapeHtml(chapter.id) + '">' +
        'Chapter ' + escapeHtml(chapter.chapter_number) +
        ' — ' + escapeHtml(chapter.title) +
      '</option>'
    )).join("");
}

function refreshChapterSelect() {
  const chapterSelect = $("#score-chapter");
  if (!chapterSelect) return;
  chapterSelect.innerHTML = renderChapterOptions();
}

function attachChapterTrackerEvents() {
  const form = $("#score-form");
  if (!form) return;

  const classSelect = $("#score-class");

  classSelect?.addEventListener("change", () => {
    state.currentClassId = classSelect.value || null;
    storeCurrentClassId(state.currentClassId);
    refreshChapterSelect();
  });

  const dateInput = $("#score-date");

  if (dateInput && !dateInput.value) {
    dateInput.value = new Date().toISOString().split("T")[0];
  }

  refreshChapterSelect();
  form.addEventListener("submit", handleScoreSubmit);
}

async function handleScoreSubmit(
  event
) {
  event.preventDefault();

  if (
    !supabaseClient ||
    !state.user
  ) {
    return;
  }

  const classId =
    $("#score-class")?.value;

  const chapterId =
    $("#score-chapter")?.value;

  const scoreValue =
    $("#score-value")?.value;

  const testDate =
    $("#score-date")?.value;

  const message =
    $("#score-form-message");

  if (
    !classId ||
    !chapterId ||
    !scoreValue ||
    !testDate
  ) {
    if (message) {
      message.innerHTML = `
        <div class="form-error">
          Please complete every field.
        </div>
      `;
    }

    return;
  }

  const numericScore =
    Number(scoreValue);

  if (
    Number.isNaN(
      numericScore
    ) ||
    numericScore < 0 ||
    numericScore > 100
  ) {
    if (message) {
      message.innerHTML = `
        <div class="form-error">
          Score must be between 0 and 100.
        </div>
      `;
    }

    return;
  }

  const {
    error
  } = await supabaseClient
    .from("scores")
    .insert({
      user_id:
        state.user.id,
      class_id:
        classId,
      chapter_id:
        Number(chapterId),
      score:
        numericScore,
      test_date:
        testDate
    });

  if (error) {
    if (message) {
      message.innerHTML = `
        <div class="form-error">
          ${escapeHtml(
            error.message ||
            "Unable to save score."
          )}
        </div>
      `;
    }

    return;
  }

  if (message) {
    message.innerHTML = `
      <div class="form-success">
        Score saved successfully.
      </div>
    `;
  }

  $("#score-value").value = "";

  await Promise.all([
    loadAcademicSummary(),
    loadScoreDetails()
  ]);

  const scoreList =
    $("#score-list");

  if (scoreList) {
    scoreList.innerHTML =
      renderScoreList();
  }
}

/* =========================================================
   PROGRESS
   ========================================================= */

function renderProgress() {
  return `
    <section class="page">
      <div class="page-header">
        <div>
          <p class="eyebrow">ACADEMIC PERFORMANCE</p>
          <h1>Academic Center</h1>
          <p>Your scores, averages, GPA, consistency, and chapter progress.</p>
        </div>
        <div class="academic-actions">
          ${state.classes.length > 1 ? `
            <div class="progress-class-picker">
              <label class="field-label" for="progress-class">Class</label>
              <select id="progress-class" class="text-input">
                ${state.classes.map((classItem) => `
                  <option value="${escapeHtml(classItem.id)}" ${String(classItem.id) === String(state.currentClassId) ? "selected" : ""}>
                    ${escapeHtml(getClassLabel(classItem))}
                  </option>
                `).join("")}
              </select>
            </div>
          ` : ""}
          <button type="button" class="secondary-button" id="export-academic-report">Export CSV</button>
          <button type="button" class="secondary-button" id="print-academic-report">Print Report</button>
        </div>
      </div>
      ${renderAcademicPageTabs("progress")}
      <div id="progress-content">
        ${renderProgressContent()}
      </div>
    </section>
  `;
}

function getProgressScores() {
  const currentClass = getCurrentClass();
  if (!currentClass) return state.scoreDetails || [];

  const classId = String(currentClass.id);
  const matching = (state.scoreDetails || []).filter((score) =>
    score.class_id == null || String(score.class_id) === classId
  );

  return matching;
}

function getProgressMetrics() {
  const scores = getProgressScores()
    .filter((score) => Number.isFinite(Number(score.score)))
    .sort((a, b) => new Date(b.test_date || 0) - new Date(a.test_date || 0));

  const chapters = getChaptersForClass();
  const average = scores.length
    ? scores.reduce((sum, item) => sum + Number(item.score), 0) / scores.length
    : null;

  const lowest = scores.length ? Math.min(...scores.map((item) => Number(item.score))) : null;
  const highest = scores.length ? Math.max(...scores.map((item) => Number(item.score))) : null;

  const latestByChapter = new Map();
  scores.forEach((score) => {
    const key = String(score.chapter_id ?? score.chapter_number ?? score.id);
    if (!latestByChapter.has(key)) latestByChapter.set(key, score);
  });

  const completedChapters = chapters.filter((chapter) => {
    return scores.some((score) => String(score.chapter_id) === String(chapter.id));
  }).length;

  const pendingChapters = Math.max(chapters.length - completedChapters, 0);

  const summary = state.academicSummary || {};
  const mean = average;
  const deviations = scores.length > 1 && mean != null ? scores.map((item) => Math.pow(Number(item.score) - mean, 2)) : [];
  const standardDeviation = deviations.length ? Math.sqrt(deviations.reduce((sum, value) => sum + value, 0) / deviations.length) : 0;
  const calculatedConsistency = scores.length > 1 ? Math.max(0, Math.min(100, 100 - standardDeviation)) : null;
  const consistency = calculatedConsistency != null ? calculatedConsistency : (summary.score_consistency != null ? Number(summary.score_consistency) : null);
  // Match the dashboard's 4.0 GPA method: convert each recorded test to grade points,
  // then average those points. Do not convert the overall percentage average only.
  const gpa = scores.length
    ? scores.reduce((sum, item) => {
        const storedPoints = item.grade_points;
        const points = storedPoints != null && Number.isFinite(Number(storedPoints))
          ? Number(storedPoints)
          : calculateGPA(item.score);
        return sum + points;
      }, 0) / scores.length
    : null;
  const gradeDistribution = { A: 0, B: 0, C: 0, D: 0, F: 0 };
  scores.forEach((item) => {
    const grade = calculateLetterGrade(item.score);
    gradeDistribution[grade] = (gradeDistribution[grade] || 0) + 1;
  });

  return {
    scores,
    chapters,
    average,
    lowest,
    highest,
    latest: scores[0] || null,
    completedChapters,
    pendingChapters,
    consistency,
    gpa,
    gradeDistribution,
    totalTests: scores.length,
    standardDeviation,
    passing: average != null ? average >= 80 : null
  };
}

function renderProgressContent() {
  const metrics = getProgressMetrics();
  const summary = state.academicSummary || {};
  const hasScores = metrics.scores.length > 0;

  if (!hasScores && !metrics.chapters.length) {
    return `
      <div class="panel">
        <div class="empty-state">
          <div class="empty-icon">📈</div>
          <h2>No progress data yet</h2>
          <p>Add scores in Chapter Tracker to start building your progress.</p>
        </div>
      </div>
    `;
  }

  const average = metrics.average != null
    ? metrics.average.toFixed(2)
    : "—";

  const gpa = metrics.gpa != null
    ? metrics.gpa.toFixed(2)
    : (
        summary.GPA != null
          ? Number(summary.GPA).toFixed(2)
          : summary.gpa != null
            ? Number(summary.gpa).toFixed(2)
            : "—"
      );

  const letter = metrics.average != null
    ? calculateLetterGrade(metrics.average)
    : (summary.overall_letter_grade || "—");

  const consistency = metrics.consistency != null ? metrics.consistency.toFixed(1) + "%" : "—";

  const chapterTotal = metrics.chapters.length;
  const completionPercent = chapterTotal
    ? Math.round((metrics.completedChapters / chapterTotal) * 100)
    : 0;

  return `
    <div class="progress-grid">
      <div class="panel progress-main-card">
        <div class="panel-header">
          <div>
            <span class="panel-icon">📊</span>
            <h2>Personal Progress Snapshot</h2>
          </div>
        </div>

        <div class="progress-big-number">${average}%</div>
        <div class="progress-letter ${getLetterClass(letter)}">${escapeHtml(letter)}</div>
        <p>Current academic average · ${metrics.passing == null ? "No passing status yet" : metrics.passing ? "Meets the 80% class requirement" : "Below the 80% class requirement"}</p>

        <div class="progress-bar-wrap" aria-label="Chapter completion">
          <div class="progress-bar-label">
            <span>Chapter Completion</span>
            <strong>${metrics.completedChapters}/${chapterTotal || "—"}</strong>
          </div>
          <div class="progress-bar">
            <span style="width:${completionPercent}%"></span>
          </div>
          <small>${completionPercent}% complete</small>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <div>
            <span class="panel-icon">🎓</span>
            <h2>Academic Stats</h2>
          </div>
        </div>

        <div class="stats-grid">
          <div class="stat-card"><span>GPA</span><strong>${gpa}</strong></div>
          <div class="stat-card"><span>Tests Completed</span><strong>${metrics.totalTests}</strong></div>
          <div class="stat-card"><span>Pending Chapters</span><strong>${metrics.pendingChapters}</strong></div>
          <div class="stat-card"><span>Score Consistency</span><strong>${consistency}</strong><small>Higher = more consistent</small></div>
          <div class="stat-card"><span>Passing Status</span><strong class="${metrics.passing === true ? "status-pass" : metrics.passing === false ? "status-needs-review" : ""}">${metrics.passing == null ? "—" : metrics.passing ? "Passing" : "Below 80%"}</strong></div>
          <div class="stat-card"><span>Lowest Score</span><strong>${metrics.lowest != null ? metrics.lowest.toFixed(2) + "%" : "—"}</strong></div>
          <div class="stat-card"><span>Highest Score</span><strong>${metrics.highest != null ? metrics.highest.toFixed(2) + "%" : "—"}</strong></div>
        </div>
      </div>

      <div class="panel progress-grade-panel">
        <div class="panel-header">
          <div><span class="panel-icon">🏅</span><h2>Grade Breakdown</h2></div>
          <span class="assignment-count">${metrics.totalTests} total tests</span>
        </div>
        ${metrics.totalTests ? `
          <div class="grade-breakdown-grid">
            ${["A", "B", "C", "D", "F"].map((grade) => {
              const count = metrics.gradeDistribution[grade] || 0;
              const percent = metrics.totalTests ? Math.round((count / metrics.totalTests) * 100) : 0;
              return `
                <div class="grade-breakdown-item">
                  <div class="grade-breakdown-label">
                    <span class="grade-pill ${getLetterClass(grade)}">${grade}</span>
                    <strong>${count}</strong>
                  </div>
                  <div class="grade-breakdown-track" role="img" aria-label="${grade}: ${count} tests, ${percent}%">
                    <span style="width:${percent}%"></span>
                  </div>
                  <small>${percent}% of tests</small>
                </div>
              `;
            }).join("")}
          </div>
        ` : `<div class="empty-state compact"><p>No grades to break down yet.</p></div>`}
      </div>

      <div class="panel progress-trend-panel">
        <div class="panel-header"><div><span class="panel-icon">📈</span><h2>Score Trend</h2></div><span class="assignment-count">${metrics.totalTests} recorded</span></div>
        <div class="progress-trend">
          ${metrics.scores.length ? metrics.scores.slice().reverse().map((score,index,arr)=>{ const value=Number(score.score); const previous=index>0?Number(arr[index-1].score):null; const delta=previous!=null?value-previous:null; const deltaText=delta==null?"First recorded score":`${delta>0?"+":""}${delta.toFixed(1)} pts`; return `<div class="trend-item"><div class="trend-label"><span>Ch. ${escapeHtml(score.chapter_number ?? "—")}</span><strong>${value.toFixed(1)}%</strong></div><div class="trend-track"><span style="width:${Math.max(0,Math.min(100,value))}%"></span></div><small>${escapeHtml(deltaText)}</small></div>`; }).join("") : `<div class="empty-state compact"><p>No score trend available yet.</p></div>`}
        </div>
      </div>

      <div class="panel progress-chapters-panel">
        <div class="panel-header">
          <div>
            <span class="panel-icon">📚</span>
            <h2>Chapter Progress</h2>
          </div>
          <span class="assignment-count">${metrics.completedChapters} completed · ${metrics.pendingChapters} pending</span>
        </div>

        ${metrics.chapters.length
          ? `
            <div class="chapter-progress-list">
              ${metrics.chapters.map((chapter) => {
                const matchingScore = metrics.scores.find(
                  (score) => String(score.chapter_id) === String(chapter.id)
                );
                const completed = Boolean(matchingScore);
                const scoreText = completed ? Number(matchingScore.score).toFixed(2) + "%" : "Pending";
                const chapterLetter = completed
                  ? (matchingScore.letter_grade || calculateLetterGrade(matchingScore.score))
                  : "";

                return `
                  <div class="chapter-progress-row ${completed ? "chapter-complete" : "chapter-pending-row"}">
                    <div class="chapter-progress-main">
                      <strong>Chapter ${escapeHtml(chapter.chapter_number)}</strong>
                      <span>${escapeHtml(chapter.title || "Chapter")}</span>
                    </div>
                    <div class="chapter-progress-result">
                      ${completed
                        ? `
                          <strong>${scoreText}</strong>
                          <span class="${getLetterClass(chapterLetter)}">${escapeHtml(chapterLetter)}</span>
                          <span class="chapter-complete-badge">✓ Complete</span>
                        `
                        : `<span class="chapter-pending">Pending</span>`}
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
          `
          : `
            <div class="empty-state">
              <p>Chapter list is not available yet.</p>
            </div>
          `
        }
      </div>

      <div class="panel progress-history-panel">
        <div class="panel-header">
          <div>
            <span class="panel-icon">📋</span>
            <h2>Score History</h2>
          </div>
          <span class="assignment-count">${metrics.scores.length} test${metrics.scores.length === 1 ? "" : "s"}</span>
        </div>

        ${metrics.scores.length
          ? `
            <div class="score-list">
              ${metrics.scores.map((score) => {
                const scoreLetter = score.letter_grade || calculateLetterGrade(score.score);
                return `
                  <div class="score-row">
                    <div class="score-row-main">
                      <strong>Chapter ${escapeHtml(score.chapter_number ?? "—")}</strong>
                      <span>${escapeHtml(score.chapter_title || "Chapter")}</span>
                    </div>
                    <div class="score-row-score">
                      <strong>${Number(score.score).toFixed(2)}%</strong>
                      <span class="${getLetterClass(scoreLetter)}">${escapeHtml(scoreLetter)}</span>
                    </div>
                    <div class="score-row-date">${formatDate(score.test_date)}</div>
                  </div>
                `;
              }).join("")}
            </div>
          `
          : `
            <div class="empty-state">
              <p>No score history yet.</p>
            </div>
          `
        }
      </div>
    </div>
  `;
}

function printAcademicReport() {
  const metrics = getProgressMetrics();
  const currentClass = getCurrentClass();
  const reportWindow = window.open("", "_blank");

  if (!reportWindow) {
    showMessage("Your browser blocked the report window. Allow pop-ups for MedPath and try again.");
    return;
  }

  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
  const scoreRows = metrics.scores.length
    ? metrics.scores.map((score) => `<tr><td>${escapeHtml(score.chapter_number ?? "—")}</td><td>${escapeHtml(score.chapter_title || "Chapter")}</td><td>${Number(score.score).toFixed(2)}%</td><td>${escapeHtml(score.letter_grade || calculateLetterGrade(score.score))}</td><td>${escapeHtml(score.test_date ? new Date(score.test_date).toLocaleDateString() : "—")}</td></tr>`).join("")
    : '<tr><td colspan="5">No test scores recorded yet.</td></tr>';
  const chapterRows = metrics.chapters.length
    ? metrics.chapters.map((chapter) => {
        const score = metrics.scores.find((item) => String(item.chapter_id) === String(chapter.id));
        return `<tr><td>${escapeHtml(chapter.chapter_number ?? "—")}</td><td>${escapeHtml(chapter.title || "Chapter")}</td><td>${score ? Number(score.score).toFixed(2) + "%" : "—"}</td><td>${score ? escapeHtml(score.letter_grade || calculateLetterGrade(score.score)) : "—"}</td><td>${score ? "Complete" : "Pending"}</td></tr>`;
      }).join("")
    : '<tr><td colspan="5">No chapters available.</td></tr>';

  reportWindow.document.open();
  reportWindow.document.write(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>MedPath Academic Report</title>
<style>
:root{color-scheme:light}*{box-sizing:border-box}body{font:15px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#172033;background:#f3f6f9;margin:0;padding:20px}
main{max-width:950px;margin:0 auto;background:#fff;padding:28px;border-radius:12px;box-shadow:0 2px 12px #10203018}
h1{margin:0 0 5px;color:#12334a}h2{margin:28px 0 10px;color:#12334a;font-size:18px}.muted{color:#526477;margin:0 0 22px}
.summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.metric{border:1px solid #d8e2e9;border-radius:8px;padding:12px}.metric span{display:block;color:#526477;font-size:12px}.metric strong{display:block;font-size:21px;margin-top:4px}
.table-wrap{overflow-x:auto}table{width:100%;border-collapse:collapse;font-size:13px}th,td{text-align:left;padding:9px;border-bottom:1px solid #dce4ea}th{background:#eaf3f5;color:#12334a}button{border:0;border-radius:7px;padding:11px 16px;background:#087f8c;color:white;font-weight:600;font-size:15px;margin:0 8px 22px 0;cursor:pointer}.actions{margin-top:22px}
@media(max-width:600px){body{padding:10px}main{padding:16px}.summary{grid-template-columns:repeat(2,minmax(0,1fr))}table{min-width:560px}}
@media print{body{padding:0;background:white}main{max-width:none;padding:0;box-shadow:none;border-radius:0}.actions{display:none}h2{break-after:avoid}tr{break-inside:avoid}table{font-size:10pt}.table-wrap{overflow:visible}}
</style></head><body><main>
<h1>MedPath Academic Report</h1><p class="muted">${escapeHtml(currentClass ? getClassLabel(currentClass) : "All classes")} · Generated ${escapeHtml(new Date().toLocaleString())}</p>
<div class="actions"><button type="button" onclick="window.print()">Print this report</button><button type="button" onclick="window.close()">Close report</button><p class="muted">If the print dialog does not open automatically, tap “Print this report.” On iPhone, you can also use Share and choose Print.</p></div>
<div class="summary">
<div class="metric"><span>Overall Average</span><strong>${metrics.average == null ? "—" : metrics.average.toFixed(2) + "%"}</strong></div>
<div class="metric"><span>GPA (4.0 scale)</span><strong>${metrics.gpa == null ? "—" : metrics.gpa.toFixed(2)}</strong></div>
<div class="metric"><span>Letter Grade</span><strong>${metrics.average == null ? "—" : escapeHtml(calculateLetterGrade(metrics.average))}</strong></div>
<div class="metric"><span>Score Consistency</span><strong>${metrics.consistency == null ? "—" : metrics.consistency.toFixed(1) + "%"}</strong></div>
<div class="metric"><span>Tests Completed</span><strong>${metrics.totalTests}</strong></div>
<div class="metric"><span>Passing Tests (80%+)</span><strong>${metrics.scores.filter((item) => Number(item.score) >= 80).length}</strong></div>
<div class="metric"><span>Chapters Completed</span><strong>${metrics.completedChapters}</strong></div>
<div class="metric"><span>Chapters Pending</span><strong>${metrics.pendingChapters}</strong></div>
</div>
<h2>Test Scores</h2><div class="table-wrap"><table><thead><tr><th>Chapter</th><th>Title</th><th>Score</th><th>Grade</th><th>Test Date</th></tr></thead><tbody>${scoreRows}</tbody></table></div>
<h2>Chapter Status</h2><div class="table-wrap"><table><thead><tr><th>Chapter</th><th>Title</th><th>Score</th><th>Grade</th><th>Status</th></tr></thead><tbody>${chapterRows}</tbody></table></div>
</main></body></html>`);
  reportWindow.document.close();
  window.setTimeout(() => {
    try { reportWindow.focus(); reportWindow.print(); } catch (error) { /* The printable report remains open for manual printing. */ }
  }, 500);
}

function exportAcademicReportCsv() {
  const metrics = getProgressMetrics();
  const currentClass = getCurrentClass();
  const rows = [
    ["Section", "Metric", "Value", "Chapter", "Title", "Score", "Letter Grade", "Test Date"],
    ["Summary", "Class", currentClass ? getClassLabel(currentClass) : "All classes", "", "", "", "", ""],
    ["Summary", "Generated", new Date().toLocaleString(), "", "", "", "", ""],
    ["Summary", "Overall Average", metrics.average == null ? "—" : metrics.average.toFixed(2) + "%", "", "", "", "", ""],
    ["Summary", "GPA (4.0 scale)", metrics.gpa == null ? "—" : metrics.gpa.toFixed(2), "", "", "", "", ""],
    ["Summary", "Letter Grade", metrics.average == null ? "—" : calculateLetterGrade(metrics.average), "", "", "", "", ""],
    ["Summary", "Score Consistency", metrics.consistency == null ? "—" : metrics.consistency.toFixed(1) + "%", "", "", "", "", ""],
    ["Summary", "Tests Completed", String(metrics.totalTests), "", "", "", "", ""],
    ["Summary", "Passing Tests (80%+)", String(metrics.scores.filter((item) => Number(item.score) >= 80).length), "", "", "", "", ""],
    ["Summary", "Chapters Completed", String(metrics.completedChapters), "", "", "", "", ""],
    ["Summary", "Chapters Pending", String(metrics.pendingChapters), "", "", "", "", ""],
    ["", "", "", "", "", "", "", ""],
    ["Test", "", "", "Chapter", "Title", "Score", "Letter Grade", "Test Date"]
  ];

  metrics.scores.forEach((score) => {
    rows.push([
      "Test",
      "",
      "",
      String(score.chapter_number ?? "—"),
      String(score.chapter_title || "Chapter"),
      Number(score.score).toFixed(2) + "%",
      score.letter_grade || calculateLetterGrade(score.score),
      score.test_date ? new Date(score.test_date).toLocaleDateString() : "—"
    ]);
  });

  rows.push(["", "", "", "", "", "", "", ""]);
  rows.push(["Chapter Status", "", "", "Chapter", "Title", "Score", "Letter Grade", "Status"]);
  metrics.chapters.forEach((chapter) => {
    const score = metrics.scores.find((item) => String(item.chapter_id) === String(chapter.id));
    rows.push([
      "Chapter Status",
      "",
      "",
      String(chapter.chapter_number ?? "—"),
      String(chapter.title || "Chapter"),
      score ? Number(score.score).toFixed(2) + "%" : "—",
      score ? (score.letter_grade || calculateLetterGrade(score.score)) : "—",
      score ? "Complete" : "Pending"
    ]);
  });

  const csvCell = (value) => '"' + String(value ?? "").replace(/"/g, '""') + '"';
  const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
  const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const safeClassName = (currentClass ? getClassLabel(currentClass) : "all-classes")
    .replace(/[^a-z0-9_-]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase() || "academic-report";
  link.href = url;
  link.download = `studenthub-${safeClassName}-academic-report-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Give Safari (especially iOS) time to start the download before releasing the blob URL.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  showMessage("Academic report exported.");
}

async function hydrateProgress() {
  await Promise.all([
    loadClasses(),
    loadAcademicSummary(),
    loadScoreDetails(),
    loadChapters()
  ]);

  const container = $("#progress-content");
  if (container) container.innerHTML = renderProgressContent();

  $("#progress-class")?.addEventListener("change", async (event) => {
    state.currentClassId = event.target.value || null;
    storeCurrentClassId(state.currentClassId);
    if (container) container.innerHTML = renderProgressContent();
  });

  $("#export-academic-report")?.addEventListener("click", exportAcademicReportCsv);
  $("#print-academic-report")?.addEventListener("click", printAcademicReport);
}


/* =========================================================
   ACADEMIC CENTER — DETAILED VIEWS
   ========================================================= */

async function hydrateAcademicPage(page) {
  await Promise.all([loadClasses(), loadAcademicSummary(), loadScoreDetails(), loadChapters()]);
  if (page === "progress") {
    await hydrateProgress();
    return;
  }
  const container = $("#page-container");
  if (!container) return;
  if (page === "gradebook") {
    container.innerHTML = renderGradebook();
    attachGradebookEvents();
  } else if (page === "analytics") {
    container.innerHTML = renderAnalytics();
    attachAcademicPageNavEvents();
    $("#analytics-print")?.addEventListener("click", printAcademicReport);
  } else if (page === "reports") {
    container.innerHTML = renderAcademicReports();
    attachAcademicPageNavEvents();
    attachAcademicReportEvents();
  }
}

function renderAcademicPageTabs(active) {
  const tabs = [
    ["progress","Overview"],["gradebook","Gradebook"],["analytics","Analytics"],["reports","Reports"]
  ];
  return `<nav class="academic-tabs" aria-label="Academic Center sections">${tabs.map(([page,label]) =>
    `<button type="button" class="academic-tab ${active === page ? "active" : ""}" data-page="${page}" ${active === page ? 'aria-current="page"' : ""}>${label}</button>`
  ).join("")}</nav>`;
}

function renderGradebook() {
  const metrics = getProgressMetrics();
  const scores = metrics.scores;
  const chapters = metrics.chapters;
  const graded = new Set(scores.map(s => String(s.chapter_id)));
  const average = metrics.average == null ? "—" : metrics.average.toFixed(2) + "%";
  const pending = Math.max(chapters.length - graded.size, 0);
  return `
    <section class="page academic-page">
      <div class="page-header academic-page-header">
        <div><p class="eyebrow">ACADEMIC CENTER / RECORDS</p><h1>Detailed Gradebook</h1><p>Every recorded assessment in one clear, searchable view.</p></div>
        <div class="academic-header-actions"><button type="button" class="secondary-button" id="gradebook-export">Export CSV</button><button type="button" class="primary-button" data-page="chapter-tracker">＋ Add Score</button></div>
      </div>
      ${renderAcademicPageTabs("gradebook")}
      <div class="academic-metric-row">
        <article class="academic-metric-card"><span>Overall average</span><strong>${average}</strong><small>Based on recorded scores</small></article>
        <article class="academic-metric-card"><span>Assessments recorded</span><strong>${scores.length}</strong><small>Official score entries</small></article>
        <article class="academic-metric-card"><span>Chapters pending</span><strong>${pending}</strong><small>Not included as scores</small></article>
      </div>
      <section class="panel gradebook-panel">
        <div class="gradebook-toolbar">
          <div><h2>Assessment records</h2><p>Ungraded chapters remain pending and do not affect your average.</p></div>
          <div class="gradebook-filters"><label class="sr-only" for="gradebook-search">Search gradebook</label><input id="gradebook-search" class="text-input" type="search" placeholder="Search chapter or score…"><label class="sr-only" for="gradebook-filter">Filter gradebook</label><select id="gradebook-filter" class="text-input"><option value="all">All chapters</option><option value="graded">Graded only</option><option value="pending">Pending only</option></select></div>
        </div>
        <div class="gradebook-table-wrap"><table class="gradebook-table"><thead><tr><th>Assessment</th><th>Date</th><th>Score</th><th>Letter</th><th>Status</th></tr></thead><tbody id="gradebook-rows">${renderGradebookRows()}</tbody></table></div>
        <div class="gradebook-footnote"><span class="status-dot"></span> Only saved assessment scores count toward your current calculations.</div>
      </section>
    </section>`;
}

function renderGradebookRows() {
  const metrics = getProgressMetrics();
  const chapters = metrics.chapters || [];
  const scores = metrics.scores || [];
  const rows = chapters.map(chapter => {
    const score = scores.find(item => String(item.chapter_id) === String(chapter.id));
    const name = "Chapter " + (chapter.chapter_number ?? "—") + " · " + (chapter.title || "Assessment");
    return {name, date: score ? formatDate(score.test_date) : "—", value: score ? Number(score.score) : null, letter: score ? calculateLetterGrade(score.score) : "—", status: score ? "graded" : "pending"};
  });
  scores.forEach(score => {
    if (!chapters.some(chapter => String(chapter.id) === String(score.chapter_id))) {
      rows.push({name:"Chapter " + (score.chapter_number ?? "—") + " · " + (score.chapter_title || "Assessment"),date:formatDate(score.test_date),value:Number(score.score),letter:calculateLetterGrade(score.score),status:"graded"});
    }
  });
  if (!rows.length) return '<tr><td colspan="5"><div class="empty-state compact"><p>No chapters or scores are available yet.</p></div></td></tr>';
  return rows.map(row => `<tr data-gradebook-row data-status="${row.status}" data-search="${escapeHtml((row.name + " " + row.date + " " + (row.value ?? "")).toLowerCase())}">
    <td><div class="gradebook-assessment"><span class="gradebook-assessment-icon">${row.status === "graded" ? "✓" : "○"}</span><div><strong>${escapeHtml(row.name)}</strong><small>${row.status === "graded" ? "Official assessment" : "Waiting for score"}</small></div></div></td>
    <td>${escapeHtml(row.date)}</td><td><strong class="${row.value != null && row.value < 80 ? "score-warning" : ""}">${row.value == null ? "—" : row.value.toFixed(2) + "%"}</strong></td>
    <td>${row.letter === "—" ? "—" : `<span class="grade-pill ${getLetterClass(row.letter)}">${row.letter}</span>`}</td>
    <td><span class="grade-status ${row.status}">${row.status === "graded" ? "Graded" : "Pending"}</span></td></tr>`).join("");
}

function attachAcademicPageNavEvents() {
  document.querySelectorAll(".academic-tabs [data-page]").forEach(button => {
    button.addEventListener("click", () => navigate(button.dataset.page));
  });
  document.querySelectorAll("#page-container [data-page]").forEach(button => {
    if (button.dataset.page === "chapter-tracker") button.addEventListener("click", () => navigate("chapter-tracker"));
  });
}

function attachGradebookEvents() {
  const search = $("#gradebook-search"), filter = $("#gradebook-filter");
  const apply = () => {
    const query = (search?.value || "").trim().toLowerCase();
    const status = filter?.value || "all";
    document.querySelectorAll("[data-gradebook-row]").forEach(row => {
      row.hidden = (status !== "all" && row.dataset.status !== status) || !row.dataset.search.includes(query);
    });
  };
  search?.addEventListener("input", apply);
  filter?.addEventListener("change", apply);
  $("#gradebook-export")?.addEventListener("click", exportAcademicReportCsv);
}

function renderAnalytics() {
  const m = getProgressMetrics();
  const scores = [...m.scores].reverse();
  const average = m.average == null ? "—" : m.average.toFixed(2) + "%";
  const gpa = m.gpa == null ? "—" : m.gpa.toFixed(2);
  const best = m.highest == null ? "—" : m.highest.toFixed(2) + "%";
  const consistency = m.consistency == null ? "—" : m.consistency.toFixed(1) + "%";
  const dist = m.gradeDistribution;
  const maxDist = Math.max(1, ...Object.values(dist));
  return `
    <section class="page academic-page">
      <div class="page-header academic-page-header"><div><p class="eyebrow">ACADEMIC CENTER / INSIGHTS</p><h1>Performance Analytics</h1><p>See your grade patterns, consistency, and progress over time.</p></div><button type="button" class="secondary-button" id="analytics-print">Print analytics</button></div>
      ${renderAcademicPageTabs("analytics")}
      <div class="academic-metric-row analytics-metric-row">
        <article class="academic-metric-card featured"><span>Overall average</span><strong>${average}</strong><small>Across saved scores</small></article>
        <article class="academic-metric-card"><span>GPA · 4.0 scale</span><strong>${gpa}</strong><small>Average grade points</small></article>
        <article class="academic-metric-card"><span>Highest score</span><strong>${best}</strong><small>Personal best</small></article>
        <article class="academic-metric-card"><span>Score Consistency</span><strong>${consistency}</strong><small>Higher means scores vary less</small></article>
      </div>
      <div class="analytics-grid">
        <section class="panel analytics-panel"><div class="panel-header"><div><span class="panel-icon">↗</span><h2>Score trend</h2></div><span class="panel-caption">Assessment by assessment</span></div>
          ${scores.length ? `<div class="analytics-trend">${scores.map((s,i) => `<div class="analytics-trend-row"><div class="analytics-trend-label"><span>Ch. ${escapeHtml(s.chapter_number ?? (i+1))}</span><strong>${Number(s.score).toFixed(1)}%</strong></div><div class="analytics-track"><span style="width:${Math.max(0,Math.min(100,Number(s.score)))}%"></span></div><small>${escapeHtml(formatDate(s.test_date))}</small></div>`).join("")}</div>` : '<div class="empty-state compact"><p>Your trend will appear after you save a score.</p></div>'}
        </section>
        <section class="panel analytics-panel"><div class="panel-header"><div><span class="panel-icon">▥</span><h2>Grade distribution</h2></div><span class="panel-caption">Recorded tests</span></div>
          <div class="distribution-list">${["A","B","C","D","F"].map(grade => `<div class="distribution-row"><span class="grade-pill ${getLetterClass(grade)}">${grade}</span><div class="distribution-track"><span style="width:${(dist[grade]/maxDist)*100}%"></span></div><strong>${dist[grade]}</strong></div>`).join("")}</div>
          <div class="analytics-insight"><strong>${m.passing == null ? "Awaiting first score" : m.passing ? "You're above the 80% passing benchmark" : "Your average is below 80%"}</strong><p>${m.totalTests ? `${m.totalTests} recorded assessment${m.totalTests === 1 ? "" : "s"} included. Pending chapters are excluded.` : "Save an official assessment score to start building your analytics."}</p></div>
        </section>
      </div>
    </section>`;
}

function renderAcademicReports() {
  const m = getProgressMetrics();
  const average = m.average == null ? "—" : m.average.toFixed(2) + "%";
  const gpa = m.gpa == null ? "—" : m.gpa.toFixed(2);
  return `
    <section class="page academic-page">
      <div class="page-header academic-page-header"><div><p class="eyebrow">ACADEMIC CENTER / EXPORTS</p><h1>Reports & Calculations</h1><p>Review how your results are calculated and create a report to save or print.</p></div><div class="academic-header-actions"><button type="button" class="secondary-button" id="reports-print">Print report</button><button type="button" class="primary-button" id="reports-export">Export CSV</button></div></div>
      ${renderAcademicPageTabs("reports")}
      <section class="report-summary panel"><div class="report-summary-heading"><div><span class="panel-icon">▧</span><div><h2>Academic summary</h2><p>Generated ${escapeHtml(new Date().toLocaleDateString(undefined,{month:"long",day:"numeric",year:"numeric"}))}</p></div></div><span class="report-status">Current record</span></div>
        <div class="report-summary-grid"><div><span>Overall percentage average</span><strong>${average}</strong></div><div><span>GPA · 4.0 scale</span><strong>${gpa}</strong></div><div><span>Assessments counted</span><strong>${m.totalTests}</strong></div><div><span>Chapters pending</span><strong>${m.pendingChapters}</strong></div></div>
      </section>
      <div class="report-cards-grid">
        <article class="panel report-method-card"><div class="report-card-icon">%</div><h3>Percentage average</h3><p>The arithmetic mean of saved assessment scores. Chapters without a score are excluded.</p><div class="report-formula">${m.totalTests ? m.scores.map(s => Number(s.score).toFixed(2)).join(" + ") + " ÷ " + m.totalTests + " = " + average : "No saved scores yet"}</div></article>
        <article class="panel report-method-card"><div class="report-card-icon">🎓</div><h3>GPA calculation</h3><p>Each assessment is converted to grade points using the app's current scale, then the points are averaged.</p><div class="report-formula">A = 4 · B = 3 · C = 2 · D = 1 · F = 0</div></article>
        <article class="panel report-method-card"><div class="report-card-icon">↗</div><h3>Score consistency</h3><p>A variability-based indicator of how close recorded scores are to one another. It is not a grade or GPA.</p><div class="report-formula">${m.consistency == null ? "Need at least two scores" : m.consistency.toFixed(1) + "% consistency indicator"}</div></article>
      </div>
      <section class="panel report-records-panel"><div class="panel-header"><div><span class="panel-icon">▤</span><h2>Included assessments</h2></div><span class="panel-caption">${m.totalTests} saved</span></div><div class="report-record-list">${m.scores.length ? m.scores.map(s => `<div class="report-record"><div><strong>Chapter ${escapeHtml(s.chapter_number ?? "—")}</strong><small>${escapeHtml(s.chapter_title || "Assessment")} · ${escapeHtml(formatDate(s.test_date))}</small></div><strong>${Number(s.score).toFixed(2)}%</strong></div>`).join("") : '<div class="empty-state compact"><p>No saved assessments to report yet.</p></div>'}</div></section>
      <p class="report-disclaimer">MedPath calculations are a personal progress aid. Your school's official grading policy determines your final course grade.</p>
    </section>`;
}

function attachAcademicReportEvents() {
  $("#reports-export")?.addEventListener("click", exportAcademicReportCsv);
  $("#reports-print")?.addEventListener("click", printAcademicReport);
  $("#analytics-print")?.addEventListener("click", printAcademicReport);
}

/* =========================================================
   NOTIFICATIONS
   ========================================================= */

async function loadNotifications() {
  if (!supabaseClient || !state.user)
    return [];

  const {
    data,
    error
  } = await supabaseClient
    .from("notifications")
    .select("*")
    .eq("user_id", state.user.id)
    .order("created_at", {
      ascending: false
    })
    .limit(50);

  if (error) {
    state.notifications = [];
    return [];
  }

  state.notifications =
    data || [];

  return state.notifications;
}

function renderNotifications() {
  if (!state.notifications.length) {
    return `
      <div class="notification-empty">

        <div>
          🔔
        </div>

        <p>
          No notifications
        </p>

      </div>
    `;
  }

  return `
    <div>

      ${state.notifications
        .map(
          (notification) => `
            <button
              class="notification-item ${
                notification.read
                  ? ""
                  : "unread"
              }"
              data-notification-id="${escapeHtml(
                notification.id
              )}"
            >

              <strong>
                ${escapeHtml(
                  notification.title ||
                  "Notification"
                )}
              </strong>

              <span>
                ${escapeHtml(
                  notification.message ||
                  notification.body ||
                  ""
                )}
              </span>

              <small>
                ${formatDateTime(
                  notification.created_at
                )}
              </small>

            </button>
          `
        )
        .join("")}

    </div>
  `;
}

function renderNotificationPage() {
  const unread = state.notifications.filter((item) => !item.read).length;
  return '<section class="page">' +
    '<div class="page-header notification-page-header">' +
      '<div><p class="eyebrow">STUDENTHUB</p><h1>Notifications</h1>' +
      '<p>Stay up to date with your MedPath activity.</p></div>' +
      '<div class="notification-page-actions"><button class="secondary-button" id="mark-all-notifications-read" type="button"' +
        (unread ? '' : ' disabled') + '>✓ Mark All Read</button></div>' +
    '</div>' +
    '<div class="notification-summary-grid">' +
      '<div class="panel notification-summary-card"><span>All Notifications</span><strong>' + state.notifications.length + '</strong></div>' +
      '<div class="panel notification-summary-card"><span>Unread</span><strong>' + unread + '</strong></div>' +
      '<div class="panel notification-summary-card"><span>Latest</span><strong>' + (state.notifications.length ? escapeHtml(formatDate(state.notifications[0].created_at)) : '—') + '</strong></div>' +
    '</div>' +
    '<div class="panel notification-center-panel">' +
      '<div class="panel-header"><div><span class="panel-icon">🔔</span><h2>Notification Center</h2></div></div>' +
      '<div id="notification-page-list">' + renderNotificationCenterList() + '</div>' +
    '</div>' +
  '</section>';
}

function renderNotificationCenterList() {
  if (!state.notifications.length) {
    return '<div class="empty-state"><div class="empty-icon">🔔</div><h2>You\'re all caught up</h2><p>New MedPath activity will appear here.</p></div>';
  }
  return '<div class="notification-center-list">' + state.notifications.map((notification) =>
    '<article class="notification-center-item ' + (notification.read ? '' : 'unread') + '">' +
      '<div class="notification-center-icon">' + (notification.read ? '🔔' : '●') + '</div>' +
      '<div class="notification-center-content">' +
        '<div class="notification-center-title-row"><strong>' + escapeHtml(notification.title || 'Notification') + '</strong><time>' + escapeHtml(formatDateTime(notification.created_at)) + '</time></div>' +
        '<p>' + escapeHtml(notification.message || notification.body || '') + '</p>' +
        (notification.read ? '' : '<button class="text-button notification-read-button" type="button" data-notification-read="' + escapeHtml(notification.id) + '">Mark as read</button>') +
      '</div></article>'
  ).join('') + '</div>';
}

async function markAllNotificationsRead() {
  if (!supabaseClient || !state.user) return;
  const { error } = await supabaseClient.from('notifications').update({ read: true }).eq('user_id', state.user.id).eq('read', false);
  if (error) { showMessage(error.message || 'Unable to mark notifications as read.', 'error'); return; }
  await loadNotifications();
  const list = $('#notification-page-list');
  if (list) list.innerHTML = renderNotificationCenterList();
  const button = $('#mark-all-notifications-read');
  if (button) button.disabled = true;
  renderTopbarAfterNotificationChange();
  showMessage('All notifications marked as read.');
}

function renderTopbarAfterNotificationChange() {
  const badge = $('#notification-badge');
  const unread = state.notifications.filter((item) => !item.read).length;
  if (badge) { badge.textContent = unread; badge.classList.toggle('has-unread', unread > 0); }
}

async function hydrateNotificationsPage() {
  await loadNotifications();
  const container = $('#page-container');
  if (!container) return;
  container.innerHTML = renderNotificationPage();
  $('#mark-all-notifications-read')?.addEventListener('click', markAllNotificationsRead);
  document.querySelectorAll('[data-notification-read]').forEach((button) => {
    button.addEventListener('click', async () => {
      await markNotificationRead(button.dataset.notificationRead);
      const list = $('#notification-page-list');
      if (list) list.innerHTML = renderNotificationCenterList();
      const markAll = $('#mark-all-notifications-read');
      if (markAll) markAll.disabled = !state.notifications.some((item) => !item.read);
      renderTopbarAfterNotificationChange();
    });
  });
}
async function markNotificationRead(
  id
) {
  if (!supabaseClient) return;

  const {
    error
  } = await supabaseClient
    .from("notifications")
    .update({
      read: true
    })
    .eq("id", id)
    .eq(
      "user_id",
      state.user.id
    );

  if (error) {
    console.error(
      "Notification update error:",
      error
    );

    return;
  }

  await loadNotifications();

  const list =
    $("#notification-list");

  if (list) {
    list.innerHTML =
      renderNotifications();
  }
}


/* =========================================================
   PROFILE PAGE
   ========================================================= */

function renderProfile() {
  const profile = state.profile || {};
  const name = getDisplayName();
  const avatar = profile.avatar_url || "";
  const bio = profile.bio || "";

  return `
    <section class="page">
      <div class="page-header profile-page-header">
        <div>
          <p class="eyebrow">PROFILE</p>
          <h1>My Profile</h1>
          <p>Manage the information your classmates see.</p>
        </div>
      </div>

      <div class="profile-page-grid">
        <section class="panel profile-preview-panel">
          <div class="panel-header">
            <div>
              <span class="panel-icon">👤</span>
              <h2>Profile Preview</h2>
            </div>
          </div>

          <div class="profile-preview">
            <div class="profile-preview-avatar">
              ${avatar ? '<img src="' + escapeHtml(avatar) + '" alt="Profile picture" />' : escapeHtml(getInitials(name))}
            </div>
            <h2>${escapeHtml(name)}</h2>
            <p class="profile-preview-email">${escapeHtml(state.user?.email || "")}</p>
            <p class="profile-preview-role"><span class="role-badge ${state.isAdmin ? "admin" : "student"}">${state.isAdmin ? "🛡️ Administrator" : "🎓 Student"}</span></p>
            <div class="profile-preview-bio">
              ${bio ? escapeHtml(bio) : "Add a short bio so your classmates can get to know you."}
            </div>
          </div>
        </section>

        <section class="panel profile-edit-panel">
          <div class="panel-header">
            <div>
              <span class="panel-icon">✏️</span>
              <h2>Edit Profile</h2>
            </div>
          </div>

          <form id="profile-form" class="profile-form">
            <div class="profile-photo-editor">
              <div class="profile-form-avatar" id="profile-form-avatar">
                ${avatar ? '<img src="' + escapeHtml(avatar) + '" alt="Current profile picture" />' : escapeHtml(getInitials(name))}
              </div>
              <div>
                <strong>Profile picture</strong>
                <p>JPG, PNG, or WebP. Maximum 5 MB.</p>
                <label class="secondary-button profile-upload-button">
                  Choose Photo
                  <input id="profile-avatar" type="file" accept="image/jpeg,image/png,image/webp" hidden />
                </label>
              </div>
            </div>

            <label class="field-label" for="profile-display-name">Display name</label>
            <input id="profile-display-name" class="text-input" type="text" maxlength="80"
              value="${escapeHtml(profile.display_name || name)}"
              placeholder="How classmates should see you" required />

            <label class="field-label" for="profile-full-name">Full name</label>
            <input id="profile-full-name" class="text-input" type="text" maxlength="120"
              value="${escapeHtml(profile.full_name || state.user?.user_metadata?.full_name || name)}"
              placeholder="Your full name" />

            <label class="field-label" for="profile-bio">Bio</label>
            <textarea id="profile-bio" class="text-input profile-bio-input" maxlength="240" rows="4"
              placeholder="Tell your classmates a little about yourself...">${escapeHtml(bio)}</textarea>

            <div id="profile-message" class="form-error"></div>
            <button class="primary-button" type="submit">Save Profile</button>
          </form>
        </section>
      </div>
    </section>
  `;
}

async function hydrateProfile() {
  await loadProfile();
  const container = $("#page-container");
  if (!container) return;

  container.innerHTML = renderProfile();

  const avatarInput = $("#profile-avatar");
  avatarInput?.addEventListener("change", () => {
    const file = avatarInput.files?.[0];
    const preview = $("#profile-form-avatar");
    if (!file || !preview) return;

    if (!file.type.startsWith("image/")) {
      avatarInput.value = "";
      showMessage("Please choose an image file.", "error");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      avatarInput.value = "";
      showMessage("Profile pictures must be 5 MB or smaller.", "error");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      preview.innerHTML = '<img src="' + reader.result + '" alt="New profile picture preview" />';
    };
    reader.readAsDataURL(file);
  });

  $("#profile-form")?.addEventListener("submit", saveProfile);
}

async function saveProfile(event) {
  event.preventDefault();

  const displayName = $("#profile-display-name")?.value.trim();
  const fullName = $("#profile-full-name")?.value.trim();
  const bio = $("#profile-bio")?.value.trim() || "";
  const avatarInput = $("#profile-avatar");
  const message = $("#profile-message");
  const button = document.querySelector('#profile-form button[type="submit"]');

  if (message) {
    message.className = "form-error";
    message.textContent = "";
  }

  if (!displayName) {
    if (message) message.textContent = "Display name is required.";
    return;
  }

  if (!state.user || !supabaseClient) return;

  if (button) {
    button.disabled = true;
    button.textContent = "Saving...";
  }

  try {
    let avatarUrl = state.profile?.avatar_url || null;
    const file = avatarInput?.files?.[0];

    if (file) {
      const allowedAvatarTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
      if (!allowedAvatarTypes.has(file.type)) {
        throw new Error("Profile pictures must be JPG, PNG, or WEBP images.");
      }
      if (file.size > 5 * 1024 * 1024) {
        throw new Error("Profile pictures must be 5 MB or smaller.");
      }

      const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const safeExtension = ["jpg", "jpeg", "png", "webp"].includes(extension) ? extension : "jpg";
      const path = state.user.id + "/profile-" + Date.now() + "." + safeExtension;

      const { error: uploadError } = await supabaseClient.storage
        .from("avatars")
        .upload(path, file, {
          cacheControl: "3600",
          upsert: false,
          contentType: file.type
        });

      if (uploadError) throw uploadError;

      const { data: publicData } = supabaseClient.storage
        .from("avatars")
        .getPublicUrl(path);

      avatarUrl = publicData?.publicUrl || avatarUrl;
    }

    const profilePayload = {
      id: state.user.id,
      display_name: displayName,
      full_name: fullName || displayName,
      bio,
      avatar_url: avatarUrl
    };

    const { data, error } = await supabaseClient
      .from("profiles")
      .upsert(profilePayload, { onConflict: "id" })
      .select("*")
      .single();

    if (error) throw error;

    state.profile = data;

    await supabaseClient.auth.updateUser({
      data: {
        display_name: displayName,
        full_name: fullName || displayName
      }
    });

    showMessage("Profile saved successfully.");
    avatarInput.value = "";
    renderAppShell();
    await hydrateProfile();
  } catch (error) {
    console.error("Profile save error:", error);

    if (message) {
      message.className = "form-error";
      message.textContent = error?.message || "Unable to save your profile.";
    }
  } finally {
    const currentButton = document.querySelector('#profile-form button[type="submit"]');
    if (currentButton) {
      currentButton.disabled = false;
      currentButton.textContent = "Save Profile";
    }
  }
}

function renderSearch(){return '<section class="page"><div class="page-header"><p class="eyebrow">STUDENTHUB SEARCH</p><h1>Search</h1><p>Find classmates, messages, assignments, calendar events, chapters, and feed posts.</p></div><section class="panel search-panel"><div class="global-search-box"><span>🔎</span><input id="global-search-input" class="text-input" type="search" placeholder="Search MedPath..."/><button id="global-search-clear" class="secondary-button" type="button">Clear</button></div><div class="search-hint">Search is limited to information your account can access.</div></section><section id="search-results-panel">'+renderSearchResults()+'</section></section>';}
function renderSearchResults(){if(!state.searchQuery.trim())return '<section class="panel search-empty-state"><h2>Start searching</h2><p>Try a classmate, assignment, chapter, event, or message.</p></section>';if(!state.searchResults.length)return '<section class="panel search-empty-state"><h2>No results found</h2><p>Try a different keyword.</p></section>';return '<div class="search-result-summary"><strong>'+state.searchResults.length+'</strong> result(s)</div><div class="search-results-grid">'+state.searchResults.map(function(x){return '<button class="search-result-item" type="button" data-search-type="'+escapeHtml(x.type)+'" data-search-id="'+escapeHtml(x.id||'')+'"><span class="search-result-icon">'+escapeHtml(x.icon||'🔎')+'</span><span class="search-result-content"><strong>'+escapeHtml(x.title||'Result')+'</strong><small>'+escapeHtml(x.subtitle||'')+'</small><span>'+escapeHtml(x.preview||'')+'</span></span><span>›</span></button>';}).join('')+'</div>';}
function searchText(){return Array.from(arguments).filter(Boolean).join(' ').toLowerCase();}
async function loadSearchClassmates(){if(!supabaseClient||!state.user)return [];const r=await supabaseClient.from('profiles').select('id,display_name,full_name,bio').neq('id',state.user.id).limit(100);if(r.error)return [];return r.data||[];}
async function buildSearchResults(q){q=q.trim().toLowerCase();if(!q)return [];const people=await loadSearchClassmates();const r=[];people.forEach(function(x){if(searchText(x.display_name,x.full_name,x.bio).includes(q))r.push({type:'classmate',id:x.id,title:x.display_name||x.full_name||'Classmate',subtitle:'CNA Classmate',preview:x.bio||'Start a private message.',icon:'👤'});});state.assignments.forEach(function(x){if(searchText(x.title,x.description,x.status).includes(q))r.push({type:'assignment',id:x.id,title:x.title,subtitle:'Due '+formatDate(x.due_date),preview:x.description||'',icon:'📝'});});state.calendarEvents.forEach(function(x){if(searchText(x.title,x.description,x.location,x.event_type).includes(q))r.push({type:'calendar',id:x.id,title:x.title,subtitle:formatDate(x.start_time||x.event_date),preview:x.description||x.location||'',icon:'📅'});});state.chapters.forEach(function(x){if(searchText(x.title,x.name,x.chapter_title,x.description,x.chapter_number).includes(q))r.push({type:'chapter',id:x.id,title:x.title||x.name||('Chapter '+(x.chapter_number||'')),subtitle:'Chapter '+(x.chapter_number||''),preview:x.description||'',icon:'📖'});});state.feedPosts.forEach(function(x){if(searchText(x.title,x.content,x.body,x.message).includes(q))r.push({type:'feed',id:x.id,title:x.title||'Main Feed Post',subtitle:formatDateTime(x.created_at),preview:x.content||x.body||x.message||'',icon:'📰'});});state.careMessages.forEach(function(x){if(searchText(x.content,x.message).includes(q))r.push({type:'message',id:x.id,title:'The Care Team',subtitle:formatDateTime(x.created_at),preview:x.content||x.message||'',icon:'💬'});});return r.slice(0,100);}
async function hydrateSearch(){const container=$('#page-container');if(!container)return;container.innerHTML=renderSearch();const input=$('#global-search-input');input?.focus();const run=async function(){state.searchQuery=input?.value||'';const p=$('#search-results-panel');if(!p)return;if(!state.searchQuery.trim()){state.searchResults=[];p.innerHTML=renderSearchResults();return;}p.innerHTML='<section class="panel search-loading"><p>Searching MedPath...</p></section>';state.searchResults=await buildSearchResults(state.searchQuery);p.innerHTML=renderSearchResults();attachSearchResultEvents();};input?.addEventListener('input',run);$('#global-search-clear')?.addEventListener('click',function(){if(input)input.value='';state.searchQuery='';state.searchResults=[];input?.focus();const p=$('#search-results-panel');if(p)p.innerHTML=renderSearchResults();});}
function attachSearchResultEvents(){document.querySelectorAll('[data-search-type]').forEach(function(b){b.addEventListener('click',async function(){const t=b.dataset.searchType,id=b.dataset.searchId;if(t==='classmate')await startDirectMessage(id);else if(t==='assignment')await navigate('assignments');else if(t==='calendar')await navigate('calendar');else if(t==='feed')await navigate('home');else if(t==='chapter')await navigate('chapter-tracker');else await navigate('care-team');});});}

/* =========================================================
   ACCOUNT & SETTINGS
   ========================================================= */

function renderAccount() {
  const notifications = state.notificationPreferences || {
    messages: true,
    feed_activity: true,
    calendar: true,
    study_reminders: true,
    academic_updates: true
  };

  const privacy = state.privacySettings || {
    show_online_status: true,
    allow_messages: true,
    show_profile_picture: true
  };

  return `
    <section class="page">
      <div class="page-header">
        <p class="eyebrow">ACCOUNT</p>
        <h1>Account & Settings</h1>
        <p>Manage your profile, security, notifications, privacy, and MedPath preferences.</p>
      </div>

      <div class="settings-grid">

        <section class="panel settings-panel">
          <div class="panel-header">
            <div>
              <span class="panel-icon">👤</span>
              <h2>Account</h2>
            </div>
          </div>

          <div class="settings-section">
            <div class="settings-account-card">
              <div class="large-avatar">
                ${state.profile?.avatar_url
                  ? '<img src="' + escapeHtml(state.profile.avatar_url) + '" alt="" />'
                  : escapeHtml(getInitials(getDisplayName()))}
              </div>
              <div>
                <strong>${escapeHtml(getDisplayName())}</strong>
                <span>${escapeHtml(state.user?.email || "")}</span>
              </div>
            </div>

            <div class="settings-actions">
              <button class="secondary-button" data-settings-action="profile">👤 Edit Profile</button>
              <button class="secondary-button" data-settings-action="export">📦 Export My Data</button>
              <button class="danger-button" data-settings-action="signout">🚪 Sign Out</button>
            </div>
          </div>
        </section>

        <section class="panel settings-panel">
          <div class="panel-header">
            <div>
              <span class="panel-icon">🔐</span>
              <h2>Password & Security</h2>
            </div>
          </div>

          <form id="settings-password-form" class="settings-form">
            <label class="field-label">New password</label>
            <input id="settings-new-password" class="text-input" type="password" minlength="6" autocomplete="new-password" placeholder="At least 6 characters" required />

            <label class="field-label">Confirm new password</label>
            <input id="settings-confirm-password" class="text-input" type="password" minlength="6" autocomplete="new-password" placeholder="Re-enter your password" required />

            <div id="settings-password-message" class="form-error"></div>

            <button class="primary-button small-button" type="submit">Update Password</button>
          </form>
        </section>

        <section class="panel settings-panel">
          <div class="panel-header">
            <div>
              <span class="panel-icon">🔔</span>
              <h2>Notification Settings</h2>
            </div>
          </div>

          <div class="settings-toggle-list">
            ${renderSettingToggle("messages", "Messages", "Private message notifications", notifications.messages)}
            ${renderSettingToggle("feed_activity", "Feed activity", "Updates from the Main Feed", notifications.feed_activity)}
            ${renderSettingToggle("calendar", "Calendar", "Class and calendar reminders", notifications.calendar)}
            ${renderSettingToggle("study_reminders", "Study reminders", "Study and learning reminders", notifications.study_reminders)}
            ${renderSettingToggle("academic_updates", "Academic updates", "Grades and academic updates", notifications.academic_updates)}
          </div>
        </section>

        <section class="panel settings-panel">
          <div class="panel-header">
            <div>
              <span class="panel-icon">🛡️</span>
              <h2>Privacy</h2>
            </div>
          </div>

          <div class="settings-toggle-list">
            ${renderSettingToggle("show_online_status", "Online status", "Let classmates see when you're online or idle", privacy.show_online_status, "privacy")}
            ${renderSettingToggle("allow_messages", "Private messages", "Allow classmates to start one-on-one conversations with you", privacy.allow_messages, "privacy")}
            ${renderSettingToggle("show_profile_picture", "Profile picture", "Show your profile picture to classmates", privacy.show_profile_picture, "privacy")}
          </div>
        </section>

        <section class="panel settings-panel">
          <div class="panel-header">
            <div>
              <span class="panel-icon">🎨</span>
              <h2>Appearance</h2>
            </div>
          </div>

          <div class="appearance-setting">
            <div>
              <strong>Theme</strong>
              <span>Choose how MedPath looks on this device.</span>
            </div>
            <button class="secondary-button" id="settings-theme-button" type="button">
              ${document.documentElement.dataset.theme === "light" ? "☀️ Light" : "🌙 Dark"}
            </button>
          </div>
        </section>

      </div>
    </section>
  `;
}

function renderSettingToggle(key, title, description, enabled, group = "notifications") {
  return `
    <label class="settings-toggle">
      <span>
        <strong>${escapeHtml(title)}</strong>
        <small>${escapeHtml(description)}</small>
      </span>
      <input
        type="checkbox"
        data-settings-toggle="${escapeHtml(key)}"
        data-settings-group="${escapeHtml(group)}"
        ${enabled ? "checked" : ""}
      />
      <span class="settings-switch" aria-hidden="true"></span>
    </label>
  `;
}

async function hydrateAccount() {
  const container = $("#page-container");
  if (!container) return;

  container.innerHTML = renderAccount();

  document.querySelectorAll("[data-settings-action]").forEach((button) => {
    button.addEventListener("click", async () => {
      const action = button.dataset.settingsAction;

      if (action === "profile") {
        await navigate("profile");
      } else if (action === "export") {
        await exportMyData();
      } else if (action === "signout") {
        await signOut();
      }
    });
  });

  $("#settings-password-form")?.addEventListener("submit", handleSettingsPassword);

  document.querySelectorAll("[data-settings-toggle]").forEach((toggle) => {
    toggle.addEventListener("change", () => {
      saveSettingsToggle(toggle.dataset.settingsGroup, toggle.dataset.settingsToggle, toggle.checked);
    });
  });

  $("#settings-theme-button")?.addEventListener("click", () => {
    toggleTheme();
    hydrateAccount();
  });
}

async function handleSettingsPassword(event) {
  event.preventDefault();

  const password = $("#settings-new-password")?.value || "";
  const confirm = $("#settings-confirm-password")?.value || "";
  const message = $("#settings-password-message");
  const button = document.querySelector("#settings-password-form button[type=\"submit\"]");

  if (message) {
    message.className = "form-error";
    message.textContent = "";
  }

  if (password.length < 6) {
    if (message) message.textContent = "Password must be at least 6 characters.";
    return;
  }

  if (password !== confirm) {
    if (message) message.textContent = "Passwords do not match.";
    return;
  }

  if (button) {
    button.disabled = true;
    button.textContent = "Updating...";
  }

  try {
    await updatePassword(password);

    if (message) {
      message.className = "form-success";
      message.textContent = "Password updated successfully.";
    }

    $("#settings-new-password").value = "";
    $("#settings-confirm-password").value = "";
  } catch (error) {
    console.error("Settings password update error:", error);
    if (message) {
      message.className = "form-error";
      message.textContent = error?.message || "Unable to update your password.";
    }
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = "Update Password";
    }
  }
}

async function saveSettingsToggle(group, key, enabled) {
  if (!supabaseClient || !state.user) return;

  try {
    if (group === "privacy") {
      const next = {
        ...(state.privacySettings || {}),
        user_id: state.user.id,
        [key]: enabled
      };

      const { data, error } = await supabaseClient
        .from("privacy_settings")
        .upsert(next, { onConflict: "user_id" })
        .select("*")
        .single();

      if (error) throw error;
      state.privacySettings = data;
      if (key === "show_online_status") {
        await updatePresence(enabled ? (document.hidden ? "idle" : "online") : "offline");
      }
      state.publicPrivacySettings = {
        ...(state.publicPrivacySettings || {}),
        [String(state.user.id)]: {
          user_id: data.user_id,
          show_online_status: data.show_online_status,
          allow_messages: data.allow_messages,
          show_profile_picture: data.show_profile_picture
        }
      };
    } else {
      const next = {
        ...(state.notificationPreferences || {}),
        user_id: state.user.id,
        [key]: enabled
      };

      const { data, error } = await supabaseClient
        .from("notification_preferences")
        .upsert(next, { onConflict: "user_id" })
        .select("*")
        .single();

      if (error) throw error;
      state.notificationPreferences = data;
    }

    showMessage("Setting saved.");
  } catch (error) {
    console.error("Settings save error:", error);
    showMessage(error?.message || "Unable to save that setting.", "error");
  }
}

function buildExportData(overrides = {}) {
  return {
    exported_at: new Date().toISOString(),
    account: {
      id: state.user?.id || null,
      email: state.user?.email || null,
      created_at: state.user?.created_at || null
    },
    profile: state.profile || null,
    academic_summary: state.academicSummary || null,
    score_details: state.scoreDetails || [],
    chapters: state.chapters || [],
    assignments: state.assignments || [],
    calendar_events: state.calendarEvents || [],
    notifications: state.notifications || [],
    notification_preferences: state.notificationPreferences || null,
    privacy_settings: state.privacySettings || null,
    care_team_messages: overrides.care_team_messages ?? state.careMessages ?? [],
    pinned_messages: overrides.pinned_messages ?? state.pinnedMessages ?? [],
    message_reactions: overrides.message_reactions ?? state.messageReactions ?? [],
    conversations: state.conversations || []
  };
}

async function loadAllConversationDataForExport() {
  const conversationIds = [...new Set(
    (state.conversations || []).map((conversation) => conversation.id).filter(Boolean)
  )];
  if (!conversationIds.length) {
    return { care_team_messages: [], pinned_messages: [], message_reactions: [] };
  }

  const messagesResult = await supabaseClient
    .from("messages")
    .select("*")
    .in("conversation_id", conversationIds)
    .order("created_at", { ascending: true });
  if (messagesResult.error) throw messagesResult.error;

  const messages = messagesResult.data || [];
  const messageIds = [...new Set(messages.map((message) => message.id).filter(Boolean))];
  if (!messageIds.length) {
    return { care_team_messages: messages, pinned_messages: [], message_reactions: [] };
  }

  const [pinsResult, reactionsResult] = await Promise.all([
    supabaseClient.from("pinned_messages").select("*").in("message_id", messageIds),
    supabaseClient.from("message_reactions").select("*").in("message_id", messageIds)
  ]);
  const failed = [pinsResult, reactionsResult].find((result) => result.error);
  if (failed) throw failed.error;

  return {
    care_team_messages: messages,
    pinned_messages: pinsResult.data || [],
    message_reactions: reactionsResult.data || []
  };
}

async function exportMyData() {
  if (!state.user || !supabaseClient) return;

  try {
    showMessage("Preparing your data export...");

    // Load conversation membership first so the export can include all conversations,
    // not only whichever chat happened to be open on screen.
    await loadCareConversations();
    await Promise.allSettled([
      loadAcademicSummary(),
      loadScoreDetails(),
      loadChapters(),
      loadAssignments(),
      loadCalendarEvents(),
      loadNotifications(),
      loadSettings()
    ]);

    const conversationData = await loadAllConversationDataForExport();
    const blob = new Blob(
      [JSON.stringify(buildExportData(conversationData), null, 2)],
      { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `studenthub-data-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Give Safari and iOS browsers time to begin the download before releasing the blob URL.
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);

    showMessage("Your MedPath data export is ready.");
  } catch (error) {
    console.error("Data export error:", error);
    showMessage(error?.message || "Unable to export your data.", "error");
  }
}

async function handleAccountAction(action) {
  const menu = $("#account-menu");
  if (menu) menu.hidden = true;

  switch (action) {
    case "profile":
      await navigate("profile");
      break;
    case "details":
      await navigate("account");
      break;
    case "security":
      await navigate("account");
      break;
    case "privacy":
      await navigate("account");
      break;
    case "appearance":
      await navigate("account");
      break;
    case "export":
      await exportMyData();
      break;
    case "notifications":
      await navigate("account");
      break;
    case "signout":
      await signOut();
      break;
    default:
      break;
  }
}
/* =========================================================
   USER SETTINGS
   ========================================================= */

async function loadSettings() {
  if (!supabaseClient || !state.user) return;

  const [notificationResult, privacyResult, publicPrivacyResult] = await Promise.all([
    supabaseClient.from("notification_preferences").select("*").eq("user_id", state.user.id).maybeSingle(),
    supabaseClient.from("privacy_settings").select("*").eq("user_id", state.user.id).maybeSingle(),
    supabaseClient.from("privacy_settings").select("user_id,show_online_status,allow_messages,show_profile_picture")
  ]);

  state.notificationPreferences = notificationResult.data || null;
  state.privacySettings = privacyResult.data || null;

  if (publicPrivacyResult.error) {
    console.warn("Public privacy controls could not be loaded. Apply supabase/privacy_controls_visibility.sql to enable classmates' privacy preferences.", publicPrivacyResult.error);
  } else {
    state.publicPrivacySettings = Object.fromEntries(
      (publicPrivacyResult.data || []).map((item) => [String(item.user_id), item])
    );
  }
}

async function loadPublicPrivacySettings(userIds = []) {
  if (!supabaseClient || !Array.isArray(userIds) || !userIds.length) return state.publicPrivacySettings || {};
  const missing = [...new Set(userIds.map(String))].filter((id) => !state.publicPrivacySettings?.[id]);
  if (!missing.length) return state.publicPrivacySettings || {};

  const { data, error } = await supabaseClient
    .from("privacy_settings")
    .select("user_id,show_online_status,allow_messages,show_profile_picture")
    .in("user_id", missing);

  if (error) {
    console.warn("Unable to load classmates' privacy controls:", error);
    return state.publicPrivacySettings || {};
  }

  state.publicPrivacySettings = {
    ...(state.publicPrivacySettings || {}),
    ...Object.fromEntries((data || []).map((item) => [String(item.user_id), item]))
  };
  return state.publicPrivacySettings;
}

/* =========================================================
   SEARCH
   ========================================================= */

function globalSearch(query) {
  const search =
    query
      .trim()
      .toLowerCase();

  if (!search) return [];

  const results = [];

  state.chapters.forEach(
    (chapter) => {
      const text =
        `${chapter.chapter_number} ${chapter.title}`
          .toLowerCase();

      if (
        text.includes(search)
      ) {
        results.push({
          type: "Chapter",
          title:
            `Chapter ${chapter.chapter_number}`,
          description:
            chapter.title,
          page:
            "chapter-tracker"
        });
      }
    }
  );

  state.feedPosts.forEach(
    (post) => {
      if (
        String(
          post.content || ""
        )
          .toLowerCase()
          .includes(search)
      ) {
        results.push({
          type: "Feed",
          title:
            "Main Feed Post",
          description:
            post.content,
          page:
            "home"
        });
      }
    }
  );

  state.flashcardDecks.forEach(
    (deck) => {
      if (
        `${deck.title} ${
          deck.description || ""
        }`
          .toLowerCase()
          .includes(search)
      ) {
        results.push({
          type:
            "Flashcards",
          title:
            deck.title,
          description:
            deck.description ||
            "Flashcard deck",
          page:
            "flashcards"
        });
      }
    }
  );

  state.quizSets.forEach(
    (quiz) => {
      if (
        `${quiz.title} ${
          quiz.description || ""
        }`
          .toLowerCase()
          .includes(search)
      ) {
        results.push({
          type:
            "Quiz",
          title:
            quiz.title,
          description:
            quiz.description ||
            "Practice quiz",
          page:
            "quiz-maker"
        });
      }
    }
  );

  return results.slice(
    0,
    20
  );
}

/* =========================================================
   PLACEHOLDER FALLBACK
   ========================================================= */

function renderPlaceholderPage(
  icon,
  title,
  description
) {
  return `
    <section class="page">

      <div class="page-header">

        <div>

          <p class="eyebrow">
            STUDENTHUB
          </p>

          <h1>
            ${escapeHtml(title)}
          </h1>

          <p>
            ${escapeHtml(
              description
            )}
          </p>

        </div>

      </div>

      <div class="panel feature-placeholder">

        <div class="feature-placeholder-icon">
          ${icon}
        </div>

        <h2>
          ${escapeHtml(title)}
        </h2>

        <p>
          This area is ready for MedPath.
        </p>

      </div>

    </section>
  `;
}

/* =========================================================
   AUTH STATE LISTENER
   ========================================================= */

function setupAuthListener() {
  if (!supabaseClient) return;

  supabaseClient.auth.onAuthStateChange(
    async (event, session) => {

      if (session?.user) {
        state.user =
          session.user;

        if (event === "PASSWORD_RECOVERY") {
          renderResetPassword();
          return;
        }

        if (
          event ===
          "SIGNED_IN" &&
          !state.authStarting
        ) {
          await startAuthenticatedApp();
        }

        await setupCareRealtime();

        return;
      }

      if (
        event ===
        "SIGNED_OUT"
      ) {
        if (careRealtimeChannel) {
          supabaseClient.removeChannel(careRealtimeChannel);
          careRealtimeChannel = null;
        }

        if (careRealtimeRefreshTimer) {
          clearTimeout(careRealtimeRefreshTimer);
          careRealtimeRefreshTimer = null;
        }

        resetState();
        renderLogin();
      }

    }
  );
}

/* =========================================================
   AUTHENTICATED START
   ========================================================= */

async function startAuthenticatedApp() {
  if (state.authStarting)
    return;

  state.authStarting =
    true;

  try {
    showLoading(
      "Loading your MedPath..."
    );

    state.user =
      await getCurrentUser();

    if (!state.user) {
      renderLogin();
      return;
    }

    await Promise.all([
      loadProfile(),
      loadClasses(),
      loadChapters(),
      loadSettings(),
      loadAdminStatus()
    ]);

    if (state.accountSuspended) {
      await supabaseClient.auth.signOut();
      resetState();
      renderLogin();
      return;
    }

    await updatePresence(
      "online"
    );

    startPresenceLifecycle();

    state.currentPage =
      "home";

    renderAppShell();

    await hydrateHome();

    state.initialized =
      true;
  } catch (error) {
    console.error(
      "Authenticated startup error:",
      error
    );

    showBootError(error);
  } finally {
    state.authStarting =
      false;
  }
}

/* =========================================================
   APPLICATION STARTUP
   ========================================================= */

async function startApp() {
  try {
    showLoading();

    initializeSupabase();

    setupAuthListener();

    const user =
      await getCurrentUser();

    if (!user) {
      renderLogin();
      return;
    }

    state.user =
      user;

    await startAuthenticatedApp();

  } catch (error) {
    console.error(
      "MedPath startup error:",
      error
    );

    showBootError(error);
  }
}

/* =========================================================
   PRESENCE LIFECYCLE
   ========================================================= */

function markPresenceActivity() {
  if (!state.user) return;
  lastPresenceActivity = Date.now();
  if (!document.hidden) updatePresence("online");
}

function startPresenceLifecycle() {
  if (presenceHeartbeat) clearInterval(presenceHeartbeat);
  if (presenceIdleTimer) clearInterval(presenceIdleTimer);
  if (activeUsersRefreshTimer) clearInterval(activeUsersRefreshTimer);

  activeUsersRefreshTimer = setInterval(async () => {
    if (!state.user) return;

    await loadActiveUsers();

    const activeUsersContainer = $("#active-users");
    if (activeUsersContainer) {
      activeUsersContainer.innerHTML = renderActiveUsers();
    }
  }, 15000);

  lastPresenceActivity = Date.now();
  updatePresence(document.hidden ? "idle" : "online");

  presenceHeartbeat = setInterval(() => {
    if (!state.user) return;
    const inactiveFor = Date.now() - lastPresenceActivity;
    updatePresence(
      document.hidden || inactiveFor >= PRESENCE_IDLE_MS
        ? "idle"
        : "online"
    );
  }, PRESENCE_HEARTBEAT_MS);

  presenceIdleTimer = setInterval(() => {
    if (!state.user || document.hidden) return;
    if (Date.now() - lastPresenceActivity >= PRESENCE_IDLE_MS) {
      updatePresence("idle");
    }
  }, 30 * 1000);
}

["click", "keydown", "touchstart", "scroll"].forEach((eventName) => {
  document.addEventListener(eventName, markPresenceActivity, { passive: true });
});

document.addEventListener(
  "visibilitychange",
  () => {
    if (!state.user) return;
    lastPresenceActivity = Date.now();
    updatePresence(document.hidden ? "idle" : "online");
  }
);

window.addEventListener(
  "beforeunload",
  () => {
    if (state.user) updatePresence("offline");
    if (presenceHeartbeat) clearInterval(presenceHeartbeat);
    if (presenceIdleTimer) clearInterval(presenceIdleTimer);
    if (activeUsersRefreshTimer) clearInterval(activeUsersRefreshTimer);
  }
);

/* =========================================================
   GLOBAL ERROR HANDLING
   ========================================================= */

window.addEventListener(
  "error",
  (event) => {
    console.error(
      "MedPath runtime error:",
      event.error ||
      event.message
    );
  }
);

window.addEventListener(
  "unhandledrejection",
  (event) => {
    console.error(
      "MedPath unhandled promise rejection:",
      event.reason
    );
  }
);

function toggleTheme() {
  const currentTheme = document.documentElement.dataset.theme === "light" ? "light" : "dark";
  const nextTheme = currentTheme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = nextTheme;
  try {
    localStorage.setItem("studenthub-theme", nextTheme);
  } catch (error) {
    console.warn("MedPath could not save the theme preference:", error);
  }
  return nextTheme;
}

/* =========================================================
   THEME RESTORE
   ========================================================= */

(function restoreTheme() {
  let savedTheme = "dark";
  try {
    const storedTheme = localStorage.getItem("studenthub-theme");
    if (storedTheme === "light" || storedTheme === "dark") savedTheme = storedTheme;
  } catch (error) {
    console.warn("MedPath could not restore the theme preference:", error);
  }
  document.documentElement.dataset.theme = savedTheme;
})();

/* =========================================================
   DOM READY
   ========================================================= */

if (
  document.readyState ===
  "loading"
) {
  document.addEventListener(
    "DOMContentLoaded",
    startApp
  );
} else {
  startApp();
}