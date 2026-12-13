# Deploying Curve Digitizer

This is a click-by-click guide for the repository owner. It assumes no earlier experience with GitHub Actions or Cloudflare. Plan about 30 minutes the first time, plus waiting time if your domain is not on Cloudflare yet.

> [!IMPORTANT]
> **Hostnames.** If anything else already uses `curve-digitizer.openengtools.com` or `curve-digitizer-staging.openengtools.com`, the first deploy **takes that hostname over**; Part 1, step 6 shows how to check. To move staging later, change the `pattern` under `[[env.staging.routes]]` in `wrangler.toml` and the `url` in `.github/workflows/deploy-staging.yml`.

## What you get

| | Staging | Production |
|---|---|---|
| Address | https://curve-digitizer-staging.openengtools.com | https://curve-digitizer.openengtools.com |
| Also at | `curve-digitizer-staging.<your-subdomain>.workers.dev` | `curve-digitizer.<your-subdomain>.workers.dev` |
| Cloudflare Worker | `curve-digitizer-staging` | `curve-digitizer` |
| Updated when | anything is merged into `main` | you publish a release with a tag like `v0.5.0` |
| GitHub workflow | **Deploy staging** (`.github/workflows/deploy-staging.yml`) | **Release** (`.github/workflows/release.yml`) |

So: every merge lands on staging automatically, you look at it there, and production only changes when you deliberately publish a release.

The app is a static site served by Cloudflare Workers static assets (ADR 46). There is no server code: `pnpm build` writes everything to `apps/web/dist`, including the `_headers` file that sets cross-origin isolation, the CSP and asset caching, and `wrangler.toml` tells Wrangler (Cloudflare's deploy tool) to upload that folder. Why it is set up this way: ADR 48 in `docs/DECISIONS.md`.

### Words you will see

- **Repository (repo):** the project's code on GitHub, here https://github.com/Triya-Labs/curve-digitizer.
- **GitHub Actions / workflow:** small scripts GitHub runs for you on its own computers when something happens (a push, a tag). You see them under the repo's **Actions** tab.
- **Secret:** a password-like value stored in GitHub that workflows can use but nobody can read back.
- **Tag / release:** a tag is a name stuck on one commit, like `v0.5.0`. A GitHub *release* is a tag plus a title and notes; publishing a release creates its tag.
- **Cloudflare Worker:** the thing on Cloudflare that serves the site. We have two, one per environment.
- **Zone:** Cloudflare's word for a domain you have added to it, here `openengtools.com`.

---

## Part 1. Put openengtools.com on Cloudflare (once)

The custom addresses only work if `openengtools.com` is a zone in **the same Cloudflare account** as the Workers.

1. Go to https://dash.cloudflare.com and sign in.
2. You land on **Account home** (or click your account name at the top left). Look at the list of domains.
3. **If `openengtools.com` is listed with status Active:** skip to step 6.
4. **If it is not listed:** click **Add a domain** (also called **Onboard a domain**), type `openengtools.com`, keep **Quick scan for DNS records** selected, click **Continue**, choose the **Free** plan, click **Continue**, review the imported DNS records, click **Continue to activation**.
5. Cloudflare now shows **two nameservers** (like `ada.ns.cloudflare.com`). Sign in where you bought the domain (the registrar), find **Nameservers** for `openengtools.com`, choose **Custom nameservers**, replace the existing ones with Cloudflare's two, and save. Back in Cloudflare click **Check nameservers now**. Activation can take from minutes to a day; Cloudflare emails you when the zone is **Active**. Do not continue to Part 5 until it is.
6. **Check the two hostnames are free.** Click `openengtools.com` → **DNS** → **Records**. In the search box type `curve-digitizer`; that finds both `curve-digitizer` and `curve-digitizer-staging`.
   - Nothing found, or a record whose **Content** says `Worker` with the name `curve-digitizer` / `curve-digitizer-staging`: fine.
   - Any other record (for example a `CNAME` pointing to another site): that hostname is in use. Either pick another staging name (see the note at the top) or delete that record if you are sure it is unused. The deploy would replace it otherwise.

You do **not** need to add DNS records for the app yourself: each deploy creates them.

## Part 2. Create a Cloudflare API token and copy your Account ID (once)

The token lets GitHub deploy to your Cloudflare account and nothing else.

1. Open https://dash.cloudflare.com/profile/api-tokens (or click the person icon at the top right → **My Profile** → **API Tokens**. In the newer layout: **Manage account** → **Settings** → **User settings** → **API credentials** → **API tokens**).
2. Click **Create Token**.
3. Find the template **Edit Cloudflare Workers** and click **Use template** next to it.
4. At the top, click the pencil next to the token name and call it `GitHub Actions – curve-digitizer`.
5. Leave the **Permissions** as they are.
6. **Account Resources:** `Include` → pick **your account** from the dropdown.
7. **Zone Resources:** `Include` → `Specific zone` → `openengtools.com`.
8. Leave **Client IP Address Filtering** empty (GitHub's machines have changing addresses). **TTL** can stay empty (no expiry) or set an end date; if it expires, deploys fail with an authentication error and you make a new one.
9. Click **Continue to summary**, then **Create Token**.
10. Cloudflare shows the token **once**. Click **Copy** and keep this tab open until Part 3 is done. Never paste it into a file, an issue or a chat.
11. Now the Account ID: in a new tab go to https://dash.cloudflare.com → **Workers & Pages** (left menu, under **Compute**). On the right, under **Account details**, click the copy button next to **Account ID**. (Or press **Ctrl + K** / **Cmd + K** anywhere in the dashboard, type `Copy account ID` and press Enter.) It is a 32-character string of letters and digits.

## Part 3. Add both values as GitHub secrets (once)

1. Open https://github.com/Triya-Labs/curve-digitizer.
2. Click the **Settings** tab (gear icon, far right of the row of tabs under the repository name). If you do not see it, your account is not an admin of this repository: ask an owner of the Triya-Labs organization to do this part or make you an admin.
3. In the left sidebar, under **Security**, click **Secrets and variables** → **Actions**.
4. You are on the **Secrets** tab. Click the green **New repository secret** button.
5. **Name:** `CLOUDFLARE_API_TOKEN` (exactly, capitals and underscores). **Secret:** paste the token from Part 2 step 10. Click **Add secret**.
6. Click **New repository secret** again. **Name:** `CLOUDFLARE_ACCOUNT_ID`. **Secret:** paste the Account ID from Part 2 step 11. Click **Add secret**.
7. You should now see both names in the list under **Repository secrets**. GitHub never shows the values again; to change one, click the pencil next to it and paste a new value.

## Part 4. Turn off Cloudflare's own Git builds (once)

Until now Cloudflare built every push itself (Workers Builds) and put `main` straight into production. With the workflows in charge, that would still push every merge to production and skip the release step, so switch it off.

1. Cloudflare dashboard → **Workers & Pages** → click **curve-digitizer**.
2. Click **Settings**, then **Builds** (in the list on the left of the settings page).
3. Next to the connected repository, click **Disconnect** and confirm. If the page says no repository is connected (for example after the repository moved to the Triya-Labs organization), there is nothing to do.

The site stays online: disconnecting only stops new builds. Pull requests will no longer get the two "Workers Builds" checks; the normal CI checks stay.

## Part 5. First staging deploy

The next merge into `main` deploys staging by itself. To do it right now:

1. Open https://github.com/Triya-Labs/curve-digitizer → **Actions** tab.
2. In the left list click **Deploy staging**.
3. On the right click **Run workflow** → keep **Branch: main** → click the green **Run workflow**.
4. After a few seconds a new run appears. Click it to watch. It takes about 3 minutes. A green tick means it worked.
5. Open https://curve-digitizer-staging.openengtools.com. The very first time, the address can take a few minutes to start working while Cloudflare issues its certificate; the `workers.dev` address printed at the end of the **deploy to Cloudflare (staging)** step works straight away.

If the run is green but says **Staging not deployed** in a yellow box, the secrets from Part 3 are missing or misspelled.

## Part 6. Release to production

A release is: make sure the version number on `main` is the one you want, then publish a GitHub release whose tag is `v` + that number. The **Release** workflow refuses a tag that does not match the version or that is not on `main`, so a typo cannot reach users.

**Your first release** can be `v0.4.0`, which is the version on `main` today. It deploys what is already live, so it is a safe first try.

### 6a. Bump the version (every release after the first)

The simplest way: ask Claude in the project to "prepare release 0.5.0". That opens a pull request which moves the `## Unreleased` notes in `CHANGELOG.md` under a `## [0.5.0]` heading and sets `version` in `package.json` and `apps/web/package.json` (the app shows the latter). It gets merged into `main`, and staging updates. Check staging, then tag.

### 6b. Publish the release on github.com (no command line)

1. Open https://github.com/Triya-Labs/curve-digitizer.
2. On the right side of the repository home page click **Releases** (or go to https://github.com/Triya-Labs/curve-digitizer/releases). Click **Draft a new release**.
3. Click **Choose a tag**, type `v0.5.0` (your version with a `v` in front), and click **+ Create new tag: v0.5.0 on publish**.
4. **Target:** leave it on `main`.
5. **Release title:** `v0.5.0`. Click **Generate release notes** to fill the description, or paste the CHANGELOG section.
6. Leave **Set as a pre-release** unticked and click **Publish release**.
7. Go to the **Actions** tab. A **Release** run named `release v0.5.0` has started. It re-runs all checks (about 6 minutes) and then deploys. Green tick = production is updated.

### 6c. Or push the tag from a terminal

```sh
git fetch origin
git tag v0.5.0 origin/main
git push origin v0.5.0
```

The workflow starts the same way. You can still add notes later with **Releases** → **Draft a new release** → pick the existing tag.

## Part 7. Check that a deploy worked

- **GitHub:** the repository home page shows **Deployments** on the right; `staging` and `production` link to the live addresses and to the run that deployed them.
- **Cloudflare:** **Workers & Pages** → the Worker → **Deployments**. Production versions carry the tag (`v0.5.0`) and the message `release v0.5.0`; staging versions say `main <commit>`.
- **The site**, in a fresh browser profile (for example a new Chrome guest window):
  - `crossOriginIsolated` is `true` in the console (F12 → Console, type it, press Enter), and the response headers include `Cross-Origin-Embedder-Policy: require-corp` and the `Content-Security-Policy`.
  - The header shows **Ready offline for images** once the page has loaded, then **Ready offline** after opening a PDF.
  - With the network off (DevTools → Network → Offline), reload: the app loads, the open project is restored, and a PDF page can be cropped.
  - `/docs/calibration` loads directly.
  - The first line of a CSV export names the deployed version.

## Part 8. When something goes wrong

**Undo a bad release.** Fastest: Cloudflare dashboard → **Workers & Pages** → **curve-digitizer** → **Deployments** → on the previous good version click **⋯** → **Rollback**. Then fix `main` and release a new version.

**Delete a mistaken release or tag.** **Releases** → open it → **Delete** (bin icon). Then **Tags** (next to Releases) → the tag → **⋯** → **Delete tag**. From a terminal: `git push --delete origin v0.5.0`.

| Message in the failed run | What it means | Fix |
|---|---|---|
| `Tag does not match the app version` | The tag is not `v` + the version in `apps/web/package.json` | Delete the tag (above), merge the version bump first (6a), tag again |
| `Tag is not on main` | The tag points at a commit that was never merged | Delete the tag, tag a commit on `main` |
| `Cloudflare secrets missing` | Part 3 not done or names misspelled | Add the secrets, then on the failed run click **Re-run all jobs** |
| `Authentication error [code: 10000]` | Token wrong, expired, or missing a permission | Make a new token (Part 2), paste it over `CLOUDFLARE_API_TOKEN` (Part 3), re-run |
| `Could not find zone for openengtools.com` or a custom domain error | The domain is not Active in this Cloudflare account, or the token's **Zone Resources** does not include it | Finish Part 1; edit the token's zone resources |
| A check (lint, test, build) fails | The tagged commit does not pass CI | Fix on `main`, bump the version, release again |

**Notes for maintainers**

- Hostnames live only in `wrangler.toml`. Each deploy attaches exactly the custom domains listed there to its Worker and removes others, so add or change domains there, not in the dashboard.
- Check the config without deploying: `pnpm build`, then `npx wrangler@4 deploy --dry-run --env=""` (production) and `npx wrangler@4 deploy --dry-run --env staging` from the repository root.
- Do not add a `404.html` to `apps/web/public`: `not_found_handling = "single-page-application"` serves `index.html` for unknown paths, which is what `/docs/<page>` needs on a first visit.
- Wrangler is pinned in both workflows (`WRANGLER_VERSION`). Its usage reporting is off (`send_metrics = false` and `WRANGLER_SEND_METRICS=false`).
