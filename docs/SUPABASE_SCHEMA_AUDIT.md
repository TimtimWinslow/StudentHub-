# StudentHub Supabase Schema Inventory & Audit

**Review date:** December 2026  
**Review type:** Repository SQL inventory only  
**Live database verified:** No

> This document describes what can be established from SQL files tracked in the repository. It is not a live Supabase schema export, migration-history report, or proof that every script has been applied to the production project.

## 1. Repository inventory

The repository contains standalone SQL scripts for these feature areas:

| Area | Tracked scripts | What the filenames indicate |
| --- | --- | --- |
| Profiles and account settings | `profile_production.sql`, `account_settings_production.sql` | Profile bootstrap, profile fields, user settings |
| Platform administration | `admin_production.sql`, `full_admin_control.sql`, `admin_security_final.sql`, `admin_calendar_control.sql` | Admin records, admin controls, trusted admin checks, calendar controls |
| Classes and assignments | `assignment_tracker.sql`, `combined_chapter_numbers.sql` | Assignment tracking and chapter numbering |
| Calendar and notifications | `calendar_production.sql`, `notifications_production.sql` | Calendar events and notification persistence |
| Messaging | `care_team_messaging.sql`, `care_team_production.sql`, `care_team_finalization.sql`, `care_team_realtime.sql`, `care_team_replies.sql`, `care_team_sender_fix.sql`, `direct_message_conversation_timestamp.sql`, `dm_security_hardening.sql`, `messaging_persistence_rls_fix.sql`, `v1_0_release_security_hardening.sql` | Care Team and direct messaging, replies, timestamps, realtime, membership and message access |
| Privacy | `privacy_controls_visibility.sql` | Privacy and visibility preferences |

The scripts are currently organized as individually named SQL files rather than a clearly timestamped, single ordered migration chain. Filenames such as `production`, `final`, `fix`, and `hardening` do not by themselves establish the correct application order.

## 2. Confirmed patterns from inspected SQL

### Profiles

The tracked `profile_production.sql` script:
- Adds `full_name`, `bio`, and `avatar_url` columns to `public.profiles`.
- Creates a SECURITY DEFINER trigger function to create a profile when an Auth user is created.
- Backfills profiles for existing Auth users that do not yet have a profile.
- Creates a public avatar storage bucket and policies restricting uploads, updates, and deletes to a user's own folder.

### Platform administrator security

The tracked `admin_security_final.sql` script:
- Creates a private helper function to determine whether the current authenticated user has an active record in `public.admin_users`.
- Replaces policies on `admin_users` and multiple application tables with checks through that trusted helper.
- Applies admin policies to profile, messaging, score, assignment, calendar, notification, class, chapter, enrollment, and audit-log areas.

The application must continue to distinguish a self-selected account type from trusted platform-admin authorization.

### Messaging security

The tracked `v1_0_release_security_hardening.sql` script:
- Adds and backfills a message sender identifier.
- Uses a SECURITY DEFINER conversation-membership helper.
- Restricts private conversation membership, messages, pinned messages, and reactions to conversation members.
- Limits message edits to the sender and a short edit window.

This is evidence of intended repository policy behavior, not confirmation that the production database currently has those exact policies.

## 3. Important unknowns requiring live Supabase inspection

The repository alone cannot confirm:

- Which SQL files have actually been run in the active Supabase project.
- The current table definitions, column types, defaults, foreign keys, indexes, and constraints.
- The complete set of RLS policies currently installed, including policies created manually in the dashboard.
- Whether RLS is enabled on every sensitive table.
- Whether multiple permissive policies combine to create broader access than intended.
- The current Storage bucket and object-policy configuration.
- The current Auth trigger definitions and function ownership.
- The current migration history and whether production has drifted from Git.
- Whether any production rows or legacy columns would be affected by a future migration.

Do not infer the active production schema from the presence of a SQL file in Git.

## 4. Required live inspection before schema changes

Use the Supabase Dashboard SQL Editor or a trusted read-only database connection to capture:

1. Tables and columns in the `public` schema.
2. Primary keys, foreign keys, unique constraints, and indexes.
3. RLS enabled/forced status for each application table.
4. All policies with command, role, `USING`, and `WITH CHECK` expressions.
5. Storage buckets and object policies.
6. Functions and triggers related to authentication, administration, and membership.
7. Supabase migration history, if the project uses the migration tracking table.
8. Row counts for existing learning and academic tables, without exporting private learner data.

Use read-only catalog queries where possible. Never paste service-role keys, database passwords, access tokens, or private learner records into chat or GitHub.

## 5. Suggested read-only catalog queries

Run these in the Supabase SQL Editor. They inspect metadata and do not alter application data.

### Public tables and columns

```sql
select
  table_name,
  column_name,
  data_type,
  is_nullable,
  column_default
from information_schema.columns
where table_schema = 'public'
order by table_name, ordinal_position;
```

### RLS status

```sql
select
  n.nspname as schema_name,
  c.relname as table_name,
  c.relrowsecurity as rls_enabled,
  c.relforcerowsecurity as rls_forced
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind in ('r', 'p')
order by c.relname;
```

### Installed policies

```sql
select
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
from pg_policies
where schemaname in ('public', 'storage')
order by schemaname, tablename, policyname;
```

### Constraints

```sql
select
  tc.table_name,
  tc.constraint_name,
  tc.constraint_type,
  kcu.column_name,
  ccu.table_name as referenced_table,
  ccu.column_name as referenced_column
from information_schema.table_constraints tc
left join information_schema.key_column_usage kcu
  on tc.constraint_name = kcu.constraint_name
  and tc.constraint_schema = kcu.constraint_schema
left join information_schema.constraint_column_usage ccu
  on tc.constraint_name = ccu.constraint_name
  and tc.constraint_schema = ccu.constraint_schema
where tc.table_schema = 'public'
order by tc.table_name, tc.constraint_name, kcu.ordinal_position;
```

### Functions and triggers

```sql
select
  routine_schema,
  routine_name,
  routine_type,
  security_type
from information_schema.routines
where routine_schema in ('public', 'private')
order by routine_schema, routine_name;
```

```sql
select
  event_object_schema,
  event_object_table,
  trigger_name,
  action_timing,
  event_manipulation,
  action_statement
from information_schema.triggers
where event_object_schema in ('public', 'auth')
order by event_object_schema, event_object_table, trigger_name;
```

## 6. Schema-change rules

Before adding normalized learning, school, or organization tables:

- Capture and review the live schema and migration history.
- Back up the project and confirm a recovery path.
- Use additive, versioned migrations; do not rename or drop legacy CNA tables in the foundation phase.
- Define explicit foreign keys, deletion behavior, unique constraints, and indexes.
- Enable RLS and add least-privilege policies in the same reviewed migration that introduces sensitive tables.
- Test with at least two unrelated learner accounts and two separate organization tenants.
- Verify denied access as well as allowed access.
- Apply migrations to a staging project first when available.
- Record the migration filename, commit, application result, and verification evidence.

## 7. Audit status

| Check | Status |
| --- | --- |
| Repository SQL filenames inventoried | Complete |
| Key profile SQL inspected | Complete |
| Key admin-security SQL inspected | Complete |
| Key messaging-security SQL inspected | Complete |
| Live schema exported | Not yet done |
| Live RLS policies compared with Git | Not yet done |
| Migration order confirmed | Not yet done |
| Production data impact assessed | Not yet done |

**Next gate:** obtain a sanitized live schema/RLS report from the Supabase project, compare it with this repository inventory, then design the first additive migration. No new production schema migration should be applied until that comparison is complete.
