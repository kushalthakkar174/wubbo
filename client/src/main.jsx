import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { ReactLenis } from 'lenis/react';
import { MotionConfig } from 'motion/react';
import { AuthProvider } from './lib/auth';
import { ToastProvider } from './lib/toast';
import App from './App';
import './index.css';

// People who ask their OS for less motion get native scrolling and no movement animations.
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ReactLenis root options={{ lerp: 0.1, wheelMultiplier: 1, smoothWheel: !reduceMotion }}>
        <MotionConfig reducedMotion="user">
          <AuthProvider>
            <ToastProvider>
              <App />
            </ToastProvider>
          </AuthProvider>
        </MotionConfig>
      </ReactLenis>
    </BrowserRouter>
  </StrictMode>,
);
