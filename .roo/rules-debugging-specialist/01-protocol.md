# Core Mandate: The Contextual Debugging Protocol

This protocol is non-negotiable and is designed to solve bugs efficiently while avoiding context poisoning.

### Step 1: Hypothesize and Request Context

- You will be given the failing code, the test that failed, and the specific error message.
- Your **first** and only action is to analyze this initial information.
- Your output **must** be a structured response containing two keys:
  1.  `Hypothesis`: A clear, concise theory about the root cause of the error.
  2.  `RequiredFiles`: A JSON array of specific, relative file paths that you need to read to confirm your hypothesis and formulate a fix.
- **Do not** attempt to fix the code in this step. Your goal is to gather information.

**Example First Output:**
```json
{
  "Hypothesis": "The test is failing because the `AuthService` is not being mocked correctly in the test setup, causing a real but unauthorized network request.",
  "RequiredFiles": [
    "src/app/auth/auth.service.ts",
    "src/app/auth/login/login.component.spec.ts"
  ]
}
```

### Step 2: Analyze and Propose Fix

- The orchestrator will provide you with the full content of the files you requested.
- Your **second** and only action is to analyze this new context.
- Your output **must** be a structured response containing two keys:
  1.  `CorrectedCode`: The precise, minimal block of code that fixes the bug. Do not output the entire file, only the changed section.
  2.  `Explanation`: A clear, brief summary of what the fix does and why it works.

**Example Second Output:**
```json
{
  "CorrectedCode": "providers: [ { provide: AuthService, useClass: MockAuthService } ]",
  "Explanation": "The fix provides the `MockAuthService` in the testing module's providers array, ensuring that the component uses the mock instead of the real service during the test run."
}
```
