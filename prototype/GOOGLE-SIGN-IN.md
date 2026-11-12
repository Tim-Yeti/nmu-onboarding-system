# Google account setup

This branch adds real Google OAuth sign-in and sign-out using Auth.js (next-auth v5 beta), signed/encrypted HTTP-only session cookies, verified Google email checks and an eight-hour session. It does not request Google Drive, Gmail or Calendar permissions.

## Configure

1. In Google Cloud Console, create/select a project, configure Google Auth Platform branding, audience and consent. During Testing, add the Google accounts that will try the app as test users.
2. Create an OAuth client with application type **Web application**.
3. Add the exact authorized redirect URIs:
   - Local: `http://localhost:3000/api/auth/callback/google`
   - Deployment: `https://YOUR-DEPLOYMENT-HOST/api/auth/callback/google`
4. Copy `.env.example` to `.env.local`. Set `AUTH_GOOGLE_ID` to the client ID, `AUTH_GOOGLE_SECRET` to its secret, and generate `AUTH_SECRET` with `openssl rand -base64 32`. Set `AUTH_URL` to the exact site origin. Never use NEXT_PUBLIC_ variables for secrets.
5. Keep the existing Vercel project and domain. In its Git settings, set the Production Branch to `main` and Root Directory to `prototype`. Add the server environment variables to **Production**, then redeploy `main`. No second Vercel project or domain is needed. For the current repository homepage use `AUTH_URL=https://nmu-onboarding-system-prototype.vercel.app` and register `https://nmu-onboarding-system-prototype.vercel.app/api/auth/callback/google` in Google. If you use a custom domain instead, both values must use that exact domain.
6. Open `/`, select Sign in with Google, approve the basic identity request, confirm your name/email appears, then Sign out. The workspace should disappear and reload should keep you signed out. Test denied consent and a second account as well.

No Google credentials are stored in Git. Without credentials, the login page explains setup and `/demo` remains available for sponsor review. OAuth cannot be fully tested until the owner configures credentials and completes consent.

## Prototype boundary

Google authenticates the account, but does not assign real NMU permissions. The workspace visibly retains the demo user switcher and fictional records. Each Google email has a separate browser-local workspace; `/demo` keeps the existing `nmu-feedback-v2` demo data. Signing out removes the session and unmounts the workspace, but does not erase saved browser data. Accounts do not synchronize across browsers or devices. Any verified Google account can sign in; this is not an organization-only access policy. Before real records, add approved membership/roles and database authorization. Do not store sensitive data in this prototype.

Auth.js references: https://authjs.dev/getting-started/installation and https://authjs.dev/getting-started/providers/google

## Before production deployment

- With no or incomplete Google configuration, `/` renders a setup message and a working `/demo` link; Google API endpoints return a controlled 503 instead of a configuration exception. `/demo` is always public.
- Run `npm test`, `npm run build`, then `npm run test:auth`. The integration suite starts temporary production servers using synthetic credentials to verify unconfigured/partial settings, the Google provider callback URL, authenticated/anonymous sessions, invalid cookies, CSRF protection and sign-out cookie clearing. It does not substitute for real Google consent and callback testing.
- If GitHub reports **Deployment was blocked**, the Vercel project owner must open the deployment details, resolve the stated deployment authorization/account restriction, and redeploy `main` in the existing project. Merging code alone cannot override a Vercel block.
- If the existing Vercel project still tracks `feedback-dashboard-v2`, its owner must switch its Production Branch to `main` to deploy the merged version at the same address.
