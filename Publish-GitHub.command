#!/bin/bash
# Publishes the public Project Hanzi repo, the two release ZIPs and the Pages app.
set -euo pipefail
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
export GH_HOST=github.com
cd "$(dirname "$0")"
owner=aryanpabaa-art
repo="$owner/Project-Hanzi"
remote="https://github.com/$repo.git"
url="https://github.com/$repo"
fail(){ echo "$*" >&2; exit 1; }
echo "Publishing the committed Hanzi source, web app and downloads publicly at $url"
if ! command -v gh >/dev/null; then
    echo "This publisher needs the official GitHub CLI."
    if command -v brew >/dev/null && test -t 0; then
        read -r -p 'Install GitHub CLI with Homebrew? [y/N] ' answer
        [[ "$answer" == y || "$answer" == Y ]] || exit 1
        brew install gh
    else
        fail "Install GitHub CLI from https://cli.github.com/ and run this file again."
    fi
fi
if ! gh auth status --hostname github.com >/dev/null 2>&1; then
    gh auth login --web --hostname github.com --git-protocol https
fi
test "$(gh api user --jq .login)" = "$owner" || fail "Sign in as $owner before publishing."
if test -f Hanzi.bundle; then
    source_dir="$PWD/Hanzi.bundle"
elif test -d .git; then
    source_dir="$PWD"
    test "$(git branch --show-current)" = main || fail "Select main."
    test -z "$(git status --porcelain --untracked-files=no)" || fail "Commit your tracked changes first."
else
    fail "Keep this file with Hanzi.bundle and the release folder."
fi
assets="$PWD/release"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
git clone -q --no-local --branch main "$source_dir" "$tmp/hanzi"
cd "$tmp/hanzi"
cmp "$assets/SHA256SUMS.txt" SHA256SUMS.txt || fail "Archive list differs from the committed version."
(cd "$assets" && shasum -a 256 -c SHA256SUMS.txt)
test -f docs/.nojekyll && test -f docs/index.html || fail "Missing the web app."
tag="v$(python3 -c 'import json; print(json.load(open("package.json"))["version"])')"
git remote remove origin
git remote add origin "$remote"
git config user.name "Project Hanzi"
git config user.email "235589563+aryanpabaa-art@users.noreply.github.com"
git config credential.https://github.com.helper ''
git config --add credential.https://github.com.helper '!gh auth git-credential'
if ! gh api "repos/$repo" --silent >/dev/null 2>&1; then
    gh repo create "$repo" --public --description "Mandarin from the first tone. Offline flashcards, dictionary and guided handwriting for Mac, iPhone and the web."
fi
test "$(gh api "repos/$repo" --jq '.visibility')" = public || fail "The repository already exists and is not public. Its visibility was left unchanged."
refs="$(git ls-remote --heads origin)"
if test -n "$refs"; then
    git fetch --quiet origin main
    if git merge-base --is-ancestor main origin/main; then
        git diff --quiet main origin/main -- . ':(exclude)GitHub-README.md' || fail "The remote is newer. Review it first."
        git merge --ff-only origin/main
    elif git merge-base --is-ancestor origin/main main; then
        : # Normal fast-forward.
    elif test "$(git ls-tree -r --name-only origin/main)" = README.md && test "$(git rev-list --count origin/main)" = 1; then
        git show origin/main:README.md > GitHub-README.md
        git add GitHub-README.md
        git commit -qm "Preserve the starter README"
        git merge --allow-unrelated-histories -s ours --no-edit origin/main
    else
        fail "The repository contains unrelated changes. No push was attempted."
    fi
fi
head="$(git rev-parse HEAD)"
prior="$(git ls-remote origin "refs/tags/$tag" | cut -f1)"
test -z "$prior" || test "$prior" = "$head" || fail "Version already tagged at a different commit."
git push origin HEAD:refs/heads/main
test "$head" = "$(git ls-remote origin refs/heads/main | cut -f1)" || fail "Could not verify main."
echo "Source verified at $url/commit/$head"
if ! gh release view "$tag" -R "$repo" >/dev/null 2>&1; then
    gh release create "$tag" -R "$repo" --target "$head" --title "Hanzi ${tag#v}" --notes-file RELEASE.md \
        "$assets/Hanzi-Mac.zip" "$assets/Hanzi-Offline.zip" "$assets/SHA256SUMS.txt"
fi
test "$(gh release view "$tag" -R "$repo" --json isDraft --jq .isDraft)" = false || fail "Release is still a draft. Inspect it in GitHub Releases."
mkdir "$tmp/downloaded"
gh release download "$tag" -R "$repo" -D "$tmp/downloaded" -p Hanzi-Mac.zip -p Hanzi-Offline.zip -p SHA256SUMS.txt
cmp "$tmp/downloaded/SHA256SUMS.txt" SHA256SUMS.txt
(cd "$tmp/downloaded" && shasum -a 256 -c SHA256SUMS.txt)
echo "Public downloads verified at $url/releases/tag/$tag"
if ! gh api "repos/$repo/pages" --silent >/dev/null 2>&1; then
    gh api -X POST "repos/$repo/pages" -f 'source[branch]=main' -f 'source[path]=/docs' --silent
fi
test "$(gh api "repos/$repo/pages" --jq '.source.branch + .source.path')" = main/docs || fail "Review the existing GitHub Pages configuration. It was left unchanged."
echo "Web app configured. GitHub Pages can take a few minutes to deploy."
gh api "repos/$repo/pages" --jq '.html_url'
