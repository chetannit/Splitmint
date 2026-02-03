# SplitMint — Your Gateway to Karbon

SplitMint is a MERN (MongoDB, Express, React, Node.js) expense splitting platform that supports groups, participants, flexible split modes, balance summaries, and search/filters.

## Features

- Email/password authentication
- Groups with max 3 participants + primary user
- Participant management (name, optional color/avatar)
- Expenses with equal, custom amount, or percentage splits
- Balance engine with settlement suggestions
- Summary cards, ledger, and transaction history
- Filters by text, participant, date, and amount

## Project Structure

- client/ — React (Vite)
- server/ — Express + MongoDB

## Environment

Create a .env file in server/ using server/.env.example.

## Run locally

1. Install server dependencies
   - In server/: npm install
2. Install client dependencies
   - In client/: npm install
3. Start server
   - In server/: npm run dev
4. Start client
   - In client/: npm run dev

## Notes

- Update VITE_API_URL in client if the API is hosted elsewhere.
