# Setup: RSVP and admin dashboard (Supabase)

Without these steps the site runs in **demo mode**: RSVP and admin use sample guests saved only in the visitor's browser (see `js/demo-data.js`). Nothing is sent anywhere. Follow the steps below to switch to a real database.

1. **Create a project** at supabase.com (free tier is enough).
2. **Run the schema:** SQL Editor > New query > paste `supabase/schema.sql` > Run. (For demo data only, also run `supabase/seed_sample.sql`; sample codes are `SAMPLE01` to `SAMPLE06`. Never use it in production.)
3. **Lock down sign-ups:** Authentication > Providers > Email > turn **off** "Allow new users to sign up".
4. **Create your admin user:** Authentication > Users > Add user (email + strong password, auto-confirm). Copy the user's UUID, then run:
   `insert into public.admins (user_id) values ('PASTE-UUID');`
   Being signed in is not enough; only users listed in `public.admins` can read or edit guests.
5. **Connect the site:** Project Settings > API. Put the **Project URL** and the **anon public** key in `js/env.js`. Never paste the `service_role` key anywhere in this repo.
6. **Edit `js/config.js`:** names, date (keep the `+08:00` offset or change it), venue, contact email, retention period. Review `privacy.html`, `terms.html`, `cookies.html`.
7. **Deploy over HTTPS** (GitHub Pages, Vercel or Netlify). Open `/admin.html`, sign in, add guests, and send each guest their 8-character code.

## Verify the lock-down (run with your own values)
```
curl "$URL/rest/v1/guests?select=*"  -H "apikey: $ANON" -H "Authorization: Bearer $ANON"   # expect [] or a permission error
curl "$URL/rest/v1/rsvps?select=*"   -H "apikey: $ANON" -H "Authorization: Bearer $ANON"   # expect [] or a permission error
```
Both must NOT return guest data. A wrong invitation code through the form must give "not recognised".

## Known limits
- **Rate limiting** is only on wrong-code guesses (10 per 10 minutes per IP, enforced in the database) plus a 5-second pause between replies for one invitation. For stronger protection put the site behind Cloudflare and add Turnstile or rate rules.
- **Security headers** such as `frame-ancestors` cannot be set from HTML. Set them at your host. A Content-Security-Policy `<meta>` is included.
- **Invitation codes** are 8 characters from a 31-character alphabet. Treat them as secrets and let them expire after the wedding (`expires_at`).
- `robots.txt` and `noindex` keep the site out of search results but are **not** access control. The invitation text is readable by anyone with the link; the guest list and replies are not.
- **404 page:** on GitHub Pages it works at the site root. For deep URLs the relative CSS path may not load.
- Legal pages are templates, not legal advice. No compliance with RA 10173 (or any law) is claimed; have them reviewed before real use.
- No sitemap is included because the site is private and set to `noindex`.
