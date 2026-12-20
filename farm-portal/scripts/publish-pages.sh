#!/usr/bin/env bash
# Publishes the Poultry Care portal to GitHub Pages: builds, then pushes dist/ to the main branch of
# NigeriaStudentCenter/poultry-care (Pages serves that branch). Run from anywhere:  bash farm-portal/scripts/publish-pages.sh
set -euo pipefail
cd "$(dirname "$0")/.."
npm run build
tmp=$(mktemp -d)
git clone --quiet https://github.com/NigeriaStudentCenter/poultry-care.git "$tmp"
find "$tmp" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -R dist/. "$tmp"/
touch "$tmp/.nojekyll"
cd "$tmp"
git add -A
git diff --cached --quiet && { echo "No changes."; exit 0; }
git commit -q -m "Publish Poultry Care $(date -u +%Y-%m-%dT%H:%MZ)"
git push --quiet origin HEAD:main
echo "Published: https://nigeriastudentcenter.github.io/poultry-care/"
