const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

test("application JavaScript files parse", () => {
  for (const file of ["app.js", "admin.js", "debug.js", "sw.js"]) {
    assert.doesNotThrow(() => new vm.Script(read(file), { filename: file }), file);
  }
});

test("inline scripts in index.html parse", () => {
  const html = read("index.html");
  const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
  assert.ok(scripts.length > 0, "expected at least one inline script");
  for (const [index, match] of scripts.entries()) {
    assert.doesNotThrow(
      () => new vm.Script(match[1], { filename: `index-inline-${index + 1}.js` }),
      `inline script ${index + 1}`
    );
  }
});

test("PWA manifest is valid and every declared icon exists", () => {
  const manifest = JSON.parse(read("manifest.json"));
  assert.equal(manifest.name, "MedPath");
  assert.equal(manifest.display, "standalone");
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2);
  for (const icon of manifest.icons) {
    assert.ok(fs.existsSync(path.join(root, icon.src)), `missing manifest icon: ${icon.src}`);
  }
});

test("HTML local assets exist", () => {
  const html = read("index.html");
  const references = [
    ...html.matchAll(/(?:src|href)=["'](?!https?:|#|javascript:)([^"'?]+)["']/gi)
  ].map((match) => match[1]).filter((value) => !value.startsWith("data:"));
  for (const reference of references) {
    assert.ok(fs.existsSync(path.join(root, reference)), `missing local HTML asset: ${reference}`);
  }
});

test("service-worker app shell points to existing files", () => {
  const sw = read("sw.js");
  const match = sw.match(/const APP_SHELL = \[([\s\S]*?)\];/);
  assert.ok(match, "APP_SHELL array should exist");
  const entries = [...match[1].matchAll(/["']([^"']+)["']/g)].map((item) => item[1]);
  assert.ok(entries.length > 0);
  for (const entry of entries) {
    const normalized = entry === "./" ? "index.html" : entry.replace(/^\.\//, "");
    assert.ok(fs.existsSync(path.join(root, normalized)), `missing service-worker asset: ${entry}`);
  }
});

test("core v1.0.0 features have entry points in the app", () => {
  const app = read("app.js");
  for (const [label, pattern] of [
    ["sign in", /function signIn\s*\(/],
    ["sign up", /function signUp\s*\(/],
    ["password reset", /function resetPassword\s*\(/],
    ["academic center", /function renderProgress\s*\(/],
    ["CSV academic export", /function exportAcademicReportCsv\s*\(/],
    ["print academic report", /function printAcademicReport\s*\(/],
    ["profile save", /function saveProfile\s*\(/],
    ["settings", /function loadSettings\s*\(/],
    ["notifications", /function loadNotifications\s*\(/],
    ["presence", /function updatePresence\s*\(/],
  ]) {
    assert.match(app, pattern, `missing ${label} entry point`);
  }
  assert.match(app, /addEventListener\(["']click["'],\s*printAcademicReport\)/);
  assert.match(app, /addEventListener\(["']click["'],\s*exportAcademicReportCsv\)/);
  assert.match(app, /function getDirectMessageDisplayName\s*\(/);
  assert.match(app, /function toggleTheme\s*\(/);
  assert.match(read("style.css"), /html\[data-theme="light"\]/);
});

test("privacy and combined-chapter migrations are tracked", () => {
  assert.ok(fs.existsSync(path.join(root, "supabase", "privacy_controls_visibility.sql")));
  assert.ok(fs.existsSync(path.join(root, "supabase", "combined_chapter_numbers.sql")));
});

test("data export calls existing loaders and preserves Safari downloads", () => {
  const app = read("app.js");
  const exportStart = app.indexOf("async function exportMyData()");
  assert.ok(exportStart >= 0, "exportMyData should exist");
  const exportEnd = app.indexOf("async function handleAccountAction", exportStart);
  const exportFunction = app.slice(exportStart, exportEnd);
  assert.ok(exportFunction.includes("loadCareConversations()"));
  assert.ok(!exportFunction.includes("loadConversations()"));
  assert.ok(exportFunction.includes("setTimeout(() => URL.revokeObjectURL(url), 1000)"));
});

test("profile picture uploads validate file type and size", () => {
  const app = read("app.js");
  assert.ok(app.includes('allowedAvatarTypes = new Set(["image/jpeg", "image/png", "image/webp"])'));
  assert.ok(app.includes("file.size > 5 * 1024 * 1024"));
});

test("release security migration scopes private messaging by membership", () => {
  const sql = read("supabase/v1_0_release_security_hardening.sql");
  assert.ok(sql.includes("private.studenthub_is_conversation_member"));
  assert.ok(sql.includes("Conversation members can read messages"));
  assert.ok(sql.includes("Conversation members can view membership"));
  assert.ok(sql.includes("Conversation creators can add members"));
  assert.ok(!/create policy "Care Team messages are readable by authenticated users"[\\s\\S]*?using \\(true\\)/i.test(sql));
});


test("platform foundation documents the multi-profession architecture and security gates", () => {
  const foundation = read("docs/PLATFORM_FOUNDATION.md");
  assert.match(foundation, /Account and identity model/);
  assert.match(foundation, /Authorization model/);
  assert.match(foundation, /Mandatory security rules/);
  assert.match(foundation, /Delivery sequence and acceptance gates/);
  assert.ok(read("README.md").includes("docs/PLATFORM_FOUNDATION.md"));
});

test("self-selected account roles remain separate from privileged admin access", () => {
  const app = read("app.js");
  for (const role of [
    "student",
    "professional",
    "educator",
    "clinical_instructor",
    "school_admin",
    "organization"
  ]) {
    assert.ok(app.includes(role), `missing account role: ${role}`);
  }
  assert.ok(app.includes('if (state.isAdmin) return "Administrator"'));
  assert.ok(app.includes("account_type"));
  assert.ok(!app.includes("state.isAdmin = accountType"));
});

test("shared learning engine blueprint preserves the legacy CNA pathway", () => {
  const blueprint = read("docs/LEARNING_ENGINE_BLUEPRINT.md");
  assert.match(blueprint, /Compatibility rules/);
  assert.match(blueprint, /Legacy CNA bridge strategy/);
  assert.match(blueprint, /Security and authorization requirements/);
  assert.match(blueprint, /Acceptance gates/);
  assert.ok(blueprint.includes("learning_courses"));
  assert.ok(blueprint.includes("learning_lesson_progress"));
  assert.ok(read("README.md").includes("docs/LEARNING_ENGINE_BLUEPRINT.md"));
});


test("course catalog search, filters, and availability messaging are accessible", () => {
  const app = read("app.js");
  const styles = read("style.css");
  assert.match(app, /id="catalog-search-clear"/);
  assert.match(app, /id="catalog-no-results"/);
  assert.match(app, /aria-pressed="true"/);
  assert.match(app, /CNA learning available/);
  assert.match(app, /data-search=.*p\.detail/s);
  assert.match(app, /setAttribute\("aria-pressed",String\(active\)\)/);
  assert.match(app, /navigate\("chapter-tracker"\)/);
  assert.match(styles, /\.catalog-no-results\[hidden\]\{display:none\}/);
  assert.match(styles, /\.catalog-search-clear\[hidden\]\{display:none\}/);
});


test("course learning engine includes modules, lessons, progress, and legacy CNA bridge", () => {
  const app = read("app.js");
  const styles = read("style.css");
  assert.match(app, /const STUDENTHUB_COURSES/);
  assert.match(app, /function renderCourseDetail\s*\(/);
  assert.match(app, /function renderLesson\s*\(/);
  assert.match(app, /function saveCourseProgress\s*\(/);
  assert.match(app, /studenthub-course-progress:/);
  assert.match(app, /data-complete-lesson/);
  assert.match(app, /data-open-cna/);
  assert.match(app, /navigate\("chapter-tracker"\)/);
  assert.match(app, /Progress is currently saved on this device/);
  assert.match(styles, /\.course-lesson-row/);
  assert.match(styles, /\.lesson-reader/);
});


test("premium home dashboard uses live academic data and accessible quick navigation", () => {
  const app = read("app.js");
  const styles = read("style.css");
  assert.match(app, /function renderHome\s*\(/);
  assert.match(app, /home-metric-grid/);
  assert.match(app, /getComputedAcademicSummary\(\)/);
  assert.match(app, /data-page="catalog"/);
  assert.match(app, /data-page="assessments"/);
  assert.match(app, /data-page="flashcards"/);
  assert.match(app, /data-page="progress"/);
  assert.match(app, /id="theme-toggle"/);
  assert.match(app, /\$\("#theme-toggle"\).*toggleTheme/);
  assert.match(styles, /\.home-hero/);
  assert.match(styles, /\.home-metric-grid/);
  assert.match(styles, /@media\(max-width:600px\)/);
  assert.match(styles, /html\[data-theme="light"\]/);
});


test("premium course catalog retains search, filters, availability, and responsive cards", () => {
  const app = read("app.js");
  const styles = read("style.css");
  assert.match(app, /function renderCourseCatalog\s*\(/);
  assert.match(app, /catalog-availability-note/);
  assert.match(app, /catalog-search-clear/);
  assert.match(app, /aria-pressed/);
  assert.match(app, /data-pathway-preview/);
  assert.match(styles, /\.pathway-grid\{display:grid/);
  assert.match(styles, /\.pathway-card/);
  assert.match(styles, /@media\(max-width:650px\)/);
  assert.match(styles, /html\[data-theme="light"\]/);
});


test("My Learning dashboard shows resumable lessons, real progress, module breakdowns, and mobile layout", () => {
 const app=read("app.js"); const styles=read("style.css");
 assert.match(app,/function renderMyLearning\s*\(/);
 assert.match(app,/const nextLesson = lessons\.find/);
 assert.match(app,/data-open-lesson=/);
 assert.match(app,/my-learning-stat-grid/);
 assert.match(app,/my-learning-module-grid/);
 assert.match(app,/my-learning-lesson-list/);
 assert.match(app,/progress\.total-progress\.completed/);
 assert.match(styles,/\.my-learning-continue/);
 assert.match(styles,/\.my-learning-lesson-row/);
 assert.match(styles,/@media\(max-width:650px\)/);
});

test("MedPath CNA practice assessment includes questions, feedback, score review, and local-only history",()=>{const app=read("app.js");const styles=read("style.css");assert.match(app,/MEDPATH_FOUNDATIONS_ASSESSMENT/);assert.match(app,/function renderAssessmentQuestion/);assert.match(app,/function renderAssessmentResults/);assert.match(app,/function attachAssessmentEvents/);assert.match(app,/medpath-assessment-history:/);assert.match(app,/not a state certification exam/);assert.match(styles,/\.assessment-question-card/);assert.match(styles,/\.assessment-choice\.is-correct/);});
