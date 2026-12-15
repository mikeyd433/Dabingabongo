#!/usr/bin/env bash
set -e

echo "==> Copying static site files..."
mkdir -p dist
cp index.html convert.html adventure.html login.html downloads.html style.css songs.json adventure.json downloads.json dist/ 2>/dev/null || true
[ -d images ]     && cp -r images     dist/
[ -d downloads ]  && cp -r downloads  dist/
[ -d songs ]      && cp -r songs      dist/
[ -d adventure ]  && cp -r adventure  dist/
[ -d touchsynth ] && cp -r touchsynth dist/
[ -d fonts ]      && cp -r fonts      dist/
[ -d js ]         && cp -r js         dist/

echo "==> Building React brainstorm app..."
cd brainstorm
npm install
npm run build
cd ..

echo "==> Building React harmony app..."
cd harmony
npm install
npm run build
cd ..

echo "==> Building Stroke Off app (pnpm)..."
cd strokeoff
# Stroke Off uses pnpm (see packageManager in package.json). Netlify's build image
# ships corepack with Node; enable it so the pinned pnpm is on PATH. Falls back to a
# global install if corepack can't be enabled. Vite emits straight to ../dist/strokeoff.
if ! command -v pnpm >/dev/null 2>&1; then
  corepack enable || npm install -g pnpm@10.33.0
fi
pnpm install --frozen-lockfile
pnpm build
cd ..

echo "==> Building The Delve (separate repo, pnpm)..."
# The Delve's source lives in its own repo — mikeyd433/PhoneDungeonBuilder — but
# it is served from this site at /delve, so it is fetched and built here rather
# than proxied from a second Netlify site. The repo is public, so no deploy key
# or token is needed.
#
# Cloned fresh each build rather than vendored as a submodule: a submodule would
# need a pointer-bump commit here every time The Delve changes, which is easy to
# forget and shows up as "I pushed but nothing deployed".
#
# The whole block is non-fatal on purpose. This site is mostly a music archive,
# and a broken commit in The Delve must not stop downloads.html and the song
# pages from deploying. A failed Delve build leaves the previous /delve in place.
(
  set -e
  rm -rf .delve-src
  # Defaults to main. Set DELVE_REF in the Netlify UI to build a branch instead,
  # which is how you put an unmerged change on the live site to look at.
  git clone --depth 1 --branch "${DELVE_REF:-main}" \
    https://github.com/mikeyd433/PhoneDungeonBuilder.git .delve-src
  cd .delve-src

  # Stroke Off and The Delve BOTH read VITE_SUPABASE_URL, and they are separate
  # Supabase projects — so a single Netlify variable of that name cannot serve
  # both, and whichever app it doesn't belong to would fail at runtime with no
  # build error to show for it.
  #
  # DELVE_SUPABASE_URL / DELVE_SUPABASE_PUBLISHABLE_KEY win for this build only
  # (this is a subshell, so nothing leaks back). Left unset, the shared names are
  # used as-is, which is the right answer if the two apps ever do share a project.
  export VITE_SUPABASE_URL="${DELVE_SUPABASE_URL:-$VITE_SUPABASE_URL}"
  export VITE_SUPABASE_PUBLISHABLE_KEY="${DELVE_SUPABASE_PUBLISHABLE_KEY:-$VITE_SUPABASE_PUBLISHABLE_KEY}"
  if ! command -v pnpm >/dev/null 2>&1; then
    corepack enable || npm install -g pnpm@10.33.0
  fi
  pnpm install --frozen-lockfile
  pnpm build
  cd ..
  mkdir -p dist/delve
  cp -r .delve-src/dist/. dist/delve/
  rm -rf .delve-src
) || echo "!! The Delve failed to build — skipping it and deploying the rest of the site."

echo "==> Building Not A Book Club (separate repo, pnpm)..."
# NABC's source lives in its own repo — mikeyd433/Not_A_Book_Club — but it is
# served from this site at /nabc, so it is fetched and built here the same
# way The Delve is above. The repo is public, so no deploy key or token is
# needed.
#
# Since this clones NABC fresh on every build, a push to NABC's own repo
# does NOT by itself trigger a new Netlify build here -- Netlify's GitHub
# integration only watches this repo's branch. A commit like this one
# (or the "Trigger deploy" button in Netlify's dashboard) is what actually
# picks up NABC's latest commits.
(
  set -e
  rm -rf .nabc-src
  # Defaults to main. Set NABC_REF in the Netlify UI to build a branch instead.
  git clone --depth 1 --branch "${NABC_REF:-main}" \
    https://github.com/mikeyd433/Not_A_Book_Club.git .nabc-src
  cd .nabc-src

  # NABC is its own Supabase project, distinct from Stroke Off's and The
  # Delve's, so it needs its own override pair the same way DELVE_* does —
  # a bare VITE_SUPABASE_URL/VITE_SUPABASE_ANON_KEY here would silently build
  # NABC against whichever app's project those shared names belong to.
  export VITE_SUPABASE_URL="${NABC_SUPABASE_URL:-$VITE_SUPABASE_URL}"
  export VITE_SUPABASE_ANON_KEY="${NABC_SUPABASE_ANON_KEY:-$VITE_SUPABASE_ANON_KEY}"
  if ! command -v pnpm >/dev/null 2>&1; then
    corepack enable || npm install -g pnpm@10.33.0
  fi
  pnpm install --frozen-lockfile
  pnpm build
  cd ..
  mkdir -p dist/nabc
  cp -r .nabc-src/dist/. dist/nabc/
  rm -rf .nabc-src
) || echo "!! Not A Book Club failed to build — skipping it and deploying the rest of the site."

echo "==> Done. Output in dist/"
