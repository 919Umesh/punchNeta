# Punch Face

A fun, fast-paced face-punching tapping game built with Next.js. Pick a face (or upload your own), then tap as many flying faces as you can in 60 seconds.

## Features

- **7 default faces** to punch — or upload any photo from your device
- **60-second timed rounds** with combo multipliers for rapid taps
- **Physics-based face bubbles** that arc across a boxing ring arena
- **Hit effects** — screen shake, star particles, glove smash animations
- **Combo system** — chain quick hits to build combos (5x, 10x, UNSTOPPABLE!)
- **Share your score** — share results as an image or copy to clipboard
- **Mobile-friendly** — works with both tap and click

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to play.

## Tech Stack

- **Next.js** (App Router)
- **React** with hooks and refs for game loop
- **Tailwind CSS** for styling
- **react-icons** for UI icons

## Project Structure

```
punch-face/
├── public/
│   ├── images/          # Default face images
│   └── favicon.svg      # Boxing glove favicon
├── src/app/
│   ├── page.tsx         # Game logic and UI
│   ├── layout.tsx       # Root layout and metadata
│   └── globals.css      # Styles and animations
└── package.json
```

## Deployment

```bash
npm run build
```

Deploy to Vercel, Netlify, or any platform that supports Next.js.

---

*Parody game for fun. No real people are harmed.*
