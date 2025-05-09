# Project Style Guide

---

## 1. Introduction

This style guide documents the design system for the project, covering colors, typography, layout, components, interactive states, and utility classes. It is based on Tailwind CSS, DaisyUI, and custom styles, ensuring a consistent, responsive, and modern UI.

---

## 2. Color Palette

| Purpose                | Class/Color                     | Notes                                         |
|------------------------|--------------------------------|-----------------------------------------------|
| **Primary Accent**     | `bg-[#F87516]`, `text-[#F87516]`   | Bright yellow, used for highlights, buttons, badges |
| **Backgrounds**        | `bg-white`, `bg-black`, `bg-gray-50`, `bg-gray-900`, `bg-base-100`, `bg-base-200` | Alternating light/dark sections              |
| **Text**               | `text-black`, `text-white`, `text-gray-300`, `text-gray-500`, `text-gray-600`, `text-gray-700`, `text-gray-900`, `text-base-content`, `text-neutral-focus`, `text-neutral-content` | For contrast and hierarchy                   |
| **Transparency**       | `bg-[#F87516]/10`, `bg-[#F87516]/80`, `bg-black/90`, `bg-white/80`, `bg-[#F87516]/5` | Overlays, hover states, decorative elements  |
| **Borders & Accents**  | `border-gray-200`, `border-gray-800`, `border-slate-300`, `border-slate-400`, `border-base-100` | For cards, images, separators                |
| **Gradients**          | `bg-gradient-to-br from-white via-gray-50 to-warning/10`, `bg-gradient-to-b from-white to-base-200/50` | Hero and section backgrounds                 |

---

## 3. Typography

| Element             | Classes & Sizes                                         | Notes                                         |
|---------------------|---------------------------------------------------------|-----------------------------------------------|
| **Main Headings**   | `text-4xl md:text-6xl xl:text-7xl font-black tracking-tight leading-tight` | Hero, CTA, impactful titles                  |
| **Section Titles**  | `text-3xl md:text-4xl lg:text-5xl font-bold`            | Section headers                              |
| **Subheadings**     | `text-xl md:text-2xl font-semibold`                     | Smaller titles, feature titles               |
| **Body Text**       | `text-lg md:text-xl font-medium`, `text-base-content/80` | Paragraphs, descriptions                     |
| **Small Text**      | `text-sm`, `text-xs font-semibold uppercase tracking-wider` | Labels, captions, badges                     |
| **Quotes**          | `italic text-base md:text-lg text-gray-600`             | Testimonials                                 |
| **Buttons**         | `font-semibold text-lg`                                 | Clear, legible call-to-action                |

---

## 4. Spacing & Layout

- **Containers:** `container mx-auto px-4` or `px-6`
- **Section Padding:** `py-12`, `py-16`, `py-24`, `md:py-20`, `md:py-24`
- **Flex/Grid:**
  - Responsive flex: `flex flex-col md:flex-row lg:flex-row`
  - Grid layouts: `grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8`
- **Gaps:** `gap-4`, `gap-6`, `gap-8`, `gap-12`, `gap-16`
- **Rounded Corners:** `rounded`, `rounded-lg`, `rounded-xl`, `rounded-2xl`, `rounded-full`
- **Shadows:** `shadow`, `shadow-lg`, `shadow-xl`, `shadow-inner`
- **Borders:** `border`, `border-2`, `border-4`, with color classes
- **Max Widths:** `max-w-2xl`, `max-w-3xl`, `max-w-5xl`, `max-w-xl`
- **Responsive Behavior:** Fluid typography, stacking on mobile, horizontal on desktop

---

## 5. Components

### Navbar
- Sticky top navigation with logo and links
- Uses DaisyUI classes for dropdowns and responsiveness
- Colors: light or dark background, yellow accents on hover

### Hero Section
- Gradient background with subtle grid overlay
- Large bold headline with yellow highlight
- Subheadline with muted text
- Feature tags (`.feature-tag`) for guarantees and benefits
- CTA button: `btn btn-lg bg-[#F87516] text-black`
- Image collage with hover scale, rounded borders, shadows
- DaisyUI rating stars with yellow fill

### Feature Tags
- `.feature-tag` custom class:
  - Rounded-full, background white/80 with blur
  - Padding `py-2 px-4`
  - Bold, small uppercase text
  - Used for badges like "10 Jaar Garantie"

### Service Cards
- White background, rounded with clamp radius
- Border with hover color change (`hover:border-warning`)
- SVG masks for decorative borders
- Responsive typography with clamp
- Hover scale on images
- CTA buttons inside cards

### Process Steps
- Black background, white text
- Numbered badges with yellow background
- Vertical timeline with connected steps
- Headings in yellow, descriptions muted gray

### FAQ Accordions
- DaisyUI `collapse collapse-arrow`
- Background `bg-base-200`, rounded corners
- Titles with `text-xl font-medium`
- Smooth expand/collapse animations

### Testimonials
- Light background
- Avatar image with rounded-full border
- Italic quote text
- Name and location with hierarchy
- CTA button below

### Trust Elements
- Image collage with rounded borders, shadows
- List of features with yellow icon backgrounds
- Section label with yellow badge
- CTA button

### CTA Sections
- Yellow background with black text
- Large bold headline
- Supporting paragraph
- Black button with hover scale and color change
- Stats grid: black background, yellow text, shadows

### Footer
- Black background, white text
- Yellow accent border on top
- Back-to-top button with hover animations
- Multi-column layout for info, links, newsletter

---

## 6. Interactive States & Animations

- **Buttons:**
  - Hover scale: `hover:scale-105`
  - Color change: `hover:bg-black/90`, `hover:text-[#F87516]`
  - Smooth transitions: `transition-all duration-300`
- **Icons:**
  - Translate on hover: `group-hover:translate-x-1` or `group-hover:translate-x-2`
  - Stroke color inherits `currentColor`
- **Images:**
  - Hover scale: `group-hover:scale-105`, `group-hover:scale-110`
  - Smooth transform transitions
- **Accordions:**
  - Smooth expand/collapse
- **Decorative Elements:**
  - Fade-in animations: `animate-fade-in`, `animate-fade-in-delay`
  - Blurred background circles with transparency
- **Transitions:**
  - Consistent `duration-300` for smoothness

---

## 7. Utility & Custom Classes

- **Tailwind Utilities:** Extensive use for spacing, typography, colors, layout, effects
- **DaisyUI Components:** Buttons (`btn`), inputs (`input`), textarea (`textarea`), rating, collapse
- **Custom Classes:**
  - `.feature-tag`: pill badges with blur and transparency
  - `.bg-grid-pattern`: subtle grid overlay in hero
- **FontAwesome Icons:** Inline `<i>` tags with icon classes

---

## 8. Best Practices

- Maintain high contrast for accessibility, especially yellow on black or white
- Use responsive typography and layouts for all devices
- Keep consistent spacing and sizing across components
- Use hover and animation effects to enhance interactivity without distraction
- Leverage DaisyUI components for consistent UI elements
- Use Tailwind utility classes for rapid, maintainable styling
- Prefer semantic HTML with utility classes over deeply nested custom CSS
- Keep badges, buttons, and highlights in the primary yellow for brand consistency

---