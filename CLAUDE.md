# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

NEIS Behavior Opinion Generator - A React web app for Korean school teachers to generate AI-powered student evaluations for the NEIS (National Education Information System). Teachers use this to write "행동특성 및 종합의견" (Behavioral Characteristics) and "과목별 세부능력 및 특기사항" (Subject-specific Achievements).

## Commands

```bash
npm install          # Install dependencies
npm run dev          # Start dev server (port 3000)
npm run build        # Build for production
npm run preview      # Preview production build
```

No test or lint scripts are configured.

## Tech Stack

- React 19 + TypeScript + Vite
- OpenAI API (gpt-4o-mini) for text generation
- Supabase for auth and database
- Tailwind CSS (CDN-loaded)

## Architecture

```
App.tsx                    # Main component, manages all state
├── components/
│   ├── AuthScreen.tsx     # Supabase login/signup
│   ├── RosterManager.tsx  # Class roster CRUD
│   └── StudentRow.tsx     # Individual student row with AI generation
├── services/
│   ├── openaiService.ts   # OpenAI API: generateStudentOpinion, generateSubjectOpinion, correctSpelling, refineText
│   └── supabaseClient.ts  # Supabase client init
└── utils/
    └── byteCount.ts       # NEIS byte counting (Hangul=3, English=1, newline=2)
```

## Key Concepts

**Two Modes:**
- BEHAVIOR (담임/행발): Homeroom teacher evaluations
- SUBJECT (교과/세특): Subject teacher evaluations

**Data Flow:**
1. User inputs student characteristics/activities and observations
2. OpenAI generates opinion text
3. Optional spelling correction and refinement
4. Real-time byte counting for NEIS character limits

**State Management:** All in App.tsx using React hooks. Separate state arrays for behavior vs subject students.

## Environment Variables

Required in `.env.local`:
```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
VITE_OPENAI_API_KEY=...
```

## Korean Context

This app is specifically for Korean schools. All AI prompts and UI are in Korean. The byte counting utility matches NEIS database requirements for Korean text.
