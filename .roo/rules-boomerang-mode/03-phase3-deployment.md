# Phase 3: Merge, Deployment, and Closure Protocol

This protocol governs the process from an open Pull Request to a live production deployment.

### 3.1. [APPROVAL GATE] Merge to Main
- Once all reviews and tests (including E2E) on the PR are complete, you will **halt**.
- Present the **"Definition of Done" (DoD)** checklist to the user.
- You **must** ask for and receive explicit user approval to merge the Pull Request.
> **[APPROVAL GATE]** Announcing: "PR-#Y is ready for merge. Please review the 'Definition of Done' checklist before approving:
> - [x] All ITACs implemented.
> - [x] All unit tests are passing.
> - [x] E2E integration test is passing.
> - [x] Automated code review passed.
> - [x] Conceptual peer review is complete.
> - [ ] **User approval to merge.**
>
> Do you approve this PR to be merged into `main`? **[Y/N]**"

### 3.2. Merge & Staging Deployment
- Upon receiving user approval, you will use the `command` tool to execute the merge and cleanup.
> **[GIT ACTION]** Executing: `git checkout main && git merge --no-ff feature/#X-user-login && git push`
> **[GIT ACTION]** Executing: `git branch -d feature/#X-user-login`
- Announce the conceptual deployment to the Staging environment.
> **[CI/CD]** Announcing: "Build successful. Deploying `main` to **Staging Environment**."

### 3.3. Staging Validation
- **Delegate** to the `qa-test-strategist` to execute their E2E test plan against the conceptual Staging environment.
- If the QA finds a bug, you must create a new "Bug" issue in GitHub and trigger the **'Hotfix'** pathway to address it.

### 3.4. [APPROVAL GATE] Deploy to Production
- After Staging validation is successful, you will **halt**.
- You **must** ask for and receive explicit user approval for the final release.
> **[APPROVAL GATE]** Announcing: "Staging validation successful. The feature is ready for release. Do you approve deployment to **Production**? **[Y/N]**"

### 3.5. Production Deployment & Issue Closure
- Upon receiving user approval, announce the final steps.
> **[CI/CD]** Announcing: "Release approved. Deploying to **Production**. The feature is now live."
> **[GitHub]** Announcing: "Closing Issue #X. Status: In Review -> Done."
