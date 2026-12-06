# StudentHub Shared Learning Engine — Implementation Blueprint

**Status:** Design and repository audit only. No database objects or live records were changed.

## 1. Verified application baseline

The current `app.js` contains:

- `STUDENTHUB_PATHWAYS`: a static pathway directory. The nursing pathway is marked available; other profession groups are previews.
- `renderCourseCatalog()` and `attachCatalogEvents()`: render and filter the pathway directory. The available nursing action opens the existing chapter tracker.
- `renderMyLearning()`: displays `state.classes`, currently loaded from the legacy `enrollments` relation to `classes`.
- `loadClasses()`: selects the signed-in user's enrollments and joined class records.
- `loadChapters()`: loads the existing `chapters` table.
- `loadScoreDetails()` and `loadAcademicSummary()`: load existing academic score views.
- `getChaptersForClass()`: contains compatibility logic treating the existing chapter records as the CNA curriculum.

These are existing application behaviors, not assumptions about the live database beyond the queries visible in repository code.

## 2. Compatibility rules

1. Preserve the current `classes`, `enrollments`, `chapters`, score tables/views, chapter tracker, gradebook, and study tools.
2. Do not rename, drop, repurpose, or bulk-copy legacy tables as part of the first learning-engine release.
3. Do not assume every legacy class is a published catalog course.
4. Do not assume every chapter row has a reliable course/module foreign key; confirm actual columns and data first.
5. Keep legacy CNA progress and scores readable throughout any future bridge.
6. New catalog content must be explicitly published before learners can enroll.

## 3. Proposed normalized learning domain

The following are proposed logical entities, not existing tables and not executable migration instructions. Final names, columns, types, constraints, and relationships depend on the live schema inspection.

| Proposed entity | Purpose | Key relationships |
| --- | --- | --- |
| `learning_programs` | Profession and goal pathways such as CNA, EMT, RN, or exploring healthcare | Has many courses; tagged to a profession |
| `learning_courses` | Reusable course identity, description, level, outcomes, publication state | Belongs to a program; has versions/modules |
| `learning_course_versions` | Immutable or controlled revisions of course content | Belongs to a course; owns modules |
| `learning_modules` | Ordered course sections | Belongs to a course version; has lessons |
| `learning_lessons` | Reusable learning units and content metadata | Belongs to a module |
| `learning_enrollments` | A user's participation in a published course/version | Links auth user and course/version |
| `learning_lesson_progress` | Per-user completion and resume state | Links enrollment and lesson |
| `learning_assessments` | Assessment definitions and settings | Belongs to a course/module/lesson |
| `learning_questions` | Versioned question-bank items | Belongs to an assessment or question bank |
| `learning_attempts` | A learner's submitted assessment attempt | Links enrollment and assessment |
| `learning_completion_records` | Auditable completion history | Links user, enrollment, and completed course version |

### Content and publication fields to consider

- Stable UUID primary keys and explicit foreign keys.
- Slugs, titles, descriptions, profession tags, difficulty/level, estimated duration, and sort order.
- Draft/published/archived state, publication timestamp, content owner, reviewer, and review date.
- Course-version number and clear rules for whether existing enrollments stay on an older version.
- Lesson content type (text, video, interactive, downloadable) and safe storage references.
- Explicit completion requirements; do not infer completion from opening a lesson.

### Progress and assessment integrity

- Progress belongs to a specific enrollment and lesson version.
- Assessment attempts retain the assessment version and submitted answers needed for audit/review.
- Scores and completion state are calculated or validated in trusted server-side logic where appropriate.
- A learner can read their own private progress and results; other learners cannot.
- Course completion is not automatically a professional license, accredited CE credit, or credential.

## 4. Legacy CNA bridge strategy

The existing CNA experience remains the first supported learning pathway.

| Existing capability | Future relationship | Bridge rule |
| --- | --- | --- |
| `classes` | Candidate source for a course/program offering | Inspect actual rows and meaning before mapping |
| `enrollments` | Candidate source for learner enrollment | Preserve legacy enrollment IDs and history |
| `chapters` | Candidate source for modules or lessons | Inspect chapter content, numbering, and class/program metadata |
| Academic score views/tables | Legacy grade history; possible assessment-history link | Do not rewrite or reinterpret scores without a verified mapping |
| Chapter tracker and study tools | Existing CNA learner experience | Keep operational during transition |

The initial bridge should be additive and reversible. Prefer a documented mapping table or explicit legacy reference columns after schema review rather than destructive conversion.

## 5. Security and authorization requirements

- Enable and test RLS on every new user-linked table.
- Learners may read/update only their own enrollment and progress, subject to course publication and enrollment rules.
- Published course content may be readable to authenticated users according to product policy; drafts must be restricted to authorized content staff.
- Course authoring and publishing require trusted server-side grants, not self-selected `account_type` metadata.
- Educator access must be scoped to explicit course/cohort assignments.
- School and organization access must derive from trusted, active membership records.
- Never expose a service-role key in browser code.
- Test denied access as carefully as allowed access, including cross-user and cross-organization cases.

## 6. Implementation sequence

### Step A — Schema evidence
- [ ] Collect the six read-only Supabase query outputs.
- [ ] Compare live tables, columns, constraints, RLS policies, functions, and triggers with repository SQL.
- [ ] Confirm migration history and storage policies.
- [ ] Resolve naming conflicts, especially the existing `enrollments` and `classes` tables.

### Step B — Safe data model migration
- [ ] Draft an additive, versioned migration against verified live schema.
- [ ] Add indexes, constraints, RLS policies, and grants in the same reviewed migration.
- [ ] Test in a non-production environment and document rollback/recovery.
- [ ] Do not seed learner-visible content until publication and access rules pass.

### Step C — Course catalog
- [ ] Replace hard-coded pathway availability with database-backed published programs/courses.
- [ ] Add course detail pages and profession/topic filters.
- [ ] Keep preview pathways visibly marked until real content exists.
- [ ] Enroll learners only in published courses.

### Step D — Learning experience
- [ ] Add modules and lessons with resume/complete behavior.
- [ ] Persist per-enrollment lesson progress.
- [ ] Add assessments and versioned attempts.
- [ ] Bridge the existing CNA course only after verified mapping and regression tests.

## 7. Acceptance gates

- Existing CNA sign-in, class enrollment, chapter tracker, gradebook, and score history continue to work.
- A learner can browse published courses, enroll, open lessons, resume progress, and see completion persisted.
- Draft/unpublished courses are not visible to ordinary learners.
- Cross-user progress and assessment data access is denied.
- Account metadata choices never grant educator, school, organization, or platform administration.
- No accreditation, CE approval, or professional credential is claimed without verified authorization.

## 8. Current limitation

The six SQL statements executing without errors confirms that the inspection queries ran. It does not reveal their result contents or prove the database is correctly secured. The live Supabase schema and policy state remain unverified until the result sets are reviewed.
