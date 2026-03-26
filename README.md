# Emotion Lens - Multimodal Emotion Detection System

A real-time emotion detection system that analyzes emotions across three modalities:
- **Video**: Face emotion detection using face-api.js
- **Audio**: Speech emotion recognition using Web Speech API
- **Text**: Sentiment analysis using lexicon-based analysis

## Features

✨ **Independent Modality Analysis** - Each modality operates independently with no fusion
📊 **Real-time Detection** - Live video emotion detection with canvas visualization
🎤 **Speech Recognition** - Convert speech to text and analyze emotional content
📝 **Text Sentiment** - Analyze sentiment of written text with confidence scores
📄 **PDF Reports** - Generate downloadable emotion analysis reports
💾 **History Tracking** - Store up to 5 recent analysis results
🎨 **Beautiful UI** - Modern dark-themed interface with animations

## Prerequisites

Before you can run this project, you need to install:

1. **Node.js** (v18 or higher) - [Download here](https://nodejs.org/)
2. **npm** (comes with Node.js) or use **pnpm/yarn** if preferred

## Installation & Setup

1. **Clone/Extract the project** to your desired location:
```bash
cd emotion-lens
```

2. **Install dependencies**:
```bash
npm install
```

3. **Start the development server**:
```bash
npm run dev
```

The application will open at `http://localhost:8080`

## Available Scripts

- `npm run dev` - Start the development server (Vite)
- `npm run build` - Build for production
- `npm run preview` - Preview the production build
- `npm run test` - Run unit tests (Vitest)
- `npm run test:ui` - Run tests with UI
- `npm run lint` - Run ESLint

## Usage

### Video Emotion Detection
1. Click "Start Camera" button
2. Allow camera access when prompted
3. Face detection and emotion analysis begins automatically
4. Detected emotion is displayed with confidence score

### Audio Emotion Detection
1. Click "Start Recording" button
2. Allow microphone access when prompted
3. Speak naturally
4. Stop recording and emotion analysis is performed
5. Results show detected emotion and confidence

### Text Sentiment Analysis
1. Enter text in the text area
2. Click "Analyze Sentiment"
3. View the sentiment (Positive/Negative/Neutral)
4. Read the reasoning for the classification
5. See detailed sentiment score breakdown

### Generate Reports
1. Complete at least one type of analysis (video, audio, or text)
2. Enter your name in the "Generate Report" section
3. Click "Download PDF Report"
4. Report saves locally with your analysis results

### Save to History
1. After completing analyses, click "Save" button in the header
2. Results are stored in browser's local storage
3. View recent results in the "Recent Results" panel
4. Clear history with the "Clear" button

## Browser Requirements

- **Modern Chrome/Edge/Firefox** (all features)
- Camera and Microphone access required for video/audio analysis
- WebGL support recommended for optimal face detection performance

## Technical Stack

- **Frontend**: React 18 + TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS + custom theme
- **Animation**: Framer Motion
- **UI Components**: shadcn/ui + Radix UI
- **Face Detection**: face-api.js (pre-trained models)
- **Speech Recognition**: Web Speech API (browser-native)
- **Sentiment Analysis**: sentiment.js library
- **PDF Generation**: jsPDF
- **State Management**: React Hooks + Context
- **Routing**: React Router v6
- **Testing**: Vitest
- **Linting**: ESLint

## Project Structure

```
emotion-lens/
├── src/
│   ├── components/       # React components
│   │   ├── ui/          # shadcn/ui components
│   │   ├── VideoEmotion.tsx
│   │   ├── AudioEmotion.tsx
│   │   ├── TextSentiment.tsx
│   │   ├── EmotionReport.tsx
│   │   ├── EmotionHistory.tsx
│   │   └── ...
│   ├── pages/           # Page components
│   │   ├── Index.tsx    # Main dashboard
│   │   └── NotFound.tsx
│   ├── types/           # TypeScript type definitions
│   │   ├── emotion.ts   # Emotion-related types
│   │   └── speech.d.ts  # Speech API types
│   ├── hooks/           # Custom React hooks
│   │   ├── useEmotionHistory.ts
│   │   └── use-toast.ts
│   ├── lib/             # Utility functions
│   │   └── utils.ts     # cn() utility for Tailwind
│   ├── test/            # Test files
│   ├── App.tsx          # Root App component
│   ├── main.tsx         # Entry point
│   ├── index.css        # Global styles
│   └── vite-env.d.ts
├── public/              # Static assets
├── package.json         # Dependencies
├── vite.config.ts       # Vite configuration
├── tsconfig.json        # TypeScript configuration
├── tailwind.config.ts   # Tailwind CSS configuration
└── README.md            # This file
```

## Key Dependencies

- `react@18.2.0` - UI library
- `vite@5.0.8` - Build tool
- `typescript@5.3.3` - Type safety
- `tailwindcss@3.4.1` - Styling
- `face-api.js@1.7.12` - Face detection
- `sentiment@1.1.2` - Sentiment analysis
- `jspdf@2.5.1` - PDF generation
- `framer-motion@10.18.0` - Animations
- `react-router-dom@6.22.0` - Routing
- `sonner@1.3.1` - Toast notifications
- `@radix-ui/*` - Accessible UI primitives
- `lucide-react@0.376.0` - Icons

## troubleshooting

### Camera not working
- Check browser permissions for camera access
- Ensure camera is not in use by another application
- Try a different browser

### Speech recognition not working
- Only supported in Chrome, Edge, and Firefox
- Some browsers require HTTPS (development uses HTTP)
- Check microphone permissions and availability

### Face detection models loading slowly
- Models are downloaded from CDN (first load only)
- Check internet connection
- Models are ~6MB total, may take time on slow connections

### Performance issues
- Face detection is CPU-intensive
- Consider closing unnecessary browser tabs
- Ensure adequate RAM available
- Try reducing video resolution if available

## Browser Feature Support

| Feature | Chrome | Firefox | Safari | Edge |
|---------|--------|---------|--------|------|
| Face API | ✅ | ✅ | ⚠️ | ✅ |
| Web Speech | ✅ | ✅ | ❌ | ✅ |
| getUserMedia | ✅ | ✅ | ✅ | ✅ |
| Canvas | ✅ | ✅ | ✅ | ✅ |
| LocalStorage | ✅ | ✅ | ✅ | ✅ |

## Performance Notes

- Face detection updates every 300ms to balance accuracy and performance
- Video results are throttled to max 1 update per second
- All emotion detection happens client-side (no server required)
- Browser-based processing preserves privacy

## Future Enhancements

- [ ] Real-time video/audio comparison
- [ ] Emotion fusion algorithms
- [ ] Extended emotion categories
- [ ] Confidence threshold filters
- [ ] Data export (JSON/CSV)
- [ ] Multi-face detection
- [ ] Live streaming support
- [ ] Mobile app version

## License

This project is provided as-is for educational and research purposes.

## Support

For issues or questions, please refer to the documentation or check console logs for detailed error messages.

---

**Created with ❤️ for emotion detection research**
