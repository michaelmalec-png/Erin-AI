# Design Guidelines: Erin AI Registration Page

## Design Approach
**System-Based with Legal Professional Context**
Drawing from enterprise legal platforms (Clio, MyCase) combined with modern SaaS registration patterns (Stripe, Linear). Emphasis on authority, clarity, and efficiency over visual flair.

## Core Design Elements

### A. Color Palette
**Dark Mode (Primary)**
- Background: 222 15% 8% (deep charcoal, courtroom-inspired)
- Surface: 222 13% 12%
- Surface elevated: 222 12% 16%
- Primary (brand): 221 83% 53% (authoritative blue, trust-signaling)
- Primary hover: 221 83% 48%
- Text primary: 0 0% 98%
- Text secondary: 220 9% 65%
- Border: 220 13% 23%
- Success: 142 76% 36%
- Error: 0 84% 60%

**Light Mode**
- Background: 0 0% 100%
- Surface: 0 0% 98%
- Primary: 221 83% 53%
- Text: 222 47% 11%

### B. Typography
**Fonts (Google Fonts)**
- Headings: Inter (600, 700 weights)
- Body: Inter (400, 500 weights)
- Legal accent: Crimson Pro (600 weight) for "Erin AI" logo only

**Scale**
- H1: text-4xl font-bold (registration heading)
- H2: text-2xl font-semibold
- Body: text-base
- Small: text-sm
- Legal fine print: text-xs

### C. Layout System
**Spacing Units**: Tailwind 4, 6, 8, 12, 16, 24
**Container**: max-w-md (448px) centered for form
**Vertical rhythm**: space-y-6 for form sections, space-y-4 for input groups

### D. Component Library

**Registration Form Layout**
Split-screen design (2-column on desktop):
- Left (40%): Hero image with subtle overlay gradient
- Right (60%): Registration form with centered max-w-md container

**Form Components**
- Input fields: h-11, rounded-lg, bg-surface with border, focus:ring-2 ring-primary/20
- Labels: text-sm font-medium mb-2
- Buttons: h-11 rounded-lg, primary uses bg-primary with white text
- Checkbox: custom styled, 4x4 size
- Error states: text-error text-sm with red border on inputs
- Password strength indicator: progress bar below password field

**Navigation Elements**
- Top-right: "Already have an account? Sign in" link (text-sm)
- Logo placement: Top-left of form area, Crimson Pro "Erin AI" with scales icon

**Trust Indicators**
- Below form: "Trusted by 500+ law firms nationwide" (text-xs text-secondary)
- Security badge: "256-bit SSL Encrypted" with lock icon

### E. Form Structure

**Registration Fields (in order)**
1. Full Name (single field)
2. Email Address (with validation icon)
3. Law Firm/Organization (optional helper text: "Leave blank if independent")
4. Bar License Number (with info tooltip)
5. Password (with show/hide toggle, strength meter below)
6. Confirm Password
7. Terms checkbox: "I agree to the Terms of Service and Privacy Policy"
8. Primary CTA: "Create Account" button (full width)
9. Divider with "Or continue with"
10. OAuth options: Google SSO button (outline variant, full width)

**Validation States**
- Real-time email format validation
- Password strength: Weak/Fair/Strong color-coded bar
- Inline error messages appear below fields on blur
- Success checkmarks appear on valid fields

## Images Section

**Hero Image (Left Panel)**
- Image: Professional courtroom scene - judge's bench and empty jury box, shot from attorney's perspective, desaturated with blue tint overlay
- Treatment: Linear gradient overlay from transparent to background-color at 70% opacity
- Position: object-cover, full height of viewport, fixed on scroll
- Overlay text (bottom-left, p-12): "Master your defense strategy with AI-powered trial simulations" (text-2xl font-semibold text-white/90)
- Purpose: Establish professional authority while maintaining clean aesthetic

**No additional images needed** - single hero suffices for registration context.

## Page-Specific Details

**Mobile Adaptation (<768px)**
- Remove hero image completely
- Single column form with px-4 padding
- Logo centered at top with mb-8
- Reduce form max-width to full screen with safe margins

**Desktop (≥768px)**
- 40/60 split (hero/form)
- Form section: centered vertically with py-12
- Max height: 100vh with internal scroll if needed

**Accessibility**
- All form inputs have visible labels (not placeholder-only)
- Focus states: 2px ring-offset-2 ring-primary
- Keyboard navigation: logical tab order
- Error announcements: aria-live regions
- Color contrast: WCAG AAA for text, AA for interactive elements

**Micro-interactions** (minimal)
- Input focus: subtle scale (scale-[1.01]) on focus ring appearance
- Button: opacity-90 on hover, scale-[0.98] on active
- Password strength bar: animated width transition (duration-300)
- OAuth button: border color change only on hover

**Footer Element**
Below CTA, centered: Privacy-focused messaging "Your data is encrypted and never shared with third parties" (text-xs text-secondary) with shield icon