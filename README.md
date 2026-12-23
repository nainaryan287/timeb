# TimeB
Static PWA, no build step and no environment variables.

1. Supabase dashboard > SQL Editor: run `schema.sql` once.
2. Deploy this folder to any HTTPS static host (Netlify, Vercel, Cloudflare Pages, GitHub Pages).
3. Supabase > Authentication > URL Configuration: set Site URL to your deployed address.
4. Install: iOS Safari > Share > Add to Home Screen. Android Chrome > menu > Install app.

Local run: `python3 -m http.server 8000`, then open http://localhost:8000
After changing files, bump `timeb-v1` in `sw.js`.

Limits: reminders work only while the app is open. Import accepts JSON only. Plain JavaScript, not TypeScript.
