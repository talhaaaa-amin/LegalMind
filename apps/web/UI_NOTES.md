# LegalMind UI notes

## Discovery

The Phase 0 report in the project chat inventories all seven routes, the API client, source viewer, upload lifecycle, auth context and contracts. The application uses React, React Router, Lucide and Tailwind. All seven pages now use the theme tokens and shared UI controls. AppShell preserves the seven existing routes. The user authorized all remaining phases in the chat. Existing API-client and backend changes were present before this UI work.

## Tokens

The surface and foreground pairs below are intended for use together. Reduced motion sets all three durations to zero and disables transitions and animations.

| Property | Dark | Light |
|---|---|---|
| `--surface-0` | `#12171e` | `#eef2f6` |
| `--surface-1` | `#19212b` | `#ffffff` |
| `--surface-2` | `#222e3a` | `#f4f7fa` |
| `--surface-3` | `#304050` | `#e2e9f0` |
| `--text-1` | `#f4f7fb` | `#142034` |
| `--text-2` | `#dee6ef` | `#28384a` |
| `--text-3` | `#c2cdda` | `#3a4b5e` |
| `--text-4` | `#acbdce` | `#4e6072` |
| `--border-1` | `#475564` | `#c3cdd7` |
| `--border-2` | `#8193a6` | `#657789` |
| `--accent` | `#a5b4fc` | `#4338a1` |
| `--accent-end` | `#72d9e8` | `#006271` |
| `--accent-fg` | `#101924` | `#ffffff` |
| `--success` | `#81e0b4` | `#166346` |
| `--warning` | `#f4d18b` | `#775111` |
| `--danger` | `#ffb3b6` | `#942e40` |
| `--danger-fg` | `#321419` | `#ffffff` |
| `--shade` | `rgb(3 9 17 / 42%)` | `rgb(24 39 59 / 15%)` |
| `--space-1` | `.25rem` | `.25rem` |
| `--space-2` | `.5rem` | `.5rem` |
| `--space-3` | `.75rem` | `.75rem` |
| `--space-4` | `1rem` | `1rem` |
| `--space-5` | `1.25rem` | `1.25rem` |
| `--space-6` | `1.5rem` | `1.5rem` |
| `--space-7` | `1.75rem` | `1.75rem` |
| `--space-8` | `2rem` | `2rem` |
| `--space-9` | `2.25rem` | `2.25rem` |
| `--space-10` | `2.5rem` | `2.5rem` |
| `--space-11` | `2.75rem` | `2.75rem` |
| `--space-12` | `3rem` | `3rem` |
| `--radius-sm` | `.375rem` | `.375rem` |
| `--radius-md` | `.625rem` | `.625rem` |
| `--radius-lg` | `1rem` | `1rem` |
| `--radius-xl` | `1.5rem` | `1.5rem` |
| `--shadow-1` | `0 2px 6px var(--shade)` | `0 2px 6px var(--shade)` |
| `--shadow-2` | `0 8px 24px var(--shade)` | `0 8px 24px var(--shade)` |
| `--shadow-3` | `0 20px 64px var(--shade)` | `0 20px 64px var(--shade)` |
| `--ring` | `3px solid var(--accent)` | `3px solid var(--accent)` |
| `--z-base` | `0` | `0` |
| `--z-dropdown` | `20` | `20` |
| `--z-sticky` | `30` | `30` |
| `--z-modal` | `50` | `50` |
| `--z-toast` | `60` | `60` |
| `--dur-fast` | `150ms` | `150ms` |
| `--dur-base` | `200ms` | `200ms` |
| `--dur-slow` | `300ms` | `300ms` |
| `--ease-out` | `cubic-bezier(.2,.8,.2,1)` | `cubic-bezier(.2,.8,.2,1)` |
| `--ease-in-out` | `cubic-bezier(.4,0,.2,1)` | `cubic-bezier(.4,0,.2,1)` |
| `--ease-spring` | `cubic-bezier(.2,.9,.35,1.08)` | `cubic-bezier(.2,.9,.35,1.08)` |
| `--accent-gradient` | `linear-gradient(110deg,var(--accent),var(--accent-end))` | `linear-gradient(110deg,var(--accent),var(--accent-end))` |

## Component APIs

| File | Export and props | Purpose |
|---|---|---|
| Controls.tsx | Button, native button props plus variant primary, secondary or danger | Defaults to type button. Specify submit on forms. |
| Controls.tsx | IconButton, Button props with required aria-label | Named icon action |
| Controls.tsx | Input, Textarea, Select, respective native props and forwarded refs | Native attributes and forwarded refs. Input shows browser validation messages inline with aria-invalid and aria-describedby. Pair fields with associated labels. |
| Display.tsx | Card, native div props | Glass panel |
| Display.tsx | Badge, span props and optional tone neutral, success, warning or danger | Status text |
| Display.tsx | Skeleton, div props | Decorative loading surface. Announce loading on the enclosing region. |
| Display.tsx | Spinner, span props and label | Static loading indicator with status announcement |
| Display.tsx | Avatar, span props and name | Initials derived from the supplied name |
| Display.tsx | EmptyState, Card props with heading and optional action | Empty collection |
| Display.tsx | CitationChip, Button props except onClick, plus citation and onOpenSource | Opens the cited page when available |
| Modal.tsx | Native dialog props except open/onClose, plus heading and onClose | Mount to open. The browser contains focus and restores it on close. |
| Tabs.tsx | Div props except onChange, plus aria-label, items, selected and onChange | Each item supplies id, label, panelId and optional disabled. Label the tabpanel with its panelId followed by -tab. |
| Tooltip.tsx | Span props, label and one control child | Hover or focus description, dismissible with Escape |
| Toast.tsx | Toast accepts message and onDismiss. ToastProvider accepts children. useToast returns a function taking a message. | Queued polite messages with dismissal |

## Motion

| Interaction | Timing | Reduced motion |
|---|---|---|
| Field and button feedback | 150 ms ease-out | Immediate |
| Dialog entrance | 200 ms spring easing, opacity and scale | Immediate |
| Toast entrance | 200 ms ease-out, opacity and horizontal translation | Immediate |
| Toast lifetime | Six seconds, linear progress. Focus or hover suspends dismissal and restarts the countdown on exit. | Static message with the same dismissal timing |

## Phase completion

| Phase | Files and implementation | Verification |
|---|---|---|
| Tokens and primitives | index.css, tailwind.config.js, context/ThemeProvider.tsx, components/ui/*, main.tsx | Strict app and Node TypeScript checks, primitive keyboard fixture |
| Shell | components/layout/AppShell.tsx, app/Layout.tsx, app/RequireAuth.tsx | Existing seven paths, desktop collapse, mobile dialog drawer, account actions, route breadcrumb and case-ID chip |
| Authentication | components/layout/AuthLayout.tsx, pages/LoginPage.tsx, pages/RegisterPage.tsx, index.html | Existing demo, email and registration handlers, password toggle, inline validation and pending state |
| Overview | pages/OverviewPage.tsx | Auth-derived greeting and Cases shortcut |
| Cases | pages/CasesPage.tsx | Fetched-data filtering, persisted grid/list preference, create/edit modal, archive/restore |
| Case workspace | pages/CaseDetailPage.tsx, components/DocumentUpload.tsx, DocumentStatusBadge.tsx, SourceViewer.tsx | Three existing tabs, keyboard uploader, status labels, source dialog, retry handler and editing |
| Questions | pages/AskDocuments.tsx, components/AskDocumentsPanel.tsx, ConversationList.tsx | Existing scope, history, simulation controls, auto-growing composer, status panels, citations, save confirmation |
| Saved answers | pages/SavedAnswers.tsx | Local filtering, source availability, citation links and original PDF viewer |
| Final pass | UI_NOTES.md and shared responsive styles | Responsive matrix, rendered contrast, keyboard-only navigation and isolated API tests |

All existing exports remain available. Layout delegates to AppShell. No route was added or removed. No new package was added and dependency manifests and lockfiles were preserved.

## Additional motion

| Interaction | Timing and easing | Reduced-motion fallback |
|---|---|---|
| Route entry | 200 ms ease-out, opacity and 8px vertical translation | Immediate |
| Answer entry | 200 ms ease-out, opacity and 8px vertical translation | Immediate |
| Auth fields | 200 ms ease-out, 40 ms stagger for the existing fields | Immediate |
| Case card hover | 150 ms ease-out, border and shadow | Immediate |
| Sidebar collapse | 200 ms ease-out, grid-template-columns | Immediate |
| Composer growth | Immediate height adjustment to content, capped at 280px | Same |
| Loading indicators | Static icon and skeleton surfaces | Same |

## Deviations

- Overview has no collection fetches or loading state. Its hardcoded counts and engine claim were removed. Recent cases, activity, statistics and loading skeletons are omitted there.
- Ask Documents and Saved Answers navigation appears within a matched case route. The case chip shows the existing route parameter because the shell has no current-case title context.
- The account menu uses a native dialog with the existing switch-account and logout handlers. Generic demo account labels replace hardcoded lawyer names.
- The auth brand panel uses static neutral rings. This keeps the luminous gradient within primary controls, active navigation and citations. The optional looping mesh is omitted.
- The font stack uses Inter when locally available and the system sans fallback. External font loading was removed to prevent font-swap layout shifts. The serif display stack now matches the UI stack.
- SourceViewer reuses the existing PDF iframe and authenticated file endpoint. Its UI now uses native dialog modality. A cancellation guard prevents source-request updates after dismissal.
- Saved-answer deletion and undo are omitted. The page has no delete handler and the client exposes no restoration operation. The existing deleteSavedAnswer API method remains available.
- Unavailable citations say “Source unavailable.” The boolean supplies no reason, so the former deletion-specific wording was removed.
- DocumentUpload keeps its existing failure-simulation checkbox and lifecycle handler. AskDocumentsPanel keeps its existing developer-outcome selector.
- Case-specific hardcoded prompt suggestions were removed. Questions continue to originate from user input and existing response history.
- No lint configuration or dependency was introduced. The repository has no lint script.
- New tests were run as temporary verification scripts outside the repository.

## Unknowns / Risks

- Overview recent lists and metrics cannot be derived from its current data.
- Global Ask and Saved destinations do not exist. Both routes require a case ID.
- Citation availability has no reason field. The source endpoint has no historical-version selector.
- Offline workspace records originate from the pre-existing API client seed data. Offline original PDF retrieval still requires the API.
- The client health fallback returns ok in local mode. The shell displays the supplied service name.
- No SSO, streaming client or notifications service exists.
- Live retrieval and model generation were unavailable during verification. Answer outcomes and save behavior were exercised using the existing offline implementation and its simulation controls.
- The isolated API verified registration, case creation, upload and authenticated PDF viewing. Without the retrieval worker, complete indexing and production model answers remain unverified.
- ESLint cannot run because no script, configuration or dependency is present.
- Browser testing covered Chrome. Native PDF rendering and native dialog behavior rely on the browser.
- The working tree contained pre-existing API, RAG, storage and PDF changes. UI work retained those changes.

## Open questions

No implementation question is blocking the UI deliverable. A future saved-answer delete/undo design requires a decision about cancellable delayed deletion or a supported restoration operation.

## Verification

Commands were run from apps/web with the bundled Node runtime on PATH. Temporary browser scripts use the installed Chrome and the bundled Playwright runtime. They use disposable browser sessions and separate API storage.

| Command | Result |
|---|---|
| node node_modules/typescript/bin/tsc --noEmit -p tsconfig.app.json --noUnusedLocals --noUnusedParameters | PASS, exit 0 with no diagnostics |
| node node_modules/typescript/bin/tsc --noEmit -p tsconfig.node.json | PASS, exit 0 with no diagnostics |
| node node_modules/vite/bin/vite.js build --outDir "$outdir" | PASS, 1605 modules transformed, built in 996 ms. Temporary output directory |
| git diff --check | PASS, exit 0 with no output |
| node /tmp/legalmind-phase1-check.cjs | PASS, dark default, stored system preference, live system changes, reduced motion, dialog Escape/focus return and arrow-key tabs |
| node /tmp/lm-full-check.cjs | PASS, 56 route/theme/viewport combinations with visible keyboard focus. Widths 320, 390, 768 and 1440 in both themes across all seven routes |
| node /tmp/lm-full-check.cjs | PASS, validation, password toggle, case create/search/view persistence/archive/restore, tabs, upload validation/lifecycle and edit-modal focus return |
| node /tmp/lm-full-check.cjs | PASS, offline answer outcomes, save/search, source failure state, mobile drawer, registration and logout. Zero runtime errors |
| node /tmp/lm-api-check.cjs | PASS, real API registration, authenticated case creation, PDF upload and original PDF retrieval, initial page and bounded paging, viewer dismissal. Used isolated temporary API storage |
| node /tmp/lm-contrast.cjs | PASS, rendered text contrast on all seven pages in both themes. Minimum observed 6.48 to 1, including primary gradient endpoints |
| node /tmp/lm-keyboard.cjs | PASS, all seven pages, modal Escape, case tabs, file picker activation, composer, saving, saved search, account logout and registration |
| ESLint | Unavailable, no repository lint script/configuration |

Token validation also checked all four foreground levels and semantic status colors against all four solid surfaces, primary-gradient endpoints and danger-button pairs. Minimum token ratio was 5.29 to 1. Rendered text checks skip disabled, hidden and decorative content.

Visual inspection covered desktop auth, Overview and Cases in dark and light themes, phone document rows and the phone question/source layout. The 320px document actions were changed to wrap below document details. Source evidence cards retain a vertical excerpt layout.

Keyboard walkthroughs are browser-driven checks using Tab, arrows, Enter, Escape and typed text. They are accompanied by screenshot inspection. Screen-reader testing was outside this verification run.
