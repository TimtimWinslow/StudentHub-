# StudentHub Product Architecture

**Product direction:** Education-first healthcare learning platform  
**Audience:** Students, working healthcare professionals, educators, and healthcare organizations  
**Experience:** Premium Healthcare Academy design system; light and dark themes

## Product promise

StudentHub helps people across the healthcare workforce learn, practice, prepare for exams and credentials, and continue developing professionally. It is an education platform first. Community and career features may support learning, but they are not the product's primary organizing principle.

## Audience and account model

Account type and profession are separate concepts. A user's account type describes how they participate; profession describes the healthcare field or learning pathway they are connected to.

| Account type | Primary needs |
| --- | --- |
| Student / trainee | Courses, lessons, skills practice, assignments, exam preparation, progress |
| Working healthcare professional | Continuing education, refreshers, competency development, credential learning |
| Educator / instructor | Course authoring, cohorts, assignments, learner progress, assessments |
| Healthcare organization | Team learning, assigned training, organization-level reporting and administration |

Initial profession choices should cover CNA / nursing assistant, LPN / LVN, RN, APRN, EMT / paramedic, medical assistant, patient care technician, medication aide, phlebotomy, radiology / imaging, laboratory, therapy / rehabilitation, respiratory therapy, pharmacy, other healthcare fields, and people exploring healthcare.

## Core information architecture

1. **Learning Home** — personalized learning overview, continue learning, upcoming learning activities, recommendations, and progress.
2. **Course Catalog** — browse and search courses by profession, specialty, topic, level, format, and credential relevance.
3. **My Learning** — enrolled courses, saved content, assignments, lessons, and learning history.
4. **Assessments & Practice** — quizzes, exam preparation, flashcards, skills checklists, and knowledge checks.
5. **Credentials & Continuing Education** — credential goals, renewal learning, CE activity records, and completion certificates. Do not claim accreditation or CE approval unless formally established.
6. **Educator Workspace** — course and cohort management, assessment authoring, learner support, and progress reporting.
7. **Organization Workspace** — team enrollment, learning assignments, role-based access, and aggregate training reports.
8. **Profile & Preferences** — account type, profession, specialty, learning goals, accessibility, privacy, and theme.

## Personalization rules

- Keep one shared platform and one shared design system.
- Personalize the learning home, course recommendations, terminology, and learning pathways using account type, profession, specialty, and stated goals.
- Do not treat profession as a permission level. Authorization must be based on trusted server-side roles and organization membership.
- A user may hold more than one professional identity or be both an educator and a practicing professional; the data model should eventually support multiple affiliations.
- Users exploring healthcare should be able to select a general pathway without claiming a credential.

## Learning content model

The long-term content model should separate reusable learning content from cohort/class delivery:

- **Programs / pathways:** profession- or goal-based collections of courses.
- **Courses:** structured learning experiences with outcomes, prerequisites, and completion rules.
- **Modules / lessons:** reusable content units in text, video, interactive, or downloadable formats.
- **Assessments:** quizzes, question banks, practical skills checklists, and scored evaluations.
- **Enrollments:** user participation in a course, program, or educator-managed cohort.
- **Progress records:** lesson completion, assessment attempts, scores, and timestamps.
- **Credentials / completions:** verifiable course completion records, with approval/accreditation metadata only when confirmed.
- **Organizations / memberships:** organization ownership and membership, separate from a user's profession.

## Roles, privacy, and trust

- Authentication establishes identity; server-side authorization establishes what a user can access.
- Suggested platform roles: learner, educator, organization administrator, and platform administrator.
- Organization data must be tenant-isolated. Educators should only see learners in cohorts they are authorized to manage.
- Learner scores and personal progress remain private by default; sharing requires explicit permission or a clearly disclosed course/organization policy.
- Do not store patient-identifiable information or present StudentHub as a clinical record system.
- Educational content must be clearly distinguished from clinical guidance. Course ownership, review date, references, and version history should be supported as the platform matures.

## Current implementation boundary

The existing application is a working CNA-oriented class portal with Supabase authentication, profiles, classes/enrollments, chapters, scores, study tools, messages, and administration. This is a useful first learning program, not yet a complete multi-profession learning platform.

The current signup flow now captures account type and profession as Supabase auth user metadata. This is an onboarding foundation only. It does **not** yet create normalized profile columns, profession-specific course catalogs, educator/organization permissions, or new tenant security policies.

Existing CNA class, chapter, and gradebook features should remain available as one program experience while the broader course and profession model is designed. Avoid relabeling CNA-only features as universal capabilities until the underlying content and data model support them.

## Recommended delivery sequence

### Phase 1 — Foundation
- Normalize account type, profession, specialty, and learning goals into profile/onboarding data.
- Add a first-run profile completion flow and editable preferences.
- Establish server-side role and organization membership policies.
- Keep the current CNA program intact as the first supported learning pathway.

### Phase 2 — Education platform
- Introduce course, module, lesson, assessment, enrollment, and progress entities.
- Build the course catalog and personalized Learning Home.
- Make learning tools reusable across programs rather than tied to CNA chapter naming.

### Phase 3 — Educator and organization tools
- Add educator course authoring and cohort management.
- Add organization workspaces, team assignments, and aggregate reports.
- Implement tenant isolation and audit trails before exposing organization data.

### Phase 4 — Professional development
- Add credential learning paths, completion records, renewal reminders, and CE tracking.
- Integrate accredited CE providers only after approval and recordkeeping requirements are confirmed.

## Design system

- **Visual identity:** Healthcare Academy, premium and professional.
- **Palette:** deep navy foundations, teal interaction accents, clean white and soft neutral surfaces.
- **Themes:** light and dark, with accessible contrast in both.
- **Layout:** responsive, clear hierarchy, generous spacing, consistent cards and form controls.
- **Tone:** credible, calm, supportive, and inclusive of every healthcare discipline.
- **Navigation language:** learning-first terms such as Learning Home, Course Catalog, My Learning, Assessments, and Educator Workspace.


## December 2026 implementation update

The application now has a first education-first navigation and discovery layer: Course Catalog, My Learning, Assessments & Practice, and Credentials & Continuing Education. The catalog presents profession-aware pathway previews and links the existing CNA learning tools as the currently available pathway. Other professions are clearly labeled as previews until their course content is published. My Learning reflects the signed-in user's existing class records. The assessments hub links to existing quiz, flashcard, chapter, and gradebook tools. The credentials area is informational only; it does not claim accreditation, CE approval, or credential issuance.

This is a front-end foundation. A normalized multi-profession course database, enrollment/progress records for new pathways, educator/organization workspaces, and corresponding server-side permissions remain future implementation work.


## December 2026 brand and app identity update

The shared navigation now renders the custom SVG icon assigned to each route rather than decorative text glyphs. The icon set has been expanded for settings, help, sign-out, teams, educators, organizations, credentials, filters, and clinical themes. The HTML document now uses a full platform title and audience-inclusive metadata. The iOS home-screen icon points to the 180px PNG asset; the web app manifest declares dedicated 192px, 512px, and maskable 512px PNG app icons alongside the scalable SVG mark. The service-worker shell cache was advanced to v18.


## Account role expansion — December 2026

StudentHub account roles are distinct from healthcare professions. The signup role list includes:

- Student / Trainee
- Working Healthcare Professional
- Educator
- Clinical Instructor
- School Administrator
- Healthcare Organization

The selected account role and separately selected profession are stored in Supabase Auth user metadata as `account_type` and `profession`. The application displays the selected role in the account identity. Administrator access remains a separate authorization state and must never be granted merely by choosing School Administrator or any other signup role. Role-specific dashboards and permission enforcement are follow-on implementation work; UI labels alone do not grant access to protected data or administrative actions.
