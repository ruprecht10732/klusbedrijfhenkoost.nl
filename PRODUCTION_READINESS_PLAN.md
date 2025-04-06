# Production Readiness Plan (Webpack + Tailwind Build + Image Opt)

This plan outlines the steps to prepare the project for production deployment on Coolify, incorporating Webpack for asset bundling, local Tailwind/DaisyUI builds for CSS optimization, and automated image optimization.

## Steps

1.  **Install Build Dependencies:**
    *   **Goal:** Add all necessary tools for Webpack, PostCSS, Tailwind, and image optimization.
    *   **Action:** Add `webpack`, `webpack-cli`, `css-loader`, `mini-css-extract-plugin`, `terser-webpack-plugin`, `css-minimizer-webpack-plugin`, `postcss`, `postcss-loader`, `tailwindcss`, `autoprefixer`, `daisyui`, `image-minimizer-webpack-plugin`, `sharp`, and `webpack-manifest-plugin` to `devDependencies` in `package.json`.

2.  **Create Configuration Files:**
    *   **Goal:** Set up Tailwind, PostCSS, and Webpack.
    *   **Action:**
        *   Create `tailwind.config.js`: Configure `content` to scan `views/**/*.hbs`, add `daisyui` to `plugins`.
        *   Create `postcss.config.js`: Configure PostCSS to use `tailwindcss` and `autoprefixer`.
        *   Create `webpack.config.js`:
            *   Define entry points (e.g., `./src/input.css`, `./public/js/main.js` if it exists).
            *   Define output path (`dist/`) and hashed filenames (`[name].[contenthash]...`).
            *   Configure module rules:
                *   CSS: Use `MiniCssExtractPlugin.loader`, `css-loader`, `postcss-loader`.
                *   Images: Use `asset/resource` type.
                *   JS: (Optional) `babel-loader` if needed.
            *   Configure optimization: Enable `TerserPlugin`, `CssMinimizerPlugin`, `ImageMinimizerPlugin` (with `sharp` settings).
            *   Add `MiniCssExtractPlugin` and `WebpackManifestPlugin` to plugins.
            *   Set Webpack's `mode` based on `process.env.NODE_ENV`.

3.  **Create Source CSS Entry (`src/input.css`):**
    *   **Goal:** Provide the input file for Tailwind processing.
    *   **Action:** Create a file (e.g., `src/input.css`) containing `@tailwind base;`, `@tailwind components;`, `@tailwind utilities;`.

4.  **Define Build Scripts in `package.json`:**
    *   **Goal:** Script to run the Webpack build.
    *   **Action:** Add `"build": "webpack --mode production"`.

5.  **Update `.gitignore`:**
    *   **Goal:** Exclude build artifacts.
    *   **Action:** Add `/dist`, `/manifest.json`, `/node_modules`.

6.  **Integrate Manifest & Assets with Handlebars:**
    *   **Goal:** Load correct, optimized assets in templates.
    *   **Action:**
        *   In `server.js`, read `manifest.json` in production. Store data locally.
        *   Create Handlebars helper (`asset`) to resolve hashed JS/CSS/image paths from the manifest.
        *   Update `.hbs` templates:
            *   Remove CDN `<link>`/`<script>` tags for Tailwind and DaisyUI.
            *   Add `<link rel="stylesheet" href="{{asset 'main.css'}}">` (adjust name based on Webpack entry/output).
            *   Keep Font Awesome CDN link (unless bundling it separately).
            *   Update image tags to use `<picture>` and the `asset` helper for optimized/hashed images.

7.  **Modify `server.js` Static File Serving:**
    *   **Goal:** Serve built assets.
    *   **Action:** Serve from `dist/` in production.

8.  **Define Production Start Script:**
    *   **Goal:** Standard Node start command.
    *   **Action:** Ensure `"start": "node server.js"` is present.

9.  **Update `.env.example`:**
    *   **Goal:** Document environment variables.
    *   **Action:** Add `NODE_ENV`, `PORT`, `BASE_URL`.

10. **Verify Environment Variables (Coolify Setup):**
    *   **Goal:** Configure Coolify environment.
    *   **Action:** Confirm `NODE_ENV=production`, `BREVO_API_KEY`, `PORT`, `BASE_URL` are set.

11. **Enhance Logging (Optional):**
    *   **Goal:** Structure logs as JSON.
    *   **Action (Optional):** Modify Winston configuration.

12. **Implement Production Error Handling:**
    *   **Goal:** Add dedicated error handling middleware.
    *   **Action:** Add a final error-handling middleware function.

13. **Review Security Headers (Helmet):**
    *   **Goal:** Ensure Helmet's CSP is appropriate.
    *   **Action:** Double-check directives. Ensure Font Awesome CDN is allowed (`script-src`, `style-src`, `connect-src`, `font-src`). Remove allowances for Tailwind/DaisyUI CDNs. Allow `img-src 'self'` (or specific paths if needed).

14. **Coolify Configuration:**
    *   **Goal:** Configure deployment settings.
    *   **Action:** Set environment variables, ensure build command `npm run build` runs (check `sharp` dependencies on Coolify), set start command `npm run start`.

## Diagram

```mermaid
graph TD
    A[Start] --> B[Install All Build Deps (Webpack, PostCSS, Tailwind, Images)];
    B --> C[Create Config Files (tailwind.config, postcss.config, webpack.config)];
    C --> D[Create src/input.css];
    D --> E[Define 'build' Script in package.json];
    E --> F[Update .gitignore];
    F --> G{Modify server.js};
    G --> H[Integrate Manifest Reading];
    G --> I[Serve 'dist/' in Prod];
    G --> J[Check Helmet/CSP (Allow FA CDN, Self-Hosted Assets)];
    G --> K[Check Logging];
    K --> L[Implement Prod Error Handler];
    H --> M[Create Handlebars Helper (asset)];
    M --> N[Update Templates (.hbs) - Remove TW/Daisy CDN, Use <link>/<picture> + asset helper];
    N --> O[Define 'start' script];
    O --> P{Update .env.example};
    P --> Q[Add NODE_ENV, PORT, BASE_URL];
    Q --> R[Verify Env Vars Needed];
    R --> S[Configure Coolify (Env Vars, Build Cmd + Sharp Deps?, Start Cmd)];
    S --> T[Deploy & Test];
    T --> U[End];

    subgraph Build Process Setup
        B; C; D; E; F;
    end

    subgraph Server/Template Integration
        G; H; M; N;
    end

    subgraph General Production Readiness
       I; J; K; L; O; P; Q; R; S; T;
    end