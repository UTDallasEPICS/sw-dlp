# Stronger Women Digital Learning Platform

The Stronger Women Digital Learning Platform delivers a 15-chapter course online. Learners read course materials, watch videos, complete activities, and track their progress through chapter badges. They can also submit prayer requests and find support resources. Stronger Women staff use the admin dashboard to manage accounts and review learner progress.

## Roles and workflows

- **Learner** — Create an account with a name, email, and phone number. Verify the email with a one-time code, then use the dashboard to open a chapter. Work through the available videos, readings, and activities. Return to the dashboard to check chapter badges or resume the course. Use the menu to manage your profile, submit or review your prayer requests, find support resources, contact Stronger Women, or sign out. On later visits, request a fresh sign-in code by email.
- **Administrator** — Sign in with an administrator account and open the Admin Dashboard. Search or filter accounts, open a learner's record to review completed chapters and prayer requests, and add or edit staff notes. Create accounts or update their roles and verification or blocked status as needed.

## Functional requirements by page

| Page                                         | Operations                                                                                                                                                                                                                                                                           |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Login request (`/auth`)                      | Request a sign-in code for an existing, unblocked account or navigate to signup.                                                                                                                                                                                                     |
| Login verification (`/login`)                | Enter the emailed code to sign in or go back to the email entry screen.                                                                                                                                                                                                              |
| Signup (`/signup`)                           | Enter name, email, and phone number and request an account verification code.                                                                                                                                                                                                        |
| Signup verification (`/signup/verify`)       | Verify the email to create the account and enter the dashboard.                                                                                                                                                                                                                      |
| Dashboard (`/`, `/dashboard`)                | Browse the course table of contents, open chapters, and see which chapter badges have been earned.                                                                                                                                                                                   |
| Course page (`/chapters/:slug`)              | Navigate course content, view videos where available, and record reading progress. Complete the reading pages before submitting activities where available. Submit multiple-choice and short-answer responses, view saved progress, and earn badges for completed numbered chapters. |
| Profile (`/profile`, `/profile-edit/:field`) | View and update name, phone number, and email. Verify a new email address with a code sent to that address. The field-specific routes support mobile editing.                                                                                                                        |
| Prayer Request (`/prayer-request`)           | Submit a request and view your previous requests.                                                                                                                                                                                                                                    |
| Emergency Resources (`/resources`)           | View U.S. support hotline information and open the listed contact options.                                                                                                                                                                                                           |
| Contact (`/contact`)                         | Open an email to the Stronger Women support address.                                                                                                                                                                                                                                 |
| Admin Dashboard (`/adminDashboard`)          | View account totals, search users, and filter by role or status. Add users, change their roles or status, review completed chapters and prayer requests, and create or edit notes. Access requires an unblocked administrator account.                                               |

Signed-in users can navigate between pages and sign out from the app menu. Supported browsers also offer home-screen installation as a progressive web app.

## Tech stack and integrations

| Technology or service                                        | Role in the project                                                                                                                                                                     |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nuxt 4, Vue 3, and TypeScript                                | Full-stack framework. Vue pages and components live in `app/`, and Nuxt server API routes live in `server/api/`.                                                                        |
| SQLite, better-sqlite3, and Drizzle ORM                      | Store accounts, sessions, course content, progress, responses, prayer requests, and notes. Drizzle Kit manages schema migrations and provides Drizzle Studio for inspecting local data. |
| Nuxt UI 4, Tailwind CSS, Iconify, and TanStack Vue Table     | Supply styling, components, icons, and admin table tooling.                                                                                                                             |
| Nuxt Content, Nuxt Image, gray-matter, and Zod               | Support content and image handling, Markdown frontmatter parsing, and validation.                                                                                                       |
| `@vite-pwa/nuxt`                                             | Provides the installable web app manifest and service worker.                                                                                                                           |
| Better Auth                                                  | Manages passwordless sign-in, signup, email changes, and sessions through the application's SQLite database.                                                                            |
| Nodemailer and SMTP                                          | Send one-time codes for signup, sign-in, and email changes. The example configuration uses Gmail SMTP.                                                                                  |
| YouTube IFrame Player API                                    | Embeds course videos and reports player interaction to the chapter page for progress tracking.                                                                                          |
| GitHub Actions, Docker, and AWS                              | Run CI and deploy container images. AWS ECR stores images, S3 holds migration bundles, Lambda runs migrations, and ECS runs the application.                                            |
| Node.js, pnpm, Vitest, Nuxt Test Utils, ESLint, and Prettier | Provide local development, dependency management, automated tests, linting, and formatting.                                                                                             |

## Local development

Use Node.js 22 and pnpm 10 to match CI. Docker is used for deployment builds.

### 1. Clone, install, and create the environment file

```sh
git clone https://github.com/UTDallasEPICS/sw-dlp.git
cd sw-dlp
pnpm install --frozen-lockfile
```

Copy `.env.example` to `.env` with `cp .env.example .env` on macOS/Linux or `Copy-Item .env.example .env` in PowerShell. Set the following values in `.env`.

| Variable             | Local value or purpose                                                                                                     |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`       | `file:./dev.db` for a SQLite file in the repository root.                                                                  |
| `BETTER_AUTH_SECRET` | A unique random secret. Generate one with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. |
| `BETTER_AUTH_URL`    | `http://localhost:3000`. Use the same origin when opening the app.                                                         |
| `EMAIL_HOST`         | SMTP hostname, such as `smtp.gmail.com`. The server connects on port 587.                                                  |
| `EMAIL_USER`         | The SMTP account username.                                                                                                 |
| `EMAIL_PASS`         | The SMTP password or app password for your account.                                                                        |
| `EMAIL_FROM`         | A sender address authorized by your SMTP provider.                                                                         |

### 2. Initialize and seed the database

Run from the repository root. Set `DATABASE_URL` in the shell as well because the Drizzle CLI configuration reads the process environment directly. If you chose a different file in `.env`, use that same value here.

```sh
# macOS / Linux
export DATABASE_URL='file:./dev.db'
pnpm db:migrate
pnpm db:seed
```

```powershell
# Windows PowerShell
$env:DATABASE_URL = 'file:./dev.db'
pnpm db:migrate
pnpm db:seed
```

The seed loads the course structure and Markdown content, including chapter video and activity metadata. It also adds a sample learner. Run the seed again locally after changing the course data. Use `pnpm db:studio` from the same shell to inspect the database.

### 3. Start the app and sign in

```sh
pnpm dev
```

Open `http://localhost:3000/signup`, sign up with an email address you can access, and enter the code from your inbox. On subsequent visits, open `/auth` and request a sign-in code. The seeded sample account uses a placeholder email address, so use your own account to test OTP delivery.

To test the Admin Dashboard locally, sign up first, then use `pnpm db:studio` to set `admin` to true on your own row in the `user` table in your development database. Open `/adminDashboard` with that account.

## Database migrations and data imports

- The database schema lives in [server/db/schema.ts](server/db/schema.ts), and the SQLite migrations live in [drizzle/](drizzle/). Run `pnpm db:migrate` to apply them. After changing the schema, run `pnpm db:generate`, review the generated SQL, and apply the new migration.
- Run `pnpm db:seed` to load the course structure and chapter content, including video and activity metadata. The seed reads from [server/data/lessons.ts](server/data/lessons.ts) and [app/assets/Contents/](app/assets/Contents/).
- The platform was built from scratch. All initial course content is included in this repository, and no data import from a previous system is required.

### Convert a PDF to Markdown

The [PDF converter](docs/converter%20copy.py) extracts the participant guide into section Markdown files and image assets. It requires Python and PyMuPDF:

```sh
python -m pip install pymupdf
```

From the repository root, place the PDF named `5.3.18 PG STE USA English for pdf.pdf` in the root directory and run:

```sh
python "docs/converter copy.py"
```

The script writes the generated Markdown files and extracted images to `output_markdown/`. To use a different input PDF or output directory, update `PDF_PATH` or `OUTPUT_DIR` near the top of the script before running it.

## Deployment

The repository is configured to deploy pushes to `stage` and `prod` to AWS ECS in `us-east-2`. [The shared GitHub Actions workflow](.github/workflows/deploy.yml) builds a Linux ARM64 image, uploads the migration bundle to S3, invokes the migration Lambda, pushes the image to ECR after migrations succeed, and requests an ECS service deployment.

The workflow expects GitHub secrets `ACTIONS_ROLE_ARN` and `CLUSTER_NAME`, a `REPOSITORY` variable, and provisioned AWS resources for each environment. The running app needs the environment variables listed above, with `BETTER_AUTH_URL` set to the deployed origin and `DATABASE_URL` pointing to persistent SQLite storage accessible to the application and migration runner. The app exposes `/api/health` for health checks.

The workflow passes an optional seed flag via `SEED_MIGRATION`. Before enabling it, verify that the migration runner can access `server/data/` and `app/assets/Contents/`. The seed needs both directories, and the workflow's migration ZIP currently omits them. Confirm the live URL and AWS account ownership with the deployment team.

## Development checks

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm test:watch
```

CI runs lint, type checking, and tests on pull requests and pushes to `dev`, `stage`, and `prod`. See the [testing guide](docs/testing.md) for details.
