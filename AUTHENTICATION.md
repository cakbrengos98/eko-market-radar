# Login providers

The login UI supports Google and Facebook sign-in, SMS OTP with Firebase
reCAPTCHA, and TikTok OAuth through a Firebase Function. First-time sign-in
with any enabled provider automatically creates the Firebase user; the **Daftar**
mode explains and exposes that flow. The dashboard remains available to
signed-out visitors.

## Firebase and social providers

1. Create a Firebase project, register a Web app, and copy its `apiKey`,
   `authDomain`, `projectId`, and `appId` into `firebase-config.js`.
2. In Firebase Console, enable **Google**, **Facebook**, and **Phone** under
   **Authentication → Sign-in method**.
3. Create a Facebook Login app. Add Firebase's OAuth redirect URI
   (`https://<project-id>.firebaseapp.com/__/auth/handler`) to the Facebook app's
   valid OAuth redirect URIs, then enter the Facebook App ID and App Secret in
   the Firebase Facebook provider settings.
4. In **Authentication → Settings → Authorized domains**, add the site's exact
   domain and `localhost` for local development.
5. Use HTTPS in production. Firebase Phone Auth runs reCAPTCHA before sending
   SMS. Configure SMS region policy, quotas, billing, and abuse protection.

## TikTok Login Kit backend

The TikTok client secret is only read by the Firebase Function. Never put it,
the Firebase Admin service-account key, or other private credentials in
`firebase-config.js` or the static website.

1. Create a TikTok developer app, enable **Login Kit**, and request the
   `user.info.basic` scope.
2. Use the Firebase Function URL
   `https://us-central1-<project-id>.cloudfunctions.net/tiktokAuth` as the
   TikTok redirect URI. If Firebase prints a different canonical HTTPS URL,
   use that URL consistently instead.
3. Install the Firebase CLI, sign in, and select the Firebase project:

   ```sh
   firebase login
   firebase use <project-id>
   ```

4. Set the website and TikTok values as Firebase Functions secrets. Use the
   exact deployed site URL for `TIKTOK_SITE_URL` and the Function URL above for
   `TIKTOK_REDIRECT_URI`:

   ```sh
   firebase functions:secrets:set TIKTOK_CLIENT_KEY
   firebase functions:secrets:set TIKTOK_CLIENT_SECRET
   firebase functions:secrets:set TIKTOK_REDIRECT_URI
   firebase functions:secrets:set TIKTOK_SITE_URL
   firebase functions:secrets:set TIKTOK_STATE_SECRET
   ```

   Generate `TIKTOK_STATE_SECRET` locally with a cryptographically secure
   generator (at least 32 characters); do not commit or share it.
5. Deploy the function with `firebase deploy --only functions:tiktokAuth`.
   Set `tiktokAuthUrl` in `firebase-config.js` to the function URL with
   `?action=start`, for example
   `https://us-central1-<project-id>.cloudfunctions.net/tiktokAuth?action=start`.
6. Register the redirect URI in the TikTok developer portal exactly as set in
   `TIKTOK_REDIRECT_URI`. The function validates OAuth state with a signed,
   short-lived, HTTP-only cookie, exchanges the code server-side, and returns a
   Firebase custom token to the site.

Firebase Functions deployment requires the Firebase CLI, an enabled billing
plan, and the project's Cloud Functions/Secret Manager APIs. Test with provider
test accounts before enabling public sign-in. Firebase Auth identifies users;
any private API or data store still needs its own authorization checks or
Firebase Security Rules.
