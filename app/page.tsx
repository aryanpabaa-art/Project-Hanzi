'use client'
import React, { useEffect } from 'react'
import { motion, MotionConfig } from 'framer-motion'
import { App } from '../ui/App'
import { useApp } from '../ui/base'
function Transition({ children }: { children: React.ReactNode }) {
  const animated = useApp().s.profile.motion
  return (
    <motion.div
      initial={animated ? { opacity: 0, y: 5 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
    >
      {children}
    </motion.div>
  )
}
export default function Page() {
  useEffect(() => {
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator)
      navigator.serviceWorker.register('/sw.js').catch(console.error)
  }, [])
  return (
    <MotionConfig reducedMotion="user">
      <App Transition={Transition} />
    </MotionConfig>
  )
}
