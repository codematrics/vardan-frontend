# Vardan Audiology: client

The screens, audiogram and printed sheets, in React (Vite). It needs the API from the separate server repository.

```
npm install
npm run dev       # http://localhost:5173, sends /api to the development server on port 4101
npm run build     # makes dist/, which the server's "npm start" serves
```

Set the `API_URL` environment variable if the API runs somewhere else during development.

## Free online demo (Vercel)

Import this repository in Vercel as a Vite project. `vercel.json` sends `/api` to the backend:
change `https://vardan-backend.vercel.app` there if your backend has another address. The server's README has the rest.

## Branches and environments

| Branch | Environment | What it is for |
|---|---|---|
| `develop` | development | Daily work. New features come together here. |
| `staging` | staging | Trying a release before the clinic gets it. |
| `main` | production | What the clinic uses. Only tested code. |

1. Start from `develop`: `git switch develop`, `git pull`, `git switch -c feature/short-name`.
2. Commit, push the branch, and open a pull request into `develop`.
3. To release, open a pull request from `develop` into `staging` and try it there.
4. When it is right, open a pull request from `staging` into `main`.
5. Urgent fix: branch `hotfix/short-name` from `main`, merge it into `main`, then merge `main` back into `staging` and `develop`.

Merge releases with a merge commit, not a squash, so the three branches keep the same history.
GitHub Actions builds the client on every pull request and on every push to these three branches.
A change that needs both repositories uses the same branch name in each; release the server first.

The build is the same for every environment: the server decides which one it is.

## Rules shared with the server

`shared/audiology.js` and `shared/billing.js` are also in the server repository. **Change both copies together.**
