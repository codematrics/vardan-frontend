# Vardan Audiology: client

The screens, audiogram and printed sheets, in React (Vite). It needs the API from the separate server repository.

```
npm install       # Node 22 or newer
npm run dev       # http://localhost:5173, sends /api to the development server on port 4101
npm run build     # makes dist/, which the server's "npm start" serves
```

## Backend address

`BACKEND_URL` says which server gets the `/api` requests. The browser always calls `/api` on this site's own address.

| Where | Set in | Value |
|---|---|---|
| `npm run dev` | `.env.development` | `http://127.0.0.1:4101` |
| `npm run dev:staging` | `.env.staging` | `http://127.0.0.1:4102` |
| Vercel, `main` | Vercel, Production | the live backend |
| Vercel, other branches | Vercel, Preview | a staging backend with its own database |

For a change only on your PC, put `BACKEND_URL` in `.env.development.local`, which stays out of git.
On Vercel, `middleware.js` reads it for each request; redeploy after changing it.
Without a right `BACKEND_URL` the site shows a message instead of the sign-in page. These files go into git, so never put a password in them.

## Free online demo (Vercel)

Import this repository in Vercel and set `BACKEND_URL` to the backend's address, without `/api`. `vercel.json` has the rest of the settings,
and the server's README has the other steps.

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
