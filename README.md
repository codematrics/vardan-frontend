# Vardan Audiology: client

The screens, audiogram and printed sheets, in React (Vite). It needs the API from the separate server repository.

```
npm install
npm run dev       # http://localhost:5173, sends /api to http://127.0.0.1:4100
npm run build     # makes dist/, which the server's "npm start" serves
```

Set the `API_URL` environment variable if the API runs somewhere else during development.

`shared/audiology.js` and `shared/billing.js` are also in the server repository. **Change both copies together.**
