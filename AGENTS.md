# Project Instructions

## Project overview

This repository is a frontend for an education/student information system.

- Runtime: React 19 with TypeScript
- Build tool: Vite 8
- UI library: Ant Design 6 and `@ant-design/icons`
- Routing: React Router 7
- HTTP client: the shared Axios instance in `src/config/axios.ts`
- Date handling: Day.js
- Package manager: npm (`package-lock.json` is committed)
- Backend URL: `VITE_API_URL`, currently expected to point to an API whose
  responses usually have the shape `{ success, message, data }`

Data loading uses `useAsyncData` and forms use Ant Design `Form`. Do not add a
second data or form library (React Query, React Hook Form, Zod) for one screen;
adopt one only for the whole app and keep the change internally consistent.

## Commands

Run commands from the repository root.

```sh
npm run dev
npm run lint
npm run build
npm test
npm run preview
```

Before handing off a code change, run `npm run lint`, `npm test` and
`npm run build`. Unit tests (Vitest) sit next to the code they cover as
`src/**/*.test.ts` and cover pure logic; run them through `npm test`, which
works around a Windows drive-letter case issue (see `scripts/vitest.mjs`).
For behavior that cannot be covered by the existing checks, describe the manual
verification performed.

## Source structure

- `src/features/<feature>/`: feature screens (`*Page.tsx`), their components,
  feature hooks (`use*.ts`), and feature-local utils, constants and types
- `src/pages/`: authentication entry screens and the student-mode pages only
- `src/components/`: app-wide components such as route guards and navigation
- `src/components/custom/`: generic application UI primitives
- `src/layouts/`: shared page shells rendered around nested routes
- `src/context/`: application-wide React context (authentication, address
  master data)
- `src/hooks/`: shared hooks, including `useAsyncData` for loading data
- `src/services/`: API calls and request parameter construction
- `src/config/`: the Axios client, app mode, auth and color configuration
- `src/types/`: shared request and response types
- `src/utils/`: shared helpers; read API errors with `src/utils/apiError.ts`
  and log with `src/utils/logger.ts`
- `src/assets/`: imported static assets
- `src/styles.css`: active global application styles imported by `main.tsx`

Put new screens in `src/features/`. Keep network calls out of presentational
components when practical. Add API operations to a domain service and reusable
data contracts to `src/types/`. Keep route declarations centralized in
`src/App.tsx`.

Load data shown on a page with `useAsyncData`: pass a fetcher wrapped in
`useCallback` with its inputs (route params, filters) as dependencies. It
ignores stale responses and needs no `react-hooks/set-state-in-effect`
suppression. Read error messages and statuses with the helpers in
`src/utils/apiError.ts` instead of calling `axios.isAxiosError` in components.
A 401 is handled once by the Axios interceptor in `src/config/axios.ts`; pages
do not end the session themselves. Use `logError` / `logDebug` from
`src/utils/logger.ts` instead of `console` (ESLint enforces `no-console`).
Read and write auth storage through `authStorageKeys` in `src/config/auth.ts`.

Errors and page chrome follow one standard on every screen:

- A failed request, whether loading or saving, is reported with
  `toastApiError(error, '<what failed>ไม่สำเร็จ')` from `src/config/toast.ts`,
  after `logError`. It adds the server's reason and, for a server fault, the
  reference id that matches the API log. Do not show load failures in an
  `Alert` or build messages from `error.message`; use `toast.*` for messages
  that are not request failures.
- A form that saves calls `applyApiFieldErrors(form, error)` from
  `src/utils/apiError.ts` before the toast, so 422 messages show under their
  fields; pass a field map when the API names a field differently.
- A page that shows server data has a `RefreshButton`
  (`src/components/custom/RefreshButton.tsx`) in its header. It is also how
  the user retries after a failed load.
- Required fields get their mark from `rules={[{ required: true, ... }]}` or
  the `required` prop; the mark itself is set once in `src/main.tsx`. A label
  drawn outside `Form.Item` uses `renderRequiredFormMark`.

Load the data a modal needs before opening it, so it is usable as soon as it
shows: show `loading` on the button that opens it, await the load, then open
(and stay closed if the load failed). A modal may still load in place for
changes made inside it, such as paging or a dependent select.

## TypeScript and React conventions

- Use function components and hooks.
- Use PascalCase for component files and exported components, camelCase for
  functions and variables, and descriptive domain names for types.
- Prefer explicit interfaces/types for component props, API payloads, and
  non-trivial local data structures.
- Use `import type` for type-only imports.
- Do not use `any` to bypass the compiler. Narrow `unknown` values or model the
  contract properly.
- Preserve strict compiler expectations: unused locals/parameters and switch
  fallthroughs are build errors.
- Keep derived values out of state; calculate them directly or with `useMemo`
  when the calculation or referential stability warrants it.
- Wrap async callbacks in `useCallback` only when they are dependencies or are
  passed where stable identity matters. Keep hook dependency arrays complete.
- Use early returns for loading, invalid-route, and authorization states.
- Follow the formatting of the file being edited. The established code uses
  single quotes, no semicolons, and trailing commas in multiline constructs.
- Avoid broad refactors while implementing a focused feature or fix.

## UI and forms

- Prefer Ant Design components and existing application components over custom
  replacements.
- Existing forms use Ant Design `Form`, `Form.Item` rules, and
  `form.validateFields()`.
- Use `toast.success`, `toast.warning`, and `toast.error` from
  `src/config/toast.ts` for short user feedback, and `toastApiError` for a
  failed request. Log the underlying error for diagnostics without exposing
  tokens or sensitive student data.
- User-facing copy is primarily Thai. Preserve Thai text as UTF-8 and match the
  language of the surrounding screen.
- Use Day.js objects for Ant Design date controls, and convert them to the API's
  primitive representation at the form/service boundary.
- Reuse layout classes in `src/styles.css`; use responsive Ant Design grid props
  or the existing `768px` breakpoint for new responsive behavior.
- Keep accessibility basics intact: meaningful labels, image alt text, keyboard
  behavior, and visible loading/disabled states.

## API conventions

- Always call the API through the default export from `src/config/axios.ts`.
  Do not create ad hoc Axios instances or repeat the base URL.
- The interceptor reads `auth_token` from local storage and adds the Bearer
  header. Never manually append this token in individual services.
- Put endpoint-specific functions in `src/services/*Service.ts`.
- Type responses with `ApiResponse<T>` when the endpoint follows the standard
  envelope, and return `response.data.data` from the service so UI code receives
  domain data.
- Keep backend field names in their API form. Current payloads use snake_case,
  while authentication state maps selected fields to camelCase for frontend use.
- Build optional query parameters deliberately. Trim text input and omit empty
  values rather than sending ambiguous query strings.
- Handle loading with `try/catch/finally` so loading state is reset on both
  success and failure.
- Fetch independent lookup collections concurrently with `Promise.all`.

## Authentication, authorization, and routes

Authentication state lives in `AuthContext` and is persisted with these local
storage keys:

- `auth_token`
- `auth_user`
- `current_role`

The callback route receives a token from `/auth/callback?token=...`, then `/me`
hydrates the user and roles. Supported application roles are `admin`,
`teacher` and `student`. `src/config/appMode.ts` decides which roles a build
accepts: the staff app (`admin`, `teacher`) or the student app (`student`, when
`VITE_APP_MODE=student`). Student-only pages are wrapped in
`StudentAuthenticatedRoute`.

Student routes use these URL groups:

- `advisor`: teacher only
- `department`: teacher and admin
- `faculty`: teacher and admin

Route access is enforced by `StudentRouteGuard` and `ProtectedRoute`; menu
visibility is only a presentation concern and is not sufficient authorization.
When adding a protected page, update the route guard/role mapping and menu
visibility together. Preserve the current detail-route shape and navigation
state used to restore the selected menu item.

Never weaken frontend guards, trust arbitrary route parameters, log auth tokens,
or place secrets in `VITE_*` variables. Vite environment variables are exposed
to the browser.

## Self-check before handoff

Do this for every code change, without being asked, so nothing needs fixing
afterwards:

1. Reread the whole `git diff` and fix what does not read cleanly: state that
   repeats a form value or can be derived, repeated logic, nested ternaries,
   long parameter lists, unclear names, outdated user-facing text, leftover
   debug code and misplaced imports.
2. Follow the formatting of the file and run `git diff --check`.
3. Run `npm run lint`, `npm test` and `npm run build`. When the change also
   touches `education-api`, run `vendor/bin/pint --dirty --test` and
   `php artisan test` there.
4. For a UI change, open the screen and check the browser console for new
   errors and Ant Design deprecation warnings.
5. Report what was checked and what was not.

## Change discipline

- Inspect `git status` before editing and preserve unrelated user changes.
- Do not edit generated output (`dist/`) or dependencies (`node_modules/`).
- Do not commit `.env` secrets. If new configuration is needed, document the
  variable and provide a safe example value.
- Keep dependencies unchanged unless the task requires one. If dependencies
  change, update both `package.json` and `package-lock.json`.
- Maintain API compatibility unless the task explicitly includes a coordinated
  backend change.
- Do not claim a change is complete when lint or build fails; report whether the
  failure is introduced by the change or was already present.
