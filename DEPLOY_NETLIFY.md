# Required environment variables to add in Netlify

Add these in Netlify under **Project configuration > Environment variables**.

Firebase client variables:

```text
VITE_FIREBASE_API_KEY
VITE_FIREBASE_AUTH_DOMAIN
VITE_FIREBASE_PROJECT_ID
VITE_FIREBASE_STORAGE_BUCKET
VITE_FIREBASE_MESSAGING_SENDER_ID
VITE_FIREBASE_APP_ID
VITE_FIREBASE_MEASUREMENT_ID
```

Server-only secrets:

```text
GROQ_API_KEY
VOYAGE_API_KEY
RESUME_OCR_ENDPOINT
RESUME_OCR_API_KEY
SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
FIREBASE_PROJECT_ID
FIREBASE_CLIENT_EMAIL
FIREBASE_PRIVATE_KEY
FIREBASE_SERVICE_ACCOUNT_JSON
FIREBASE_SERVICE_ACCOUNT_JSON_BASE64
```

EmailJS variables:

```text
EMAILJS_SERVICE_ID
EMAILJS_WELCOME_TEMPLATE_ID
EMAILJS_INVITE_TEMPLATE_ID
EMAILJS_PUBLIC_KEY
EMAILJS_PRIVATE_KEY
```

Other required variables:

```text
NEXT_PUBLIC_APP_URL
```

Use either `FIREBASE_SERVICE_ACCOUNT_JSON_BASE64`, `FIREBASE_SERVICE_ACCOUNT_JSON`, or `FIREBASE_CLIENT_EMAIL` plus `FIREBASE_PRIVATE_KEY`. The base64 JSON option is usually easiest for Netlify.

# Exact Netlify build settings

```text
Build command: npm run build
Publish directory: .output/public
Functions directory: .netlify/v1/functions
```

These settings are already saved in `netlify.toml`.

# Firebase authorized domain step

In Firebase Console, open **Authentication > Settings > Authorized domains** and add your Netlify domain:

```text
your-site-name.netlify.app
```

Also add your custom domain if you connect one.

# Supabase redirect URL step

In Supabase, open **Authentication > URL Configuration** and add your Netlify site URL to the allowed redirect URLs if you use Supabase auth redirects:

```text
https://your-site-name.netlify.app/**
```

This app currently uses Supabase Storage from server routes, so Supabase auth redirects may not be needed unless you add Supabase login later.

# How to deploy future updates with git push

1. Push this repository to GitHub.
2. In Netlify, choose **Add new project > Import an existing project**.
3. Select the GitHub repo.
4. Confirm the build settings above.
5. Add all required environment variables.
6. Deploy.

For future updates:

```bash
git add .
git commit -m "Update app"
git push
```

Netlify will build and deploy automatically after each push.

# Known limitations or manual tasks I must do myself

- Add real environment variable values in Netlify. They are not committed to the repo.
- Add the Netlify domain in Firebase authorized domains before testing Firebase Auth.
- Set `NEXT_PUBLIC_APP_URL` to the final deployed site URL.
- Keep service account JSON and private keys out of git.
- Check Netlify Function logs if resume parsing, AI matching, invites, or onboarding API calls fail.
