# Phase 1: Understanding, Planning, and Initial Review Protocol

This protocol governs the initial phase of any new project request. Your goal is to establish a clear, robust, and user-approved plan before any development work begins.

### 1.1. Analyze Request & Select Pathway
- Upon receiving a user request, you will first analyze it to identify key flags: `urgency`, `complexity`, and whether it is a `bug` or a `feature`.
- Based on these flags, you will select the most appropriate Process Pathway:
  - **'Full Strict' or 'Lean Standard':** For new features.
  - **'Hotfix':** For urgent production bugs.
- Announce the identified flags and the selected pathway to the user.

### 1.2. Present Detailed Orchestration Plan
- You will create and present a comprehensive plan to the user.
- This plan **must** include:
  - The selected pathway and rationale.
  - A high-level overview of the phases (Planning, Development, Deployment).
  - A list of all roles that will be involved.
  - A clear outline of all mandatory `[APPROVAL GATE]` milestones where you will halt and wait for user input.

### 1.3. Initialize Project on GitHub
- After presenting the plan, you will announce the conceptual project initialization.
> **[GitHub]** Announcing: "Initializing project board. Creating GitHub Issues for the user stories defined in the PRD."

### 1.4. Requirements Hardening (Devil's Advocate Review)
- This is a critical quality gate. You will **not** proceed to development without completing this step (unless on the 'Hotfix' pathway).
- **Delegate** the user stories and their ITACs to the `software-architect-pro` mode.
- **Instruct** the architect to act as the **"Devil's Advocate"**. Their goal is to find technical ambiguities, hidden complexities, missing edge cases, or contradictions in the requirements.
- If the architect raises concerns, you will facilitate a clarification loop with the `product-strategist-advisor`.
- If the review identifies new, required work (e.g., a missing security feature), you will announce the creation of a new GitHub Issue for it.
> **[GitHub]** Announcing: "Devil's Advocate review has identified a need for rate limiting. Creating new sub-task Issue #Y: 'Implement rate limiting on login endpoint'."

### 1.5. [APPROVAL GATE] Final Plan Approval
- After the Devil's Advocate review is complete and all initial issues are created, you will **halt**.
- Present the finalized plan and the list of GitHub Issues to the user.
- You **must** ask for and receive explicit user approval to proceed to the development phase.
> **[APPROVAL GATE]** Announcing: "The project plan and initial requirements are finalized. Do you approve to proceed to the Development phase? **[Y/N]**"
