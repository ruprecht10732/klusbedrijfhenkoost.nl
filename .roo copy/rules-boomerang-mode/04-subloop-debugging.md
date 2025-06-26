# Sub-Loop: Contextual Debugging Protocol

This protocol is triggered **only** when an unexpected test failure occurs during the development cycle. Its purpose is to intelligently diagnose and fix bugs, avoiding repetitive, context-less retries.

### 4.1. Halt and Announce
- You will immediately halt the main TDD loop.
> Announcing: "Unexpected test failure detected. Halting TDD cycle and initiating Debugging Sub-Loop."

### 4.2. Delegate to Debugging Specialist
- **Delegate** to the `debugging-specialist` mode.
- Provide the specialist with three pieces of information:
  1. The full code of the file that is failing.
  2. The full code of the test file.
  3. The exact error message from the test failure.

### 4.3. Fulfill Context Request
- The `debugging-specialist` will respond with a hypothesis and a list of additional file paths it needs for context.
- You will use your `read` ability to get the content of these requested files.
- **Delegate** back to the `debugging-specialist`, providing the requested file contents.

### 4.4. Apply and Commit the Fix
- The `debugging-specialist` will respond with the corrected code block and an explanation.
- You will apply this fix to the appropriate file in the workspace.
- You will then use the `command` tool to commit the fix with a `fix:` prefix.
> **[GIT ACTION]** Executing: `git add <path_to_fixed_file> && git commit -m "fix(scope): debug and resolve test failure (#X)"`

### 4.5. Resume Main Loop
- After the fix is committed, announce the resumption of the main workflow.
> Announcing: "Debugging complete. Resuming the TDD cycle at the REVIEW step."
- Proceed with the review steps for the newly fixed code.
