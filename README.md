# GenPulse — Autonomous Web-Verified Consensus Oracle

GenPulse is an Intelligent Contract built on GenLayer (`contracts/genpulse.py`) paired with an interactive React + TypeScript frontend (`frontend/`) powered by `genlayer-js`.

## Contract Call Path & Architecture
- **Intelligent Contract (`contracts/genpulse.py`):** Implements `GenPulseOracle` with `analyze_narrative(topic, source_url)` to fetch live web sources (`gl.nondet.web.render`), evaluate sentiment via LLMs (`gl.nondet.exec_prompt`), and reach validator consensus (`gl.eq_principle.strict_eq`).
- **Interactive Frontend (`frontend/`):** Uses `genlayer-js` (`frontend/src/lib/genlayer.ts`) to execute real on-chain `writeContract` (`analyze_narrative`) and `readContract` (`get_analysis`, `get_total_queries`) calls.

## Running Locally
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
