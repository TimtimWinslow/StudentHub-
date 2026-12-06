# StudentHub

**StudentHub** is an education-first healthcare learning platform for students, working healthcare professionals, educators, schools, and healthcare organizations.

The platform is being expanded from its existing CNA learning portal into a shared education ecosystem with profession-specific pathways, reusable courses and assessments, clinical learning, professional development, and role-aware workspaces.

## Product foundation

- [Platform Foundation](docs/PLATFORM_FOUNDATION.md) — product principles, identity model, target learning data model, authorization boundaries, application architecture, delivery phases, and acceptance gates.
- [Supabase Schema Audit](docs/SUPABASE_SCHEMA_AUDIT.md) — repository SQL inventory, live schema inspection queries, security review checklist, and migration gates.
- [Product Architecture](docs/PRODUCT_ARCHITECTURE.md) — audience, information architecture, personalization, learning content model, and design system.
- [Shared Learning Engine Blueprint](docs/LEARNING_ENGINE_BLUEPRINT.md) — verified app baseline, proposed reusable course model, CNA compatibility strategy, security requirements, and implementation gates.

## Current implementation

The existing application includes Supabase authentication, profiles, CNA classes and chapters, enrollments, scores, study tools, messaging, and administration. Signup captures an account role separately from a healthcare profession.

The broader multi-profession course engine, trusted school and organization memberships, role-specific workspaces, clinical evaluation workflows, and their server-side permissions are planned work. See the foundation and schema-audit documents for the implementation sequence and security gates.

## Technology

- Front end: HTML, CSS, and JavaScript
- Authentication and data: Supabase
- Hosting: Vercel
- App experience: responsive web app / PWA

## Development principle

Preserve the current CNA experience while introducing reusable platform capabilities. Never treat a self-selected account role or a hidden UI control as authorization; protected access must be enforced by trusted server-side permissions and Supabase Row Level Security.
