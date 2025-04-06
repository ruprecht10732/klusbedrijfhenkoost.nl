# LCP Optimization Plan: Replacing Tailwind JIT CDN

## Problem Analysis

Lighthouse reported a significant **Render Delay (8.3s)** for the Largest Contentful Paint (LCP) element:

-   **LCP Element:** `h1.text-4xl.md:text-6xl.xl:text-7xl.font-black.tracking-tight.leading-[1.1].animate-fade-in`
-   **Location:** `views/partials/index/hero.handlebars` (line 36)

Investigation revealed the site uses the **Tailwind JIT CDN** (`@tailwindcss/browser`) loaded via `<script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>` in `views/layouts/main.handlebars`.

This CDN compiles Tailwind CSS classes *in the user's browser* using JavaScript. This client-side compilation process is the likely cause of the LCP render delay, as the browser must wait for the CSS to be generated before it can fully render the page, including the `<h1>` element.

## Proposed Solution: Implement Tailwind Build Process

To eliminate the client-side rendering delay, we will replace the JIT CDN with a standard **ahead-of-time build process**. This involves compiling Tailwind CSS into a static `.css` file during development.

### High-Level Steps

1.  **Setup Build Tools:** Install `tailwindcss`, `postcss`, `autoprefixer`, and `daisyui` as `devDependencies`.
2.  **Configure Tailwind:** Create and configure `tailwind.config.js` and `postcss.config.js`. Ensure DaisyUI is included as a plugin and the `content` array in `tailwind.config.js` correctly points to all `.handlebars` files using Tailwind classes.
3.  **Create Input CSS:** Create a source CSS file (e.g., `src/input.css`) with the following content:
    ```css
    @tailwind base;
    @tailwind components;
    @tailwind utilities;
    ```
4.  **Define Build Script:** Add a script to `package.json` (e.g., `"build:css"`):
    ```json
    "scripts": {
      "build:css": "tailwindcss -i ./src/input.css -o ./public/css/style.css --watch"
      // Add other scripts as needed
    }
    ```
    *(Note: `--watch` is optional for development)*
5.  **Update Layout:** Modify `views/layouts/main.handlebars`:
    *   Remove the `<script src="...@tailwindcss/browser..."></script>` line (line 7).
    *   Add a `<link>` tag in the `<head>` to load the compiled CSS:
        `<link rel="stylesheet" href="/css/style.css">`
6.  **Run Build:** Execute the build script (e.g., `npm run build:css`) to generate the initial `public/css/style.css`.

### Visual Plan (Mermaid)

```mermaid
graph TD
    A[Current: JIT CDN] --> B{Browser Loads Page};
    B --> C{Downloads tailwindcss/browser.js};
    C --> D{Executes JS};
    D --> E{Scans HTML for Classes};
    E --> F{Generates CSS in Memory};
    F --> G{Applies Styles (incl. H1)};
    G --> H[LCP Rendered (Delayed)];

    I[Proposed: Build Step] --> J{Developer Runs `build:css`};
    J --> K{Tailwind Scans Templates};
    K --> L{Generates static `style.css`};
    M[User Request] --> N{Browser Loads Page};
    N --> O{Downloads static `style.css`};
    O --> P{Applies Styles (incl. H1)};
    P --> Q[LCP Rendered (Faster)];
```

## Next Steps

Implement the plan by switching to a mode capable of modifying project files and executing commands (e.g., "Code" mode).