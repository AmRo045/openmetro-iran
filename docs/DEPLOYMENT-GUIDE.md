# Static deployment

## First run

1. Extract the delivery. Use openmetro-iran as the repository root, including the hidden .github directory. Keep the adjacent preview and reference folders outside the repository.
2. Use Node 24.14+ on the 24.x line. Run the following in the project directory.

~~~sh
npm ci
npm run dev
~~~

For a production check run the commands below. The local browser tests host the build under /demo/ with no rewrite rules.

~~~sh
npm run check
npx playwright install chromium --only-shell
npm run e2e
npm run preview
~~~

The supplied preview is already compiled and has no GitHub destination. To try it from the extraction root on Windows with Python installed, run

~~~powershell
py -m http.server 8080 --bind 127.0.0.1 --directory preview
~~~

Visit [localhost](http://127.0.0.1:8080/). On systems with python3, replace py with python3. Use a fresh browser profile or close old tabs after rebuilding to allow a waiting worker to activate.

## Publish from GitHub

1. Record the owner's code license decision and verify attribution. Use a repository with main as its default branch and Issues enabled. Set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**. Permit the main branch in the github-pages environment.
2. Push the contents of openmetro-iran to main. The [workflow](../.github/workflows/pages.yml) supplies VITE_REPOSITORY from github.repository, installs the lockfile, validates data and schema drift, checks types and lint, runs unit tests, builds and runs Playwright. Pull requests cannot deploy. A successful main build uploads only dist and deploys with Pages and OIDC permissions. See the [official workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
3. Check the deployment URL from Actions. Open a fragment like #station=tajrish, refresh, test the station edit and report destinations, and verify offline reload. Do not send a real test issue to a public project.
4. For a custom domain, configure DNS, the Pages domain and HTTPS in repository settings. Vite uses relative asset URLs. Scope and manifest start at the current directory. Each installation should have its own directory. Do not rewrite missing JS or JSON to index.html.
5. On another static host, set VITE_REPOSITORY to the desired owner/repo before building, or leave it unset to disable remote actions. No token belongs in any VITE variable. Serve the full dist folder with JS, JSON, CSS, font and webmanifest MIME types. Use revalidation for index.html, sw.js and data files. Hashed bundles can use long cache lifetimes.

Revert a faulty data change with a reviewed commit on main. The next passing deployment creates a different cache version. Close all older app tabs when prompted. Service workers require HTTPS or localhost. No remote deployment, repository creation, DNS update or live issue submission was performed in R01.
