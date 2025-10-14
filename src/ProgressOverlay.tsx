// ProgressOverlay.tsx
'use client'

import { useEffect, useMemo, useState } from 'react'
import Lottie from 'lottie-react'
import sandy from '@/assets/Sandy Loading.json'

type Stage = 'p1p2' | 'p2p3' | null

const CYCLE_MS = 2000 // 3 seconds per message

export function ProgressOverlay({ stage }: { stage: Stage }) {
    const [i, setI] = useState(0)

    const messages = useMemo(() => {
        if (stage === 'p1p2') {
            return [
                'Scanning your selections…',
                'Parsing fields & types…',
                'Fetching data from sources…',
                'Cleaning and validating records…',
                'Aligning time ranges…',
                'Merging into a single dataset…',
            ]
        }
        if (stage === 'p2p3') {
            return [
                'Designing analog candidates…',
                'Sweeping key parameters…',
                'Simulating response curves…',
                'Scoring fit and stability…',
                'Calibrating the model…',
                'Packaging results for review…',
            ]
        }

        return []
    }, [stage])

    // reset index when stage changes
    useEffect(() => { setI(0) }, [stage])

    useEffect(() => {
        if (!messages.length) return
        const id = setInterval(() => setI((n) => (n + 1) % messages.length), CYCLE_MS)
        return () => clearInterval(id)
    }, [messages])

    if (!stage) return null

    return (
        <div className="absolute inset-0 bg-background/70 backdrop-blur-sm flex items-center justify-center z-50">
            <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-md text-center shadow-lg">
                {/* Lottie */}
                <div className="mx-auto mb-4 w-24 h-24">
                    <Lottie animationData={sandy} loop autoplay style={{ width: '100%', height: '100%' }} />
                </div>

                {/* title */}
                <div className="text-base font-semibold text-foreground">
                    {stage === 'p1p2' ? 'Parsing & Fetching' : 'Generating Analog Data'}
                </div>

                {/* message (nice spacing, stable height, 3s come & go) */}
                <p
                    key={i}
                    className="mt-2 text-sm text-muted-foreground animate-fadeInOut min-h-[1.25rem] leading-5"
                >
                    {messages[i]}
                </p>
            </div>
        </div>
    )
}
