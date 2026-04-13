// ─── ProactiveMonitor: Watches OS state and triggers proactive AURA intelligence ────
// Monitors:
// 1. Window count: If > 10 open windows, triggers proactive alert about system being "heavy"
// 2. Suggests cleanup with 4-second timeout
// 3. Auto-hides if user doesn't respond

import { AuraServiceCallbacks } from './AuraService';

export interface ProactiveMonitorHandle {
  start: () => void;
  stop: () => void;
  reportWindowCount: (count: number) => void;
}

export function createProactiveMonitor(
  callbacks: AuraServiceCallbacks
): ProactiveMonitorHandle {
  let lastAlertTime = 0;
  let alertTimeoutId: NodeJS.Timeout | null = null;
  let ttsTimeoutId: NodeJS.Timeout | null = null;
  let isAlertActive = false;
  const ALERT_COOLDOWN = 30000; // 30 second cooldown between alerts
  const ALERT_TIMEOUT = 4000; // 4 second window for user response
  const WINDOW_THRESHOLD = 10;

  // Speak the proactive message
  const speakAlert = () => {
    try {
      window.speechSynthesis.cancel();
      
      const utterance = new SpeechSynthesisUtterance(
        "Sir, the system feels a bit heavy. Shall I close the background apps for you?"
      );
      utterance.lang = 'en-US';
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.volume = 0.8;

      window.speechSynthesis.speak(utterance);

      // Auto-cancel after 4 seconds
      ttsTimeoutId = setTimeout(() => {
        window.speechSynthesis.cancel();
      }, ALERT_TIMEOUT);
    } catch (e) {
      console.error('[ProactiveMonitor] TTS Error:', e);
    }
  };

  // Show UI notification
  const showNotification = () => {
    try {
      window.dispatchEvent(
        new CustomEvent('proactive-alert-show', {
          detail: {
            title: 'System Status',
            message: 'The system feels a bit heavy. Would you like to close background apps?',
            timeout: ALERT_TIMEOUT,
          },
        })
      );
    } catch (e) {
      console.error('[ProactiveMonitor] Notification Error:', e);
    }
  };

  // Hide notification and cancel TTS
  const hideNotification = () => {
    try {
      if (ttsTimeoutId) clearTimeout(ttsTimeoutId);
      window.speechSynthesis.cancel();
      window.dispatchEvent(new CustomEvent('proactive-alert-hide'));
    } catch (e) {
      console.error('[ProactiveMonitor] Hide Error:', e);
    }
  };

  const triggerAlert = () => {
    const now = Date.now();
    
    // Check cooldown
    if (now - lastAlertTime < ALERT_COOLDOWN) {
      return;
    }

    if (isAlertActive) {
      return;
    }

    lastAlertTime = now;
    isAlertActive = true;

    // Speak and show notification
    speakAlert();
    showNotification();

    // Auto-timeout after 4 seconds
    alertTimeoutId = setTimeout(() => {
      isAlertActive = false;
      hideNotification();
    }, ALERT_TIMEOUT);
  };

  return {
    start: () => {
      // Optionally poll window count (called from Desktop component)
    },

    stop: () => {
      if (alertTimeoutId) clearTimeout(alertTimeoutId);
      if (ttsTimeoutId) clearTimeout(ttsTimeoutId);
      hideNotification();
    },

    reportWindowCount: (count: number) => {
      if (count > WINDOW_THRESHOLD) {
        triggerAlert();
      } else if (count <= WINDOW_THRESHOLD && isAlertActive) {
        isAlertActive = false;
        hideNotification();
      }
    },
  };
}
