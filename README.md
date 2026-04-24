# SRM Full Stack Engineering Challenge - Round 1

Node.js + Express implementation of:
- REST API: `POST /bfhl`
- Single-page frontend to submit input and view formatted output

## Features

- Exact validation for edge format: `X->Y` where `X` and `Y` are single uppercase letters.
- Handles:
  - invalid entries
  - duplicate edges (report once)
  - multi-parent rules (first parent wins, later discarded silently)
  - multiple disconnected groups
  - cycle detection per group
  - depth calculation for non-cyclic trees
  - summary generation with tie-break for `largest_tree_root`
- CORS enabled.
- JSON request limit and input size guard (`<= 50` entries).

## Project Structure

- `server.js` - API + static frontend serving
- `public/index.html` - frontend UI
- `public/styles.css` - UI styling
- `public/app.js` - frontend logic and rendering

## Setup

```bash
npm install
```

Create `.env` from `.env.example` and fill your real values:

```env
USER_FULLNAME=your name
USER_DOB_DDMMYYYY=17091999
EMAIL_ID=your.college.email@example.com
COLLEGE_ROLL_NUMBER=YOUR_ROLL_NUMBER
PORT=3000
```

> Note: The challenge expects your actual college email and roll number.

## Run

```bash
npm start
```

App will run at:
- `http://localhost:3000` (frontend)
- `http://localhost:3000/bfhl` (API)

## API Contract

### Request

`POST /bfhl`

```json
{
  "data": ["A->B", "A->C", "B->D"]
}
```

### Response

Returns:
- `user_id`, `email_id`, `college_roll_number`
- `hierarchies`
- `invalid_entries`
- `duplicate_edges`
- `summary`

## Quick Test (PowerShell)

```powershell
$body = @{ data = @('A->B','A->C','B->D','C->E','E->F','X->Y','Y->Z','Z->X','P->Q','Q->R','G->H','G->H','G->I','hello','1->2','A->') } | ConvertTo-Json -Depth 5
Invoke-RestMethod -Uri 'http://localhost:3000/bfhl' -Method Post -ContentType 'application/json' -Body $body | ConvertTo-Json -Depth 10
```

## Deployment

This project is ready for platforms like Render, Railway, or Vercel.

### Render / Railway
- Create a new Web Service from your GitHub repo.
- Build command: `npm install`
- Start command: `npm start`
- Add environment variables from `.env.example`.

`render.yaml` is included so Render can auto-detect service settings from the repo.

### Vercel (Node server)
- Deploy as a Node.js project.
- Ensure environment variables are configured.
- Use your deployed URL for both API and frontend.

## Submission Checklist

1. Hosted API base URL (`<your-url>/bfhl`)
2. Hosted frontend URL
3. Public GitHub repository URL
