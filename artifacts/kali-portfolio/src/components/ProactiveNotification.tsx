import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface ProactiveNotificationProps {
  title?: string;
  message?: string;
  timeout?: number;
}

export const ProactiveNotification: React.FC<ProactiveNotificationProps> = ({
  title = 'System Status',
  message = 'The system feels a bit heavy.',
  timeout = 4000,
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [currentTitle, setCurrentTitle] = useState(title);
  const [currentMessage, setCurrentMessage] = useState(message);

  useEffect(() => {
    const handleShow = (e: Event) => {
      const event = e as CustomEvent;
      setCurrentTitle(event.detail?.title || title);
      setCurrentMessage(event.detail?.message || message);
      setIsVisible(true);

      // Auto-hide after timeout
      const timeoutMs = event.detail?.timeout || timeout;
      const timer = setTimeout(() => {
        setIsVisible(false);
      }, timeoutMs);

      return () => clearTimeout(timer);
    };

    const handleHide = () => {
      setIsVisible(false);
    };

    window.addEventListener('proactive-alert-show', handleShow);
    window.addEventListener('proactive-alert-hide', handleHide);

    return () => {
      window.removeEventListener('proactive-alert-show', handleShow);
      window.removeEventListener('proactive-alert-hide', handleHide);
    };
  }, [title, message, timeout]);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: -20, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.9 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          style={{
            position: 'fixed',
            top: 20,
            right: 20,
            zIndex: 9998,
            background: 'rgba(20, 20, 30, 0.95)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            border: '1px solid rgba(100, 200, 255, 0.3)',
            borderRadius: 12,
            padding: '16px 20px',
            minWidth: 320,
            maxWidth: 400,
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.6), 0 0 20px rgba(100, 200, 255, 0.1)',
          }}
        >
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            {/* Icon */}
            <div
              style={{
                fontSize: 24,
                lineHeight: 1,
                flexShrink: 0,
                animation: 'pulse 2s ease-in-out infinite',
              }}
            >
              ⚡
            </div>

            {/* Content */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#64c8ff',
                  fontFamily: 'monospace',
                  letterSpacing: '0.03em',
                  marginBottom: 4,
                }}
              >
                {currentTitle}
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: 'rgba(255, 255, 255, 0.7)',
                  fontFamily: 'monospace',
                  lineHeight: 1.4,
                }}
              >
                {currentMessage}
              </div>
            </div>
          </div>

          {/* Animated progress bar */}
          <motion.div
            initial={{ scaleX: 1 }}
            animate={{ scaleX: 0 }}
            transition={{ duration: 4, ease: 'linear' }}
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              height: 2,
              background: 'linear-gradient(90deg, rgba(100, 200, 255, 0.8), rgba(100, 200, 255, 0.2))',
              transformOrigin: 'left',
              borderRadius: '0 0 12px 0',
            }}
          />
        </motion.div>
      )}

      <style>{`
        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.6;
          }
        }
      `}</style>
    </AnimatePresence>
  );
};

export default ProactiveNotification;
