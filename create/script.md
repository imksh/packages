# `@imksh/create` — Local Test & Publish Cheatsheet

Quick reference for syncing templates, testing the CLI locally with `npm link`, and publishing `@imksh/create` to npm.

---

## 1. Sync & Link Locally

Run from `create/`:

```bash
# 1. Sync JS templates from TypeScript layers
npm run sync:templates

# 2. Link globally so `imksh` points to your local build
npm link
```

## 2. Test Scaffolded App

```bash
# Scaffold into a temporary directory
cd /tmp
imksh create test-app --template next-ts --skip-install --no-git

# Install & verify lint/build inside the generated app
cd /tmp/test-app
npm install
npm run lint
npm run build
```

> [!TIP]
> To test the derived JavaScript template as well, run `imksh create test-app-js --template next --skip-install --no-git`.

## 3. Clean Up & Unlink

```bash
# Remove temporary test project
rm -rf /tmp/test-app

# Unlink global symlink
npm unlink -g @imksh/create
```

---

## 4. Pre-Publish Check & Publish to npm

Run from `create/`:

```bash
# 1. Ensure JS templates are in sync with TypeScript
npm run sync:templates

# 2. Preview exact files included in the npm tarball
npm pack --dry-run

# 3. Verify npm authentication
npm whoami || npm login

# 4. Bump version (patch | minor | major)
npm version patch

# 5. Publish scoped package publicly
npm publish --access public
```

## 5. Push Release to GitHub

```bash
git push && git push --tags
```
