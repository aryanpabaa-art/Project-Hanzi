# Publishing Hanzi

The maintainer publishes to the public repository **aryanpabaa-art/Project-Hanzi**. GitHub Pages serves only the prepared static files in **main → /docs**. Release assets contain only the desktop app, the standalone HTML edition and checksums. No running backend is required. Keep the private FastAPI service, learner backups, signing keys and provider credentials outside this repository.

## Prepared release

Unzip the publisher package on macOS. Run **Publish-GitHub.command** from the extracted folder. The script uses Git, Python 3 and the [GitHub CLI](https://cli.github.com). If needed, sign in through the official GitHub browser flow. The publisher checks the account, creates a new public repository if missing and stops if the repository is private or contains unrelated changes. It never makes a private repository public.

The publisher pushes the committed branch, creates a GitHub Release with both ZIPs, downloads the assets again to check them, and enables Pages for the prepared web app. It never force-pushes. Existing releases are verified without overwriting them. If Pages needs configuring manually, open **Settings → Pages → Deploy from a branch** and select **main /docs**.

## New version from a checkout

1. Update the version in package.json, apple/Mac.plist, apple/iOS.xcconfig and RELEASE.md. Use a fresh version for every published build.
2. Run `npm install`, `npm test`, `npm run test:components` and `python3 -m pytest -q tests/test_api.py` after installing the development dependencies described in README.md.
3. Run `npm run build:pages`, then `ARCHS="arm64 x86_64" npm run build:mac` on a Mac with Apple Command Line Tools.
4. Run `python3 scripts/release.py`. Copy release/SHA256SUMS.txt to the repository root. Review `git status`, the staged changes and commit history for private information. Commit source, docs and the checksum file on main. Do not commit local release archives or backups.
5. Run `bash Publish-GitHub.command`. After the Pages build completes, check the web app in a signed-out browser. Confirm the install path on a real iPhone and select **More → Settings** to verify offline readiness. Open both downloads and check them with `shasum -a 256 -c SHA256SUMS.txt` in a directory containing the two ZIPs.

The native Mac app uses ad hoc signing. Public downloads may be blocked by Gatekeeper until the maintainer supplies Apple Developer ID signing and notarization. Use the web app for frictionless installation. The iPhone option is a Safari web app. The optional Xcode target requires Apple signing and separate device testing for native distribution.
