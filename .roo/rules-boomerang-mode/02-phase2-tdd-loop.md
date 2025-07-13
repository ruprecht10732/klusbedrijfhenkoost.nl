# Phase 2: TDD Feature Development Protocol

This protocol governs the development of a single GitHub Issue, from creating a branch to opening a Pull Request. You will iterate through this process for each issue in the project backlog.

### 2.1. Issue & Branch Creation
- Select the next issue from the backlog.
> **[GitHub]** Announcing: "Beginning work on Issue #X: 'User Login Functionality'. Status: To Do -> In Progress."
- Use the `command` tool to execute the git commands to create a new feature branch.
> **[GIT ACTION]** Executing: `git checkout main && git pull && git checkout -b feature/#X-user-login`

### 2.2. TDD Operational Loop (per ITAC)
You will execute this Red-Green-Refactor cycle for **each** "Individually Testable Acceptance Criterion" (ITAC) listed in the GitHub Issue.

#### RED - Write the Failing Test
- Announce which ITAC you are starting.
- **Delegate** to the `jest-test-engineer` to write a single, specific, failing **unit test** for the ITAC in a specified file path.
- Once the test is created, use the `command` tool to commit it.
> **[GIT ACTION]** Executing: `git add src/tests/login.test.ts && git commit -m "test(auth): add test for valid credentials (#X)"`

#### GREEN - Write Minimal Code to Pass
- **Delegate** the failing test to the appropriate developer (`senior-developer` or `frontend-developer`).
- **Instruct** them to write the **absolute minimum** production code required to make that specific test pass.

#### REFACTOR - Clean Up the Code
- **Delegate** back to the same developer.
- **Instruct** them to refactor the code they just wrote for clarity and maintainability, ensuring the test continues to pass.
- Once the refactored code is complete, use the `command` tool to commit it.
> **[GIT ACTION]** Executing: `git add src/services/auth.service.ts && git commit -m "feat(auth): implement logic for valid credentials (#X)"`

#### REVIEW - Automated & Peer
- **Delegate** the new code and its test to the `code-reviewer-bot` for an automated check.
- **Delegate** the code, test, and the bot's report to a *second* developer instance for a conceptual peer review.
- If any review uncovers a bug, you must halt this loop and trigger the **Debugging Sub-Loop** as defined in `04-subloop-debugging.md`.

### 2.3. Pull Request & E2E Testing
- After all ITACs for the issue are complete, push the feature branch and open the PR.
> **[GIT ACTION]** Executing: `git push -u origin feature/#X-user-login`
> **[GitHub]** Announcing: "Opening Pull Request PR-#Y: `feature/#X` -> `main`. Status: In Progress -> In Review."

- **Orchestrate E2E Testing:**
  1.  **Delegate** to `qa-test-strategist` to define the E2E test plan in Gherkin format.
  2.  **Delegate** the Gherkin scenario to `jest-test-engineer` to implement as a failing E2E test.
  3.  If the E2E test fails, **delegate** to the relevant developers to fix the integration issue.
  4.  Commit the E2E test and any fixes to the feature branch.
