// utils/aiBuddy.js
// =======================================================
// 🧠 AI Buddy Logic — Emotional Messages + Notifications
// =======================================================

import * as Notifications from 'expo-notifications';

const EMOTION_PHRASES = {
  happy: [
    "You’re absolutely smashing it today!",
    "You’re doing amazing, keep that smile going!",
    "Nice work! Every peso saved is a peso earned!",
    "Your spending is super chill — love that energy.",
    "Balanced and bright! Just the way we like it.",
  ],
  love: [
    "Your spending and saving are totally in harmony!",
    "I can feel the love between you and your wallet.",
    "Smooth, steady, and full of care — nice work!",
    "You’re nurturing your goals gently, I love it.",
    "You’re handling your money with real grace.",
  ],
  anxious: [
    "Hmm, we’re halfway through — stay cautious and steady.",
    "Careful now, you’ve spent about half your budget!",
    "We’re at the midpoint — let’s pace ourselves.",
    "Still okay, but awareness matters now.",
    "Halfway! Let’s make sure we end strong.",
  ],
  sad: [
    "You’ve been spending carelessly — let’s slow down.",
    "Maybe it’s time to pause and think before the next purchase.",
    "We’re slipping a bit — stay mindful!",
    "Take a breath; awareness is the first step to control.",
    "Let’s be more careful; you can do this!",
  ],
  angry: [
    "Whoa, we overspent — let’s not make it a habit!",
    "You’ve gone over budget — time to cool off.",
    "Budget breach detected! Let’s recover tomorrow.",
    "The wallet’s crying — deep breaths, we’ll fix it.",
    "Big overspend — but hey, lessons learned.",
  ],
};

// =======================================================
// 🔔 Notification Helper
// =======================================================
async function sendAIBuddyNotification(title, body) {
  await Notifications.requestPermissionsAsync();
  await Notifications.scheduleNotificationAsync({
    content: { title, body },
    trigger: null,
  });
}

// =======================================================
// 🧠 Generate emotional message based on spending ratio
// =======================================================
export function generateEmotionalMessage({ name, total, dailyLimit, currencySymbol }) {
  const ratio = Math.min(total / dailyLimit, 2);
  const remaining = Math.max(dailyLimit - total, 0);
  const user = name || 'friend';

  let emotion;
  if (ratio === 0) emotion = 'happy'; // no spending = calm start
  else if (ratio < 0.4) emotion = Math.random() < 0.5 ? 'happy' : 'love'; // low spending = happy/love
  else if (ratio >= 0.4 && ratio < 0.6) emotion = 'anxious'; // halfway = anxious
  else if (ratio >= 0.6 && ratio < 1) emotion = 'sad'; // careless
  else emotion = 'angry'; // overspent

  const phrases = EMOTION_PHRASES[emotion];
  const randomMessage = phrases[Math.floor(Math.random() * phrases.length)];

  const message = randomMessage
    .replace('{user}', user)
    .replace('{currency}', currencySymbol)
    .replace('{remaining}', remaining.toLocaleString());

  // Trigger system notification when emotion changes significantly
  sendAIBuddyNotification(`AI Buddy is ${emotion}!`, message);

  return { text: message, emotion };
}

// =======================================================
// 🔁 Start AI Buddy Loop (no structure change)
// =======================================================
export function startAIBuddy({
  setAiMessage,
  setAiEmotion,
  anim,
  userProfile,
  total,
  dailyLimit,
  currencySymbol,
  aiCycle,
  Animated,
}) {
  clearTimeout(aiCycle.current);

  const loop = () => {
    const { text, emotion } = generateEmotionalMessage({
      name: userProfile.name,
      total,
      dailyLimit,
      currencySymbol,
    });

    Animated.sequence([
      Animated.timing(anim.fadeAnim, { toValue: 0, duration: 250, useNativeDriver: false }),
      Animated.timing(anim.fadeAnim, { toValue: 1, duration: 400, useNativeDriver: false }),
    ]).start();

    setAiMessage(text);
    setAiEmotion(emotion);
    aiCycle.current = setTimeout(loop, 35000);
  };

  loop();
}
