# StudentHub Platform Foundation

**Status:** Architecture baseline — December 2026  
**Product:** StudentHub, an education-first healthcare learning platform  
**Current application:** Existing Supabase-powered CNA class portal being expanded into a multi-profession platform.

This document is the implementation contract for the next development phases. It describes the target architecture; it does not claim that planned tables, permissions, dashboards, or workflows already exist.

## 1. Product principles

1. **Education first.** Courses, lessons, practice, assessment, and measurable learning progress are the center of the product.
2. **One platform, many pathways.** Healthcare professions share a common learning engine while retaining profession-specific content and terminology.
3. **Account role is not profession.** A person's participation role and their healthcare field are separate data points.
4. **Authorization is server-enforced.** UI visibility is never a security boundary. Supabase Row Level Security (RLS), trusted membership records, and carefully scoped server functions enforce access.
5. **Keep the current CNA experience working.** Existing classes, chapters, scores, and student workflows remain the first supported program while the generalized course model is introduced.
6. **Be honest about credentials.** A course completion is not a professional license, certification, or accredited continuing-education credit. Accreditation and CE claims require confirmed approvals and records.
7. **Protect learner and organizational data.** Collect only what is needed, keep private progress private by default, and never use StudentHub as a patient medical-record system.

## 2. Account and identity model

### Account roles

The current signup options are:

| Key | Display name | Intended workspace |
| --- | --- | --- |
| `student` | Student / Trainee | Learning and exam preparation |
| `professional` | Working Healthcare Professional | Professional learning and refreshers |
| `educator` | Educator | Course and learner management |
| `clinical_instructor` | Clinical Instructor | Clinical teaching and competency review |
| `school_admin` | School Administrator | School-scoped program operations |
| `organization` | Healthcare Organization | Organization-scoped workforce learning |

The signup flow currently stores `account_type` and `profession` in Supabase Auth user metadata. This is onboarding information, not an authorization grant. Metadata controlled by a user must never be used to grant school, organization, educator, or platform-administrator privileges.

### Profession directory

Profession is a learning pathway attribute, not an account role or permission. Initial directory categories:

- Nursing: CNA / Nursing Assistant, LPN / LVN, RN, APRN
- Emergency Medical Services: EMT, Advanced EMT, Paramedic
- Patient care and allied health: Medical Assistant, Patient Care Technician, Phlebotomy
- Diagnostics: Radiology / Medical Imaging, Laboratory / Clinical Laboratory
- Therapy: Respiratory Therapy, Physical Therapy, Occupational Therapy, Therapy / Rehabilitation
- Medication and pharmacy: Medication Aide / Med Tech, Pharmacy
- Additional pathways: Surgical Technology, Dental Assisting, Other Healthcare Field, Exploring Healthcare

The data model should allow a person to have more than one profession or specialty over time. Do not make profession a unique constraint on a user.

### Profile completion

The eventual normalized profile should contain:
- Auth user ID as its primary key and foreign key to `auth.users`
- Display name and optional profile details
- Preferred account role for workspace personalization
- Primary profession and optional specialties
- Learning goals and preferred learning format
- Accessibility and theme preferences
- Created/updated timestamps

Profile data is descriptive. Trusted memberships and permissions live separately.

## 3. Target learning-domain model

Use normalized, reusable learning entities rather than building separate course systems for every profession.

| Entity | Purpose | Important relationships |
| --- | --- | --- |
| `professions` | Controlled profession directory | Referenced by pathways and courses |
| `specialties` | Optional focused learning areas | Belongs to a profession |
| `programs` | Larger profession or goal pathway | Contains courses |
| `courses` | Structured learning experience | Belongs to a program; has modules |
| `modules` | Course sections | Contains lessons |
| `lessons` | Reusable learning units | Text, video, interactive, or downloadable |
| `assessments` | Quizzes, exams, and knowledge checks | Belongs to a course or module |
| `assessment_questions` | Versioned question bank items | Belongs to an assessment or question bank |
| `assessment_attempts` | Learner submissions and scores | Belongs to a learner and assessment |
| `enrollments` | Learner participation | Links learner to course/program/cohort |
| `lesson_progress` | Completion and learning activity | Links learner to lesson and enrollment |
| `cohorts` | Educator-managed groups | Belongs to a school or organization |
| `cohort_memberships` | Learner/instructor participation | Links users to cohorts |
| `assignments` | Scheduled learning tasks | Links educator/cohort/learner to learning item |
| `completion_records` | Verifiable platform completion history | Links learner to course/program |
| `credential_records` | User-entered or verified credentials | Stores issuer, dates, status, verification source |
| `organizations` | Tenant boundary for schools and employers | Has trusted memberships |
| `organization_memberships` | Trusted organization access | Links user, organization, and scoped role |
| `audit_events` | Security-sensitive activity history | Actor, action, target, timestamp |

The existing CNA `classes`, `chapters`, `scores`, and `enrollments` remain intact during migration. Map or bridge them only after the current production schema and data have been inspected. Do not rename or drop legacy tables as part of an initial foundation change.

## 4. Authorization model

### Trusted permission sources

- Platform administrator: existing trusted admin authorization record, never a signup choice.
- School administrator: active membership in a specific school with an approved school-scoped role.
- Organization administrator: active membership in a specific organization with an approved organization-scoped role.
- Educator / clinical instructor: explicit assignment to a course, cohort, or clinical group.
- Learner: own account, own private progress, and content made available through published courses or enrollments.

### Permission matrix (target behavior)

| Capability | Learner | Professional | Educator | Clinical instructor | School admin | Organization admin |
| --- | --- | --- | --- | --- | --- | --- |
| Browse published learning | Yes | Yes | Yes | Yes | Yes | Yes |
| Manage own learning | Yes | Yes | Yes | Yes | Yes | Yes |
| View own private scores | Yes | Yes | Yes | Yes | Yes | Yes |
| Author courses | No by default | No by default | Assigned scope | Assigned scope | School scope if granted | Org scope if granted |
| Grade assigned learners | No | No | Assigned cohorts | Assigned clinical groups | Only if separately assigned | Only if separately assigned |
| Manage memberships | No | No | No | No | Own school only | Own organization only |
| View organization reports | No | No | Assigned cohort only | Assigned clinical group only | Own school only | Own organization only |
| Platform-wide administration | No | No | No | No | No | No |

The table describes the target authorization model, not permissions already implemented.

### Mandatory security rules

- Enable and test RLS on every table containing user, course, score, cohort, organization, or credential data.
- Derive organization access from trusted membership rows, never from user-editable metadata or a client-supplied organization ID alone.
- Scope educator access to explicit course/cohort assignments.
- Keep private learner scores and progress inaccessible to unrelated learners and organizations.
- Use server-side functions for privileged actions; never ship a Supabase service-role key to the browser.
- Add audit records for membership changes, role grants, grade changes, credential verification, and administrative actions.
- Test both allowed and denied access using separate test accounts and organizations.
- Do not expose patient-identifiable information or create patient-care charting workflows.

## 5. Application architecture

### Presentation layer
- Shared design tokens, components, icon library, and responsive shell.
- Role-aware navigation and dashboard composition.
- Profession-aware course discovery and learning recommendations.
- Accessible light and dark themes.

### Application/domain layer
- Account and profile services
- Profession and pathway directory
- Course catalog and enrollment services
- Lesson and progress services
- Assessment and grading services
- Clinical skills and evaluation services
- Credential and continuing-education records
- Educator, school, and organization workspaces
- Notification and audit services

### Data/security layer
- Supabase Auth for identity and sessions.
- Postgres for normalized learning and membership records.
- RLS for row-level access boundaries.
- Storage policies for uploaded course resources and profile assets.
- Edge/server functions for privileged workflows and trusted verification.
- Versioned SQL migrations and documented rollback/recovery steps.

Keep domain logic out of large UI-rendering functions where practical. New features should use small, named service functions and reusable render components rather than adding unrelated branches to one giant function.

## 6. Dashboard contract

Each workspace uses the same shell and design system but prioritizes different tasks:

- **Student:** continue learning, enrolled courses, assignments, practice, study plan, progress.
- **Professional:** professional learning, refreshers, credential reminders, saved learning, career development.
- **Educator:** assigned courses, cohorts, lesson authoring, assessments, grading queue, learner support.
- **Clinical Instructor:** assigned clinical groups, skills checkoffs, evaluation queue, attendance, feedback.
- **School Administrator:** school programs, approved staff memberships, enrollment overview, school-scoped reporting.
- **Healthcare Organization:** workforce learning assignments, team completion overview, credential status, organization-scoped reports.

A dashboard card may only navigate to a working feature or be clearly labeled as planned/unavailable. Do not create dead links or imply that a placeholder is a working workflow.

## 7. Delivery sequence and acceptance gates

### Foundation A — Architecture and safety
- [x] Record product principles, account/profession distinction, target domain model, and permission boundaries.
- [ ] Inventory live Supabase tables, columns, RLS policies, storage buckets, and current migration order.
- [ ] Establish a repeatable SQL migration and rollback review process.
- [ ] Add automated repository checks for syntax, assets, manifest, and service-worker shell.

**Gate:** no new privileged workspace is exposed until its data access is enforced and tested server-side.

### Foundation B — Identity and profile
- [ ] Normalize account role and profession into profile data while preserving Auth metadata compatibility.
- [ ] Add specialty and learning-goal preferences.
- [ ] Add profile completion and edit flows.
- [ ] Support multiple profession affiliations without conflating them with permissions.

**Gate:** existing sign-in, signup, password reset, profile, and CNA class workflows continue to work.

### Foundation C — Shared education engine
- [ ] Introduce versioned professions, programs, courses, modules, and lessons.
- [ ] Add enrollment and lesson-progress records.
- [ ] Build catalog search, filters, course details, and learner enrollment.
- [ ] Bridge the existing CNA program without losing class or grade history.

**Gate:** a learner can discover, enroll in, complete, and resume a published course with progress persisted in the database.

### Foundation D — Assessments and clinical learning
- [ ] Add reusable question banks, assessment versions, attempts, scoring, and feedback.
- [ ] Add skills checklists and instructor evaluation records.
- [ ] Provide simulation scenarios clearly labeled as educational practice.
- [ ] Track competency sign-off with the identity and scope of the evaluator.

**Gate:** attempts, scores, and evaluations are persisted, auditable, and visible only to authorized users.

### Foundation E — Educator, school, and organization workspaces
- [ ] Add cohorts, assignments, trusted memberships, and scoped role grants.
- [ ] Build educator and clinical-instructor tools.
- [ ] Build school and organization dashboards with tenant isolation.
- [ ] Add audit trails and scoped reporting.

**Gate:** cross-school and cross-organization access tests prove tenant isolation.

### Foundation F — Professional development and launch quality
- [ ] Add credential records and renewal reminders.
- [ ] Add CE activity tracking only with accurate approval/accreditation metadata.
- [ ] Add accessibility, mobile, performance, backup, and recovery checks.
- [ ] Complete signed-in browser testing and release checklist.

**Gate:** all critical security, data-integrity, and core user journeys pass before public launch.

## 8. Immediate next engineering tasks

1. Inspect the live Supabase schema and current RLS policies before drafting new migrations.
2. Add automated checks that catch missing app-shell assets and syntax errors before deployment.
3. Normalize profile onboarding without granting permissions from self-selected account metadata.
4. Build the shared role-aware dashboard shell only after trusted authorization sources are confirmed.
5. Preserve the CNA pathway as the first real course/program while generalized content entities are added.

## 9. Current implementation truth

The repository currently contains a Supabase-backed CNA class portal with authentication, profiles, classes/enrollments, chapters, scores, study tools, messaging, and an admin experience. The signup flow captures six account roles and a separate profession in Auth metadata. Course discovery and learning-related navigation are present as an early multi-profession foundation.

This repository has not yet been verified against the live Supabase schema in this work session. The target normalized entities, organization memberships, role-specific workspaces, clinical evaluation workflows, and new permission policies described above are planned architecture, not deployed functionality.
