# The Cozy Stitch frontend

The storefront uses React, Vite, React Router, and Framer Motion. It reads product, order, and authentication data from the Express API.

## Local development

1. Install frontend dependencies with `npm install` in this directory.
2. Copy `.env.example` to `.env`. The default `VITE_API_URL` points to the local API at `http://localhost:5000/api`.
3. Configure and start the backend and MySQL database as described in [`../DEPLOYMENT.md`](../DEPLOYMENT.md).
4. Start the frontend with `npm run dev`.

Available checks:

- `npm run lint`
- `npm run build`

For production configuration, SPA route fallback, database prerequisites, and Stripe setup, see [`../DEPLOYMENT.md`](../DEPLOYMENT.md).
