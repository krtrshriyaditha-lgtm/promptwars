# KinShield — Cloned Voice & Family Emergency Scam Shield

Built for **PromptWars x Quad Bengaluru (Fraud Shield: Fighting AI-Powered Scams)**.

## The Problem (Stage 02: "The Hook")
Scams in India increasingly use **AI-cloned voices** of a son, daughter, or relative paired with high-stress emergencies (car accidents, fake arrests, hospital admissions) to trigger panic. Non-tech-savvy parents and families are pressured to stay on the line, keep it secret, and send money via UPI before verifying.

## How KinShield Stops It Before Money Moves
1. **In-the-Moment Live Call & Voice Note Check**:
   - **Listen Live** via browser speech recognition (put the call on speakerphone) or **Upload a Voice Note / Call Clip** for Web Audio API acoustic telemetry (silence gating & loudness variance).
   - **Real-Time Hook Detection**: Highlights psychological manipulation tactics in plain English—Urgency & Countdown Pressure, Secrecy & Isolation, Unverified UPI/Payment Bypass, Emergency Bait, and Voice-Clone Excuses (*"bad signal"*, *"sore throat"*, *"broken phone"*).
   - **Optional Gemini 2.5 Flash Deep Check**: Works 100% locally with zero API keys required, with an optional Gemini API key setting for deeper contextual analysis.
2. **Calm 3-Step Intervention**:
   - Replaces panic with clear instructions: *Stop & Hang Up*, *Verify with your Family Safe-Word*, and *Exact Words to Say Aloud*.
3. **Family Safe-Word Vault**:
   - Store trusted family numbers, secret safe-words, and backup memory questions locally in the browser—something an AI voice clone trained on social media audio can never guess.
4. **Senior-Friendly Large Text Mode & India Helpline (`1930`)**:
   - One-tap large text mode for elderly parents and quick access to India's National Cybercrime Helpline (`1930` / `cybercrime.gov.in`).

## Tech Stack
- React + Vite + Tailwind CSS
- Browser Web Speech API & Web Audio API
- Optional Google Gemini 2.5 Flash REST integration

## Run Locally
```bash
npm install
npm run dev
```
