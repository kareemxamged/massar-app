# Massar

An exam platform for universities, in Arabic and English. It was my graduation project in Information Systems, 2025 to 2026, and I led the team. Live at **[massar.kareemamgad.com](https://massar.kareemamgad.com)**.

You can walk through it without an account: the first page has a student demo and a teacher demo, both on invented data.

[![The first page of Massar, with the two demo entries](.github/images/landing.webp)](https://massar.kareemamgad.com)

The code is here to be read. This page says what the project does, why it is built this way, and which files to open first.

## The three people who use it

**The student** sees the coming exams, takes them against a clock, marks a question to come back to, and later reads the result question by question with the teacher's notes.

**The teacher** builds an exam in steps, keeps a question bank for each course, uploads course material, and grades the answers that need a human eye. Questions can be multiple choice, true or false, essay or code.

**The admin** manages students and teachers, approves courses before they open, reads the log of who did what, and exports results to Excel.

## What we used, and why

| Tool | Why |
|---|---|
| React 18, TypeScript | Three kinds of users share many screens and data shapes. Types keep them in agreement. |
| Supabase (PostgreSQL) | Login, database, live notifications and file storage come from one service. |
| TanStack Query | Dashboards read the same lists again and again. It keeps them fresh without extra code on every page. |
| Zod and React Hook Form | An exam with a missing answer key is worse than no exam, so forms are checked before saving. |
| i18next | Arabic and English, with the layout turning to match. |

## Decisions worth asking me about

**The clock belongs to the exam, not to the page.** Remaining time is worked out from the moment the student started. Closing the tab or refreshing does not add a minute. When time runs out, the exam is handed in by itself.

**Every answer is saved when it is given.** If the connection drops at question 30, the first 29 are already in.

**AI writes questions, the teacher decides.** A teacher can turn course material into draft questions, then edit or drop them. The request goes to one AI service, and moves to another if the first does not answer.

**The demo never reaches the database.** It is the same app with the same screens, but every request is answered inside the browser from invented tables. Closing the tab clears them.

**The browser never holds the admin key.** Admin actions go to one server function. It reads the person's role from the database on every call, allows a short list of actions, and writes each decision in the log.

## Where to look in the code

- [`src/pages/student/ExamEngine/hooks/useExamEngine.ts`](src/pages/student/ExamEngine/hooks/useExamEngine.ts): the clock, saving and handing in.
- [`src/features/exam-creator`](src/features/exam-creator): building an exam step by step.
- [`src/shared/i18n`](src/shared/i18n): Arabic and English side by side.
- [`supabase/functions/admin-api`](supabase/functions/admin-api): the only door to admin actions, with its tests.
- [`src/demo`](src/demo): the small stand-in database behind the demo.

## Thanks

Supervised by Dr. Ibrahim El-Hasanuni, with Eng. Mohamed El-Salamoni.

Kareem Amged, [kareemamgad.com](https://kareemamgad.com), kareem@kareemamgad.com
