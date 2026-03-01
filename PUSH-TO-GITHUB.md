# Push to GitHub — 3 steps

## 1. Create the repo on GitHub
Go to https://github.com/new
- Name it: `swarm-canvas`
- Keep it Private
- Do NOT add README or .gitignore (we have them already)
- Click "Create repository"

## 2. Copy the repo URL
It will look like: https://github.com/YOUR-USERNAME/swarm-canvas.git

## 3. Run these commands in Terminal inside the swarm-canvas folder

```bash
git init
git add .
git commit -m "🚀 Initial commit — Swarm Canvas MVP"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/swarm-canvas.git
git push -u origin main
```

That's it — your code is safe on GitHub forever.

## To update GitHub after making changes
```bash
git add .
git commit -m "describe what you changed"
git push
```
