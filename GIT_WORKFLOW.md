# Git: authorize, branch, push, and open a PR

Use this checklist whenever you start work and ship it on GitHub.

---

## 1. One-time setup (who you are on Git)

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

Use the **same email** as your GitHub account (or the one verified on GitHub).

---

## 2. Authorize Git with GitHub

Pick **one** method.

### Option A — HTTPS + Personal Access Token (simple on Mac)

1. On GitHub: **Settings → Developer settings → Personal access tokens** → create a token with **repo** scope.
2. When `git push` asks for a password, paste the **token** (not your GitHub password).
3. Optional — save in Keychain so you are not prompted every time:

   ```bash
   git config --global credential.helper osxkeychain
   ```

### Option B — SSH keys (no password on each push after setup)

1. Generate a key (skip if you already have `~/.ssh/id_ed25519.pub`):

   ```bash
   ssh-keygen -t ed25519 -C "you@example.com" -f ~/.ssh/id_ed25519
   eval "$(ssh-agent -s)"
   ssh-add ~/.ssh/id_ed25519
   ```

2. Copy the public key and add it on GitHub: **Settings → SSH and GPG keys → New SSH key**.

   ```bash
   pbcopy < ~/.ssh/id_ed25519.pub
   ```

3. Point your repo at the SSH URL (example):

   ```bash
   cd /path/to/your/repo
   git remote set-url origin git@github.com:OWNER/REPO.git
   ```

4. Test:

   ```bash
   ssh -T git@github.com
   ```

---

## 3. Get the latest `main` (or your default branch)

```bash
cd /path/to/your/repo
git fetch origin
git checkout main
git pull origin main
```

---

## 4. Create a new branch and switch to it

Replace `my-feature` with a short, descriptive name (e.g. `harshad`, `fix-login`).

```bash
git checkout -b my-feature
```

You are now on `my-feature`; new commits go here.

---

## 5. Commit your work

```bash
git status
git add .
# or: git add path/to/file1 path/to/file2

git commit -m "Short, clear description of what changed"
```

---

## 6. Push the branch and set upstream (first push only)

```bash
git push -u origin my-feature
```

Later pushes on the same branch:

```bash
git push
```

---

## 7. Create a Pull Request (PR)

**In the browser**

1. Open the repo on GitHub, e.g. `https://github.com/OWNER/REPO`
2. You should see **“Compare & pull request”** for your pushed branch — click it.  
   Or: **Pull requests → New pull request** → choose `base` (usually `main`) and `compare` (`my-feature`).
3. Add title and description → **Create pull request**.

**With GitHub CLI** (if `gh` is installed and logged in)

```bash
gh auth login
gh pr create --base main --head my-feature --title "Your title" --body "What this PR does"
```

---

## Quick reference (happy path)

```bash
git checkout main && git pull origin main
git checkout -b my-feature
# … edit files …
git add .
git commit -m "Describe the change"
git push -u origin my-feature
# Then open GitHub and create the PR from my-feature → main
```

---

## If something goes wrong

- **Rejected push:** run `git pull --rebase origin my-feature` (or `git pull origin main` and merge/rebase as your team prefers), fix conflicts, then `git push` again.
- **Wrong branch:** `git branch` (see current), `git checkout other-branch` to switch.
- **Undo last commit but keep files:** `git reset --soft HEAD~1`
