# GenPulse — Autonomous Web-Verified Prediction Market

**GenPulse** is a decentralized, autonomous prediction market built on **GenLayer** using **Intelligent Contracts**. It eliminates centralized oracles and human dispute bottlenecks by enabling smart contracts to fetch real-time web data and reach AI-powered consensus on real-world event outcomes.

## Core Features
- **Oracle-Free Resolution:** Directly queries public web sources via GenLayer's `gl.get_webpage` capability to verify outcomes.
- **Equivalence Principle Consensus:** Uses non-deterministic LLM evaluation (`gl.eq_principle_prompt_comparative`) across validators to ensure tamper-proof settlement.
- **Simple Market Lifecycle:** Supports market creation, binary (`YES` / `NO`) position placement, and automated resolution.

## Project Structure
```text
genpulse/
├── contracts/
│   └── genpulse.py      # GenLayer Python Intelligent Contract
├── index.html           # Lightweight interactive frontend interface
└── README.md            # Project documentation
