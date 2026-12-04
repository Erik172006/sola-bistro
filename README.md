# Sola Bistro & Wine Bar — Website + Admin Panel

A modern website for **Sola Bistro & Wine Bar** (6700 Gulf Blvd, St Pete Beach, FL) with an admin panel where staff can manage the menu, slides, events, photos, reservations and restaurant info.

**Everything runs on free services:**

| Part | Service | Cost |
|---|---|---|
| Website hosting | **GitHub Pages** | Free |
| Database, logins, photo storage | **Supabase** (free plan: 500 MB database, 1 GB photos, 50,000 users) | Free |

---

## What's inside

```
index.html              ← the public website
assets/css/style.css    ← website design
assets/js/config.js     ← ⭐ the ONLY file you edit (your Supabase keys)
assets/js/site.js       ← website logic (slider, menu, booking form…)
assets/js/data.js       ← starter content (used until Supabase is connected)
admin/index.html        ← admin panel  →  yoursite/admin/
admin/join.html         ← invite-link page (new staff create their password here)
admin/reset.html        ← "forgot password" page
supabase/setup.sql      ← ⭐ paste this into Supabase once (creates everything)
```

**Website sections:** full-screen photo slider · Our story · full dinner menu with category tabs + search · Chef's favorites · Wine bar · Events · Photo gallery with lightbox · Ratings & press · Online reservation form · Map, hours & contact · Mailing-list signup.

**Admin panel:** Dashboard · Reservations (confirm / decline / done) · Menu (add/edit dishes, prices, photos, labels, "sold out", reorder) · Home slides · Events · Gallery · Restaurant info (hours, phone, about text, announcement bar) · Mailing list (export CSV) · Team & invite links · My account (change password).

**Roles:**

| Role | Can do |
|---|---|
| **Owner** | Everything, including adding/removing people and changing roles |
| **Manager** | Content, reservations, restaurant info, mailing list; can invite **editors** |
| **Editor** | Menu, slides, events, gallery, and reservations |

---

## Step 1: Put the website on GitHub (about 5 minutes)

1. Go to **github.com**, log in, click **+** (top right) → **New repository**.
2. Name it, e.g. `sola-bistro`. Choose **Public**. Click **Create repository**.
3. On the new empty repository page, click **"uploading an existing file"**.
4. Unzip `sola-bistro.zip` on your computer. Open the `sola-bistro` folder, select **everything inside it** (the `admin`, `assets`, `supabase`, `tools` folders and all the files), and drag it into the GitHub page.
   - ⚠️ Drag the **contents** of the folder, not the folder itself. `index.html` must be at the top level of the repository.
5. Click **Commit changes**.
6. Go to **Settings → Pages** (left menu). Under **Branch** choose `main` and `/ (root)` → **Save**.
7. Wait 1–2 minutes and refresh. GitHub shows your address:
   **`https://YOUR-USERNAME.github.io/sola-bistro/`**

✅ The website now works with the built-in menu and info. Next we connect the admin panel.

> Prefer the command line? From inside the unzipped folder:
> ```bash
> git init && git add . && git commit -m "Sola Bistro website"
> git branch -M main
> git remote add origin https://github.com/YOUR-USERNAME/sola-bistro.git
> git push -u origin main
> ```

---

## Step 2: Create the free database (Supabase), about 5 minutes

1. Go to **supabase.com** → **Start your project** → sign in with your GitHub account.
2. **New project**. Name: `sola-bistro`. Create a strong database password (save it somewhere). Region: **East US** (closest to Florida). Plan: **Free**. Click **Create**, then wait about 2 minutes.
3. In the left menu open **SQL Editor** → **New query**.
4. Open the file `supabase/setup.sql`, copy **all** of it, paste it into the editor, and click **Run**.
   You should see **"Success. No rows returned"**. This creates the tables, the security rules, the photo storage and the full Sola menu.

---

## Step 3: Connect the website to the database

1. In Supabase click **Connect** (top of the project page), or go to **Project Settings** (gear icon) → **Data API** / **API Keys**.
2. Copy two values:
   - **Project URL**, which looks like `https://abcdefgh.supabase.co`
   - the **anon public** key, a long text starting with `eyJ…`
     (On the **API Keys** page it's under the **"Legacy API keys"** tab. Use this one, not the `sb_publishable_…` key.)
3. On GitHub, open `assets/js/config.js` → click the ✏️ pencil (Edit) and fill them in:
   ```js
   window.SOLA_CONFIG = {
     SUPABASE_URL: "https://abcdefgh.supabase.co",
     SUPABASE_ANON_KEY: "eyJhbGciOi....",
   };
   ```
4. Click **Commit changes**. Wait about 1 minute for GitHub Pages to update.

> 🔒 The **anon** key is meant to be public. The database rules protect everything.
> **Never** paste the `service_role` / secret key into any file.

---

## Step 4: Login settings in Supabase (2 minutes)

In Supabase open **Authentication → URL Configuration**:

- **Site URL:** `https://YOUR-USERNAME.github.io/sola-bistro/admin/`
- **Redirect URLs** → **Add URL:** `https://YOUR-USERNAME.github.io/sola-bistro/**`

Then open **Authentication → Sign In / Providers → Email** (or **Providers → Email**):

- Keep **Email** enabled.
- **Recommended:** turn **OFF "Confirm email"**. Invited staff can then log in right after creating their password.
  (If you leave it on, people must click a confirmation email first. That also works, but Supabase's free email sending is limited to a few emails per hour.)

> Is it safe to leave sign-up open? Yes. Anyone can create an account, but an account **without an invite gets zero access**. Only people who join with an invite link (or the first owner) can see or change anything.

---

## Step 5: Create the owner account (you)

1. Open **`https://YOUR-USERNAME.github.io/sola-bistro/admin/`**
2. Click **"New installation? Create the owner account →"** (or open `…/admin/join.html?setup=1`).
3. Enter your name, email and a password. You're now the **Owner**. 🎉

This works **only once**. After the first owner exists, nobody else can use the setup page.

---

## Step 6: Invite your team with a link

1. Admin panel → **Team & invites**.
2. Choose a **role** (Editor / Manager / Owner) and how long the link stays valid. Optionally enter their email so only that person can use it.
3. Click **Create invite link**, then **Copy**, or send it with **Send by email** or **WhatsApp**.
4. The person opens the link → enters their name, email and **creates their own password** → they're in.

- Each link works **once** and expires automatically.
- You can **revoke** unused links, **change roles** or **remove** people at any time.
- Forgot password? On the login page click **Forgot password?** to get a reset email.

---

## Daily use

| I want to… | Go to |
|---|---|
| Add a new dish / change a price | **Menu** → *+ Add dish* or *Edit* |
| Mark a dish as sold out tonight | **Menu** → *Sold out* button on the dish |
| Put a dish in "Chef's favorites" | Edit the dish → Labels: add `signature` |
| Change the big home-page photos | **Home slides** |
| Announce a holiday closing | **Restaurant info** → *Announcement bar* |
| Add live music night / wine tasting | **Events** (past events hide automatically) |
| Upload restaurant photos | **Gallery** → *+ Add photo* → *Upload photo* |
| See booking requests | **Reservations** → *Confirm* / *Decline* |
| Change opening hours or phone | **Restaurant info** → *Contact & hours* |

Uploaded photos are resized automatically. **Tip:** replace the starter stock photos with real photos of Sola's dishes and dining room. That makes the biggest difference.

---

## Optional: use your own domain

If the restaurant keeps **solabistrostpete.com**:

1. GitHub repo → **Settings → Pages → Custom domain** → enter `www.solabistrostpete.com` → Save, then tick **Enforce HTTPS** once it's available.
2. At the domain provider, add a **CNAME** record: `www` → `YOUR-USERNAME.github.io`.
3. In Supabase (**Authentication → URL Configuration**), add the new address to the Site URL and Redirect URLs.

---

## Good to know

- **Free Supabase projects pause after 7 days with no activity.** A normal restaurant site with visitors stays active. If it pauses, log in to supabase.com and click **Restore**.
- If Supabase can't be reached, the website shows the built-in menu automatically, so it never goes blank.
- Reservations sent through the form are **requests**. Staff confirm them by phone or email.
- Changing the starter content in `assets/js/data.js`? Run `node tools/make-setup.js` to rebuild `supabase/setup.sql`. Only needed for a brand-new database.

---

## Optional: automatic confirmation emails

When staff press **Confirm** on a reservation, the guest gets an email. Free, using Brevo (300 emails/day) and a Supabase Edge Function.

1. Create a free account at **brevo.com**. Under **Senders, Domains & Dedicated IPs → Senders**, add and verify your sender address (e.g. Wine@SolaBistroStPete.com).
2. In Brevo open **SMTP & API → API Keys → Generate a new API key** and copy it.
3. In Supabase run `supabase/fix-permissions.sql` once (adds the email column and permissions).
4. Supabase → **Edge Functions → Deploy a new function → Via Editor**. Name it `send-confirmation`, paste the code from `supabase/functions/send-confirmation/index.ts`, and **Deploy**.
5. Supabase → **Edge Functions → Secrets** → add `BREVO_API_KEY` (your key) and `SENDER_EMAIL` (the verified address).
