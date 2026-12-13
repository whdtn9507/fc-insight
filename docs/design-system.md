# FC INSIGHT Design System Guidelines

## 1. Brand and product character

FC INSIGHT is an independent Korean FC Online information and analytics platform. The visual language is **Football Editorial & Data Analytics**: authoritative like a sports desk, precise like a match report, and clearly independent from EA SPORTS or NEXON branding.

- Write interface copy in Korean. Use short English labels only for compact metadata, scores, and broadcast controls.
- Prefer editorial hierarchy, whitespace, horizontal rules, and structured data rows over generic dashboard cards.
- Never present mock content as live or verified production data. Label prototypes as `예시 데이터` or `LOCAL MOCK DATA`.
- Do not add login, payment, AI chat, unsupported real-time APIs, or requests for API credentials.

## 2. Core tokens

### Color

| Role | Token | Value | Use |
|---|---|---:|---|
| Background | `--bg` | `#0D1117` | Page canvas |
| Surface | `--surface` | `#161B22` | Controls and grouped content |
| Primary accent | `--accent` | `#3DDC97` | Primary action, active state, positive movement |
| Primary text | `--text` | `#F0F3F6` | Headings and key values |
| Secondary text | `--text-secondary` | `#A8B3BF` | Supporting copy and metadata |
| Border | `--border` | `#30363D` | Dividers and control boundaries |
| Official | `--official` | `#58A6FF` | Official-source information |
| Estimate | `--estimate` | `#E3B341` | Estimated information |
| Personal opinion | `--opinion` | `#C297FF` | FC INSIGHT analysis |
| Unknown | `--unknown` | `#8B949E` | Unconfirmed information |
| Error | `--error` | `#F85149` | Errors, negative movement, expired data |

Never rely on color alone. Status labels must include a text label and symbol; movement must include `▲` or `▼` and a numeric value.

### Typography

- Family: Pretendard, system-ui, sans-serif.
- UI scale: 14, 16, 20, 24, 32px.
- Broadcast scale: 28, 40, 64px.
- Weights: 400 body, 500 navigation, 600 emphasis, 700 headlines.
- Body line-height: 1.6.
- Use tight negative tracking only for large Korean headlines. Use monospace numerals sparingly for versions, ranks, and time-sensitive labels.

### Layout and spacing

- Desktop reference: 1440px; maximum content width: 1200px.
- Desktop grid: 12 columns with 24px gutters.
- Mobile reference: 390px.
- Broadcast reference: 1920 × 1080px.
- Spacing scale: 4, 8, 12, 16, 24, 32, 48px.
- Radius: 8px for controls; 12px for substantial data panels.
- Minimum interactive target: 44 × 44px.
- Use 1px borders and minimal shadows. Avoid gradients, glassmorphism, neon glow, and unnecessary floating cards.

## 3. Components and behavior

### Navigation

- Global header is 72px desktop and 64px mobile, with a bottom divider.
- Desktop navigation is centered; mobile navigation uses an off-canvas drawer with numbered links.
- Maintain a visible text wordmark and a simple independent `FC` mark. Do not mimic publisher marks.

### Buttons and inputs

- Primary button uses the accent fill and dark text.
- Secondary button uses a border and transparent background.
- Text button includes a directional icon when it navigates forward.
- All controls require visible hover, focus-visible, and disabled states.
- Search inputs may include a shortcut hint on desktop. Dropdowns must use native selection behavior in prototypes.

### Information labels

- Supported labels: `공식`, `추정`, `개인 분석`, `미확인`, `NEW`.
- Every label contains text plus a symbol. `NEW` uses an `N`; source labels use a dot.
- Place the label before the category or headline so users evaluate provenance first.

### Editorial lists

- News and update feeds use horizontal dividers, not a grid of rounded cards.
- Order content as provenance → headline → summary → timestamp.
- Headlines should remain readable when summaries are hidden or truncated on mobile.

### Data display

- Patch comparison must show previous, changed, and delta columns.
- Event rows require D-day text, title, date range, and state.
- Player rows require rank, identity, position, class, rating, and trend.
- Match results combine final score with only meaningful supporting statistics.
- Source links use an external-link icon. Timestamps use a refresh icon and explicit date or elapsed time.

### System states

Support loading, empty, error, stale, and expired states. Each state must include:

1. A distinct icon.
2. A plain-language title.
3. A short explanation.
4. A recovery action when the user can resolve it.

### Broadcast controls

- Optimize for 1920 × 1080 viewing distance with 28–64px display type.
- Previous and next controls should remain at opposite edges.
- Live status requires text plus a dot; never use a red dot alone.
- Keep motion restrained and respect `prefers-reduced-motion`.

## 4. Accessibility and responsive rules

- Maintain WCAG AA contrast for body text and controls.
- Use semantic landmarks and native form controls.
- Provide accessible names for icon-only controls.
- Show keyboard focus with a 2px accent outline and 3px offset.
- At widths below 900px, collapse the global nav and two-column content.
- At widths below 600px, stack controls and hide only nonessential metadata.
- Never remove provenance labels, score context, or recovery actions on mobile.

## 5. Avoid

- Generic SaaS admin layouts, KPI tile walls, and decorative charts.
- Excessively rounded cards or pill shapes on non-status content.
- Decoration without data meaning.
- Fake live updates, real API connections, and unlabelled examples.
- Color-only status communication.

## 6. Patch analysis rules

- Routes: `#/patches` (list) and `#/patches/:id` (detail). Query keys: `q`, `category`, `state`.
- Every patch change has exactly six numbered areas: 공식 발표, 변경 전, 변경 후, 예상 영향, 직접 플레이 후기, 공식 출처.
- Before and After sit side by side on desktop and stack vertically below 600px.
- Never fabricate previous values or statistics. When `before.status` is `unknown`, `before.value` and `before.sourceUrl` are `null` and the UI shows `이전 상태를 확인할 수 없습니다.`
- Without a review, show `아직 직접 플레이 후기가 없습니다.` Reviewer, play date, and sample count appear only when provided.
- Estimates use the Estimate label; personal reviews use the Opinion label with the `MACHAW REVIEW` eyebrow and a left rule. Unverified mock statements use the Unknown label, never Official.
- Active navigation is derived from the route prefix (`#/news`, `#/patches`).
