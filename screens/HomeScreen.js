// screens/HomeScreen.js
// =======================================================
// 📱 HOME SCREEN — Complete organized version (Restored Features)
// Includes: Profile, Achievements, AI Cat Buddy, Currency Modal, Instant Save Fix
// =======================================================

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Picker } from '@react-native-picker/picker';
import { useNavigation } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  DeviceEventEmitter,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import ConfettiCannon from 'react-native-confetti-cannon';
import AddExpenseForm from '../components/AddExpenseForm';
import ExpenseItem from '../components/ExpenseItem';
import { colors, gradients } from '../theme';
import { startAIBuddy } from '../utils/aiBuddy';




// =====================================================
// 🎉 SHOW "NEW DAY" MESSAGE ANIMATION
// =====================================================
function triggerNewDayMessage() {
  setShowNewDayMsg(true);
  Animated.sequence([
    Animated.timing(newDayAnim, {
      toValue: 1,
      duration: 600,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }),
    Animated.delay(3500),
    Animated.timing(newDayAnim, {
      toValue: 0,
      duration: 600,
      easing: Easing.in(Easing.ease),
      useNativeDriver: true,
    }),
  ]).start(() => {
    setShowNewDayMsg(false);
  });

  // 🐱 AI buddy reacts to new day
  setAiEmotion('love');
  setAiMessage('A new day begins! Let’s make new memories together 💖');
}




// =======================================================
// 🔹 CONSTANTS & STORAGE KEYS
// =======================================================
const STORAGE_KEY = '@together_expenses';
const DAILY_LIMIT_KEY = '@together_daily_limit';
const CURRENCY_KEY = '@together_currency';
const USER_PROFILE_KEY = '@together_user_profile';
const ACHIEVEMENTS_KEY = '@together_achievements';

const currencies = [
  { symbol: '₱', code: 'PHP', name: 'Philippine Peso' },
  { symbol: '$', code: 'USD', name: 'US Dollar' },
  { symbol: '€', code: 'EUR', name: 'Euro' },
  { symbol: '¥', code: 'JPY', name: 'Japanese Yen' },
];

const ALL_ACHIEVEMENTS = [
  { id: 'first', label: 'First Memory Added', icon: '🪙', description: 'You added your very first shared memory!' },
  { id: 'half', label: 'Halfway Spent', icon: '💸', description: 'You’ve spent 50% of your daily budget — keep an eye!' },
  { id: 'goal', label: 'Daily Limit Reached', icon: '🎯', description: 'You reached your daily spending limit.' },
  { id: 'saver', label: 'Smart Saver', icon: '🧘', description: 'You saved more than half your daily budget!' },
  { id: 'master', label: 'Budget Master', icon: '💰', description: 'Stayed under budget for 3 days straight.' },
  { id: 'consistent', label: 'Consistent Logger', icon: '🌍', description: 'Logged memories 5 days in a row.' },
];

// =======================================================
// 📅 HELPER — Get today's date key (YYYY-MM-DD)
// =======================================================
function getTodayKey() {
  return new Date().toISOString().split('T')[0];
}


// =======================================================
// 🔹 MAIN COMPONENT
// =======================================================
export default function HomeScreen() {
  const navigation = useNavigation();

  const [expenses, setExpenses] = useState([]);
  const [dailyLimit, setDailyLimit] = useState(2000);
  const [tempBudget, setTempBudget] = useState('2000');
  const [currency, setCurrency] = useState(currencies[0]);
  const [showCurrencyModal, setShowCurrencyModal] = useState(false);
  const [editingBudget, setEditingBudget] = useState(false);

  const [userProfile, setUserProfile] = useState({ name: '', avatar: '👤', image: null });
  const [showProfileModal, setShowProfileModal] = useState(false);

  const [achievements, setAchievements] = useState([]);
  const [selectedAchievement, setSelectedAchievement] = useState(null);
  const [showAchievementModal, setShowAchievementModal] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  const [aiMessage, setAiMessage] = useState('');
  const [aiEmotion, setAiEmotion] = useState('happy');

  // 🌅 New Day Animation
const [showNewDayMsg, setShowNewDayMsg] = useState(false);
const newDayAnim = useRef(new Animated.Value(0)).current;


  const fadeAnim = useRef(new Animated.Value(1)).current;
  const pulse = useRef(new Animated.Value(1)).current;
  const aiCycle = useRef(null);

  // =====================================================
// ⏰ AUTO RESET TODAY'S LIST AT MIDNIGHT + AI MESSAGE
// =====================================================
useEffect(() => {
  let midnightTimer;

  const scheduleMidnightReset = async () => {
    const now = new Date();
    const nextMidnight = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
      0, 0, 0, 0
    );
    const msUntilMidnight = nextMidnight.getTime() - now.getTime();

    // ⏳ Schedule refresh exactly at midnight
    midnightTimer = setTimeout(async () => {
      await AsyncStorage.setItem('@together_last_opened', getTodayKey());
      loadAll(); // Refresh expenses list instantly
      triggerNewDayMessage(); // 🎉 show message
      scheduleMidnightReset(); // Schedule next one automatically
    }, msUntilMidnight);
  };

  // Run once immediately
  (async () => {
    const todayKey = getTodayKey();
    const lastOpened = await AsyncStorage.getItem('@together_last_opened');
    if (lastOpened !== todayKey) {
      await AsyncStorage.setItem('@together_last_opened', todayKey);
      loadAll();
    }
    scheduleMidnightReset();
  })();

  return () => {
    if (midnightTimer) clearTimeout(midnightTimer);
  };
}, []);

  // =====================================================
  // 🔸 INITIAL LOAD
  // =====================================================
  useEffect(() => {
    loadAll();

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.05, duration: 1500, useNativeDriver: false }),
        Animated.timing(pulse, { toValue: 1.0, duration: 1500, useNativeDriver: false }),
      ])
    ).start();
  }, []);

  // =====================================================
// ⏰ AUTO RESET TODAY'S LIST AT MIDNIGHT
// =====================================================
useEffect(() => {
  const checkNewDay = async () => {
    const todayKey = getTodayKey();
    const lastOpened = await AsyncStorage.getItem('@together_last_opened');

    if (lastOpened !== todayKey) {
      // Save today's date
      await AsyncStorage.setItem('@together_last_opened', todayKey);
      // Force refresh of today's expenses
      loadAll();
    }
  };

  // Run immediately on load
  checkNewDay();

  // Recheck every minute (lightweight)
  const interval = setInterval(checkNewDay, 60000);
  return () => clearInterval(interval);
}, []);


  // =====================================================
  // 🧠 AI MESSAGE DATA COMPUTATION
  // =====================================================
  const todayKey = getTodayKey();
const todayExpenses = expenses.filter((e) => e.dateKey === todayKey);

  const total = todayExpenses.reduce((sum, e) => sum + parseFloat(e.amount || 0), 0);
  const ratio = Math.min(total / dailyLimit, 1);
  const remaining = Math.max(dailyLimit - total, 0);

  // =====================================================
  // 🔸 TRIGGER AI + ACHIEVEMENTS
  // =====================================================
  useEffect(() => {
    saveExpenses(expenses);

    startAIBuddy({
      setAiMessage,
      setAiEmotion,
      anim: { fadeAnim, pulse },
      userProfile,
      total,
      dailyLimit,
      currencySymbol: currency.symbol,
      aiCycle,
      Animated,
    });

    checkAchievements();
  }, [expenses, dailyLimit, currency, userProfile]);

  // =====================================================
  // 🧩 DATA LOADING & SAVING
  // =====================================================
  async function loadAll() {
    try {
      const [raw, limit, curr, profile, achieve] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEY),
        AsyncStorage.getItem(DAILY_LIMIT_KEY),
        AsyncStorage.getItem(CURRENCY_KEY),
        AsyncStorage.getItem(USER_PROFILE_KEY),
        AsyncStorage.getItem(ACHIEVEMENTS_KEY),
      ]);
      if (raw) setExpenses(JSON.parse(raw));
      if (limit) {
        setDailyLimit(parseInt(limit));
        setTempBudget(limit);
      }
      if (curr) setCurrency(JSON.parse(curr));
      if (profile) setUserProfile(JSON.parse(profile));
      if (achieve) setAchievements(JSON.parse(achieve));
    } catch (e) {
      console.warn('Load error', e);
    }
  }

  async function saveExpenses(updated) {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }

  async function saveProfile(profile) {
    await AsyncStorage.setItem(USER_PROFILE_KEY, JSON.stringify(profile));
    setUserProfile(profile);
  }

  async function saveAchievements(updated) {
    await AsyncStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(updated));
  }

  // =====================================================
  // 🧍 PROFILE HANDLING
  // =====================================================
  async function pickProfileImage() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission required', 'Please allow access to your photos.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
    });

    if (!result.canceled) {
      const updated = { ...userProfile, image: result.assets[0].uri };
      await saveProfile(updated);
    }
  }

  // =====================================================
  // 📍 LOCATION DETECTION
  // =====================================================
  async function getUserLocation() {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return 'Unknown';
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const addressData = await Location.reverseGeocodeAsync(loc.coords);
      if (addressData.length > 0) {
        const place = addressData[0];
        const locationString = `${place.city || ''}, ${place.region || ''}`.trim();
        return locationString || 'Unknown';
      }
      return 'Unknown';
    } catch {
      return 'Unknown';
    }
  }

  // =====================================================
  // 🏆 ACHIEVEMENTS CHECK
  // =====================================================
  function checkAchievements() {
    const newAchievements = [...achievements];
    let unlocked = false;
    const conditions = [
      { id: 'first', condition: expenses.length > 0 },
      { id: 'half', condition: ratio >= 0.5 },
      { id: 'goal', condition: ratio >= 1 },
      { id: 'saver', condition: ratio < 0.5 && expenses.length > 0 },
    ];
    conditions.forEach((a) => {
      if (a.condition && !newAchievements.includes(a.id)) {
        newAchievements.push(a.id);
        unlocked = true;
      }
    });
    if (unlocked) {
      setAchievements(newAchievements);
      saveAchievements(newAchievements);
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 2500);
    }
  }

  // =====================================================
  // 🧾 MAIN UI RENDER
  // =====================================================
  return (
    <View style={styles.container}>
      {/* ===== HEADER ===== */}
      <LinearGradient colors={gradients.romantic} style={styles.headerFixed}>
        <View>
          <Text style={styles.greeting}>{userProfile.name || 'Welcome'}</Text>
          <Text style={styles.sub}>
            {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
          </Text>
        </View>

        <TouchableOpacity onPress={() => setShowProfileModal(true)}>
          {userProfile.image ? (
            <Image source={{ uri: userProfile.image }} style={styles.profileImage} />
          ) : (
            <Text style={styles.avatar}>{userProfile.avatar}</Text>
          )}
        </TouchableOpacity>
      </LinearGradient>

      {/* ===== BODY ===== */}
      <ScrollView style={styles.scrollBody} contentContainerStyle={{ paddingTop: 130, paddingBottom: 120 }}>
        {/* 💰 DAILY BUDGET SECTION (Editable) */}
<View style={styles.budgetCard}>
  <Text style={styles.budgetTitle}>Daily Budget</Text>

  <TouchableOpacity style={styles.currencyTopBtn} onPress={() => setShowCurrencyModal(true)}>
    <Text style={styles.currencyTopLabel}>({currency.code})</Text>
  </TouchableOpacity>

  {editingBudget ? (
    <View style={styles.budgetEditBox}>
      <TextInput
        style={styles.budgetInput}
        keyboardType="numeric"
        value={tempBudget}
        onChangeText={setTempBudget}
        placeholder="Enter amount"
      />
      <TouchableOpacity
        style={[styles.saveBtn, { marginTop: 10 }]}
        onPress={async () => {
          const parsed = parseInt(tempBudget);
          if (!isNaN(parsed) && parsed > 0) {
            setDailyLimit(parsed);
            await AsyncStorage.setItem(DAILY_LIMIT_KEY, String(parsed));
            setEditingBudget(false);
          } else {
            Alert.alert('Invalid budget', 'Please enter a valid number.');
          }
        }}
      >
        <Text style={{ color: '#fff', fontWeight: '700' }}>Save</Text>
      </TouchableOpacity>
    </View>
  ) : (
    <TouchableOpacity onPress={() => setEditingBudget(true)}>
      <Text style={styles.budgetAmount}>
        {currency.symbol}
        {dailyLimit.toLocaleString()}
      </Text>
    </TouchableOpacity>
  )}

  <Text style={styles.remainingText}>
    Remaining: {currency.symbol}
    {remaining.toLocaleString()} / Spent: {currency.symbol}
    {total.toLocaleString()}
  </Text>

  <View style={styles.progressBarOuter}>
    <View style={[styles.progressBarInner, { width: `${ratio * 100}%` }]} />
  </View>
</View>


        {/* 📅 CALENDAR BUTTON */}
        <TouchableOpacity style={styles.calendarBtnBox} onPress={() => navigation.navigate('Calendar')}>
          <Text style={styles.calendarBtnText}>📅 Open Calendar</Text>
        </TouchableOpacity>

        {/* 💾 INSTANT SAVE FIX */}
        <AddExpenseForm
  onSave={async (item) => {
    const newItem = {
      ...item,
      dateKey: new Date().toISOString().split('T')[0],
      location: item.location || 'Detecting...',
      photoUri: item.photoUri || null, // 🖼️ include photo
    };

    const updated = [newItem, ...expenses];
    setExpenses([...updated]);
    saveExpenses(updated);

    getUserLocation().then(async (loc) => {
      if (loc && loc !== 'Unknown') {
        const refreshed = updated.map((e) =>
          e.id === newItem.id ? { ...e, location: loc } : e
        );
        setExpenses([...refreshed]);
        await saveExpenses(refreshed);
      }
    });
  }}
  currencySymbol={currency.symbol}
/>


        {/* 📸 TODAY'S MEMORIES */}
        <View style={styles.memories}>
          <Text style={styles.memTitle}>Today's Shared Memories</Text>
          {todayExpenses.length === 0 ? (
  <Text style={styles.emptySub}>✨ No memories yet</Text>
) : (
  todayExpenses.map((ex) => (
    <View key={ex.id} style={{ marginBottom: 12 }}>
      <ExpenseItem
        item={ex}
        onEdit={(u) => {
          const newList = expenses.map((e) => (e.id === u.id ? u : e));
          setExpenses(newList);
          saveExpenses(newList);
        }}
        onDelete={async (id) => {
          const updated = expenses.filter((e) => e.id !== id);
          setExpenses(updated);
          await saveExpenses(updated);
          DeviceEventEmitter.emit('expensesUpdated');
        }}
        currencySymbol={currency.symbol}
      />
    </View>
  ))
)}


        </View>
      </ScrollView>

      {/* 🐱 AI BUDDY */}
      <Animated.View style={[styles.aiBuddy, { opacity: fadeAnim, transform: [{ scale: pulse }] }]}>
        <Image
          source={
            aiEmotion === 'happy'
              ? require('../assets/happy.png')
              : aiEmotion === 'love'
              ? require('../assets/love.png')
              : aiEmotion === 'sad'
              ? require('../assets/sad.png')
              : aiEmotion === 'down'
              ? require('../assets/down.png')
              : aiEmotion === 'anxious'
              ? require('../assets/anxious.png')
              : require('../assets/angry.png')
          }
          style={styles.aiImage}
          resizeMode="contain"
        />
        <View style={styles.aiBubble}>
          <Text style={styles.aiText}>{aiMessage}</Text>
        </View>
      </Animated.View>

      {/* 🧍 PROFILE MODAL */}
      <Modal visible={showProfileModal} transparent animationType="slide">
        <View style={styles.modalBg}>
          <View style={styles.modalBoxLarge}>
            <Text style={styles.modalTitle}>Profile</Text>
            <TouchableOpacity onPress={pickProfileImage} style={styles.imagePickBtn}>
              {userProfile.image ? (
                <Image source={{ uri: userProfile.image }} style={styles.modalImage} />
              ) : (
                <Text style={styles.modalAvatar}>{userProfile.avatar}</Text>
              )}
            </TouchableOpacity>
            <TextInput
              placeholder="Enter name"
              style={styles.input}
              value={userProfile.name}
              onChangeText={(text) => setUserProfile({ ...userProfile, name: text })}
            />
            <TouchableOpacity
              style={styles.saveBtn}
              onPress={async () => {
                await saveProfile(userProfile);
                setShowProfileModal(false);
              }}
            >
              <Text style={{ color: '#fff', fontWeight: '700' }}>Save</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.saveBtn, { backgroundColor: colors.secondary, marginTop: 16 }]}
              onPress={() => {
                setShowProfileModal(false);
                navigation.navigate('Achievements', { achievements });
              }}
            >
              <Text style={{ color: '#fff', fontWeight: '700' }}>🏅 View Achievements</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.closeBtn} onPress={() => setShowProfileModal(false)}>
              <Text style={{ color: colors.primary }}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* 💱 CURRENCY MODAL */}
      <Modal visible={showCurrencyModal} transparent animationType="slide">
        <View style={styles.modalBg}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Select Currency</Text>
            <Picker
              selectedValue={currency.code}
              onValueChange={async (value) => {
                const selected = currencies.find((c) => c.code === value);
                await AsyncStorage.setItem(CURRENCY_KEY, JSON.stringify(selected));
                setCurrency(selected);
              }}
            >
              {currencies.map((c) => (
                <Picker.Item key={c.code} label={`${c.name} (${c.symbol})`} value={c.code} />
              ))}
            </Picker>
            <TouchableOpacity style={styles.closeBtn} onPress={() => setShowCurrencyModal(false)}>
              <Text style={{ color: colors.primary }}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {showConfetti && <ConfettiCannon count={60} origin={{ x: -10, y: 0 }} fadeOut />}
      {/* 🌅 NEW DAY MESSAGE OVERLAY */}
{showNewDayMsg && (
  <Animated.View
    style={{
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(255, 255, 255, 0.9)',
      justifyContent: 'center',
      alignItems: 'center',
      opacity: newDayAnim,
      zIndex: 99,
    }}
  >
    <Text style={{ fontSize: 22, fontWeight: '800', color: colors.primary, textAlign: 'center', marginBottom: 8 }}>
      🌅 A New Day Begins!
    </Text>
    <Text style={{ fontSize: 15, color: colors.mutedText, textAlign: 'center', width: '80%' }}>
      Let’s make new memories together 💖
    </Text>
  </Animated.View>
)}

    
    </View>
  );
}

// =======================================================
// 🎨 STYLES (same as before)
// =======================================================
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.lightBg },
  scrollBody: { flex: 1 },
  headerFixed: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    paddingTop: 48,
    paddingBottom: 22,
    paddingHorizontal: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  greeting: { fontSize: 24, fontWeight: '900', color: '#fff' },
  sub: { color: '#fff', marginTop: 4 },
  avatar: { fontSize: 30, backgroundColor: 'rgba(255,255,255,0.2)', padding: 6, borderRadius: 12 },
  profileImage: { width: 40, height: 40, borderRadius: 14 },
  budgetCard: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    marginHorizontal: 12,
    marginBottom: 10,
    elevation: 2,
  },
  budgetTitle: { fontWeight: '700', fontSize: 16, marginBottom: 6 },
  currencyTopBtn: { position: 'absolute', top: 14, right: 14, padding: 6 },
  currencyTopLabel: { color: colors.primary, fontWeight: '700', fontSize: 13 },
  budgetAmount: { fontSize: 28, fontWeight: '900', color: colors.primary },
  remainingText: { fontSize: 13, color: '#666' },
  progressBarOuter: {
    height: 8,
    backgroundColor: '#eee',
    borderRadius: 8,
    marginVertical: 6,
    overflow: 'hidden',
  },
  progressBarInner: { height: 8, backgroundColor: colors.primary },
  calendarBtnBox: {
    backgroundColor: colors.primary,
    marginHorizontal: 12,
    padding: 12,
    borderRadius: 8,
    marginBottom: 14,
  },
  calendarBtnText: { color: '#fff', fontWeight: '800', textAlign: 'center' },
  memTitle: { fontWeight: '800', fontSize: 16, marginBottom: 8 },
  emptySub: { color: colors.mutedText, textAlign: 'center', marginTop: 8 },
  memories: { marginTop: 12, paddingHorizontal: 12 },
  aiBuddy: {
    position: 'absolute',
    bottom: 20,
    left: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  aiImage: { width: 70, height: 70, marginRight: 10 },
  aiBubble: {
    flexShrink: 1,
    flexGrow: 1,
    backgroundColor: '#d0ecff',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    maxWidth: '90%',
    alignSelf: 'center',
  },
  aiText: { fontSize: 13, color: '#034672', flexWrap: 'wrap' },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalBox: { backgroundColor: '#fff', borderRadius: 20, padding: 20, width: '90%' },
  modalBoxLarge: { backgroundColor: '#fff', borderRadius: 20, padding: 20, width: '95%', maxHeight: '85%' },
  modalTitle: { fontSize: 18, fontWeight: '800', textAlign: 'center', marginBottom: 10 },
  modalDesc: { textAlign: 'center', color: colors.mutedText, marginBottom: 12 },
  input: { backgroundColor: '#f2f2f2', borderRadius: 10, padding: 10, marginVertical: 10 },
  imagePickBtn: { alignItems: 'center', marginBottom: 10 },
  modalImage: { width: 80, height: 80, borderRadius: 40 },
  modalAvatar: { fontSize: 60 },
  saveBtn: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 10,
    marginTop: 10,
    alignItems: 'center',
  },
  closeBtn: { marginTop: 8, alignItems: 'center' },
  budgetEditBox: { marginTop: 6 },
  budgetInput: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#f2e7f9',
    fontSize: 16,
  },
  memoryImage: {
  width: '100%',
  height: 180,
  borderRadius: 12,
  marginBottom: 8,
},

});
