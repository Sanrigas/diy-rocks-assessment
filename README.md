# DIY Rocks Technical Assessment

Full Stack Web Developer pre-employment tasks.

## Repository Structure

```
task-1/          Code Review & Refactoring
  REVIEW.md      Analysis of issues found in the original code
  *.js, *.html   Refactored production-ready versions

task-2/          Live Activity Feed (Full-Stack App)
  README.md      Design decisions and trade-off answers
  server.js      Node.js/Express backend
  public/        AngularJS frontend
```

## Task 1: Code Review & Refactoring

Reviewed the provided AngularJS service, controller, and template. Identified 14 issues covering async race conditions, missing error handling, type coercion bugs, performance problems, and UX gaps. Each issue is documented in [task-1/REVIEW.md](task-1/REVIEW.md) with an explanation of what is wrong, why it matters, and how to fix it. The refactored files are the corrected versions.

## Task 2: Live Activity Feed

A full-stack application with a Node.js/Express backend and an AngularJS frontend. Events are submitted via a form, stored in a priority-based buffer (max 50), and pushed to connected clients in real-time using Server-Sent Events.

### Setup

```bash
cd task-2
npm install
npm start
```

Then open `http://localhost:3000` in your browser.

Design decisions and trade-off answers are in [task-2/README.md](task-2/README.md).
