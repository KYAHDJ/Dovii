// components/AddExpenseForm.js
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { colors } from '../theme';

export default function AddExpenseForm({ onSave, currencySymbol = '₱', compact = false }) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [mode, setMode] = useState('auto');
  const [manualLocation, setManualLocation] = useState('');
  const [locationName, setLocationName] = useState('Auto');
  const [loading, setLoading] = useState(false);
  const [photoUri, setPhotoUri] = useState(null);

  const fade = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 700,
        useNativeDriver: false,
      }),
      Animated.timing(slide, {
        toValue: 0,
        duration: 700,
        useNativeDriver: false,
      }),
    ]).start();
    detectIfAllowed();
  }, []);

  async function detectIfAllowed() {
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status === 'granted') await detectLocation();
    } catch (e) {}
  }

  async function detectLocation() {
    try {
      setLocationName('Detecting...');
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Lowest,
      });
      const [place] = await Location.reverseGeocodeAsync(pos.coords);
      const loc =
        place?.name || place?.city || place?.region || 'Current location';
      setLocationName(loc);
    } catch (e) {
      setLocationName('Unknown');
    }
  }

  // ===========================
  // 📸 Pick or Take Photo
  // ===========================
  async function pickPhotoOption() {
    Alert.alert(
      'Add Photo',
      'Choose a photo option',
      [
        {
          text: 'Take Photo 📷',
          onPress: async () => {
            const cameraPerm = await ImagePicker.requestCameraPermissionsAsync();
            if (!cameraPerm.granted) {
              Alert.alert('Permission needed', 'Please allow camera access.');
              return;
            }
            const result = await ImagePicker.launchCameraAsync({
              quality: 0.6,
            });
            if (!result.canceled) {
              setPhotoUri(result.assets[0].uri);
            }
          },
        },
        {
          text: 'Choose from Gallery 🖼️',
          onPress: async () => {
            const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (!permission.granted) {
              Alert.alert('Permission needed', 'Please allow photo access.');
              return;
            }
            const result = await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ImagePicker.MediaTypeOptions.Images,
              quality: 0.6,
            });
            if (!result.canceled) {
              setPhotoUri(result.assets[0].uri);
            }
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ],
      { cancelable: true }
    );
  }

  // ===========================
  // 💾 Validate and Save
  // ===========================
  function validateAndSubmit() {
    if (!name.trim()) {
      Alert.alert('Please add a title');
      return;
    }
    const parsed = parseFloat(amount);
    if (Number.isNaN(parsed) || parsed <= 0) {
      Alert.alert('Please enter a valid amount');
      return;
    }

    setLoading(true);
    const ts = Date.now();
    const d = new Date(ts);
    const dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(d.getDate()).padStart(2, '0')}`;
    const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const item = {
      id: ts.toString(),
      name: name.trim(),
      amount: Math.round(parsed),
      notes: notes.trim(),
      locationName: mode === 'auto' ? locationName : manualLocation.trim(),
      timestamp: ts,
      dateKey,
      time,
      photoUri, // 🖼️ include photo
    };

    onSave(item);

    // ✅ Reset form animation
    setTimeout(() => {
      Animated.sequence([
        Animated.timing(fade, { toValue: 0.6, duration: 140, useNativeDriver: false }),
        Animated.timing(fade, { toValue: 1, duration: 140, useNativeDriver: false }),
      ]).start(() => {
        setName('');
        setAmount('');
        setNotes('');
        setManualLocation('');
        setPhotoUri(null);
        setLoading(false);
        if (mode === 'auto') detectLocation();
      });
    }, 50);
  }

  // ===========================
  // 🧱 UI Render
  // ===========================
  return (
    <Animated.View
      style={[
        styles.card,
        compact && { padding: 12 },
        { opacity: fade, transform: [{ translateY: slide }] },
      ]}
    >
      <Text style={styles.title}>➕ Add Memory</Text>

      <TextInput
        placeholder="What happened? ✨"
        placeholderTextColor="#b59aae"
        style={styles.input}
        value={name}
        onChangeText={setName}
      />

      <View style={styles.row}>
        <Text style={styles.currency}>{currencySymbol}</Text>
        <TextInput
          placeholder="Amount"
          placeholderTextColor="#b59aae"
          style={[styles.input, styles.amountInput]}
          keyboardType="numeric"
          value={amount}
          onChangeText={(t) => setAmount(t.replace(/[^0-9]/g, ''))}
        />
      </View>

      <TextInput
        placeholder="Notes (optional)"
        placeholderTextColor="#b59aae"
        style={[styles.input, styles.notes]}
        value={notes}
        onChangeText={setNotes}
        multiline
      />

      <View style={styles.locationRow}>
        <Text style={styles.locLabel}>Location</Text>
        <View style={styles.toggleWrap}>
          <TouchableOpacity
            style={[styles.toggle, mode === 'auto' && styles.toggleActive]}
            onPress={() => setMode('auto')}
          >
            <Text
              style={[
                styles.toggleText,
                mode === 'auto' && styles.toggleTextActive,
              ]}
            >
              Auto
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toggle, mode === 'manual' && styles.toggleActive]}
            onPress={() => setMode('manual')}
          >
            <Text
              style={[
                styles.toggleText,
                mode === 'manual' && styles.toggleTextActive,
              ]}
            >
              Manual
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {mode === 'auto' ? (
        <View style={styles.autoRow}>
          <Text style={styles.locationPreview}>{locationName}</Text>
          <TouchableOpacity onPress={detectLocation} style={styles.smallBtn}>
            <Text>🔄</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <TextInput
          placeholder="Enter location"
          placeholderTextColor="#b59aae"
          style={styles.input}
          value={manualLocation}
          onChangeText={setManualLocation}
        />
      )}

      {/* 🖼️ Optional Photo Upload */}
      {photoUri ? (
        <View style={styles.photoPreviewBox}>
          <Image source={{ uri: photoUri }} style={styles.photoPreview} />
          <TouchableOpacity
            onPress={() => setPhotoUri(null)}
            style={styles.removePhotoBtn}
          >
            <Text style={{ color: colors.accent }}>Remove Photo</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity style={styles.photoBtn} onPress={pickPhotoOption}>
          <Text style={styles.photoBtnText}>📸 Add Photo (optional)</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity
        style={[styles.saveBtn, loading && { opacity: 0.7 }]}
        onPress={validateAndSubmit}
        disabled={loading}
      >
        <Text style={styles.saveText}>
          {loading ? 'Saving...' : 'Save Memory'}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#f6e6f6',
    elevation: 2,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.darkText,
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#faf0fb',
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  currency: {
    fontSize: 18,
    fontWeight: '900',
    color: colors.primary,
    marginRight: 10,
  },
  amountInput: { flex: 1 },
  notes: { minHeight: 64, textAlignVertical: 'top' },
  locationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  locLabel: { color: colors.mutedText, fontWeight: '700' },
  toggleWrap: { flexDirection: 'row' },
  toggle: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    marginLeft: 8,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#f3e6f7',
  },
  toggleActive: { backgroundColor: colors.primary },
  toggleText: { color: colors.mutedText, fontWeight: '700' },
  toggleTextActive: { color: '#fff' },
  autoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  locationPreview: { color: colors.mutedText },
  smallBtn: { padding: 8 },
  photoBtn: {
    backgroundColor: '#fff',
    borderColor: '#f2e7f9',
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
    marginTop: 6,
  },
  photoBtnText: { color: colors.primary, fontWeight: '700' },
  photoPreviewBox: { alignItems: 'center', marginVertical: 10 },
  photoPreview: {
    width: '100%',
    height: 180,
    borderRadius: 10,
    marginBottom: 8,
  },
  removePhotoBtn: { padding: 6 },
  saveBtn: {
    marginTop: 12,
    backgroundColor: colors.primary,
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveText: { color: '#fff', fontWeight: '800' },
});
