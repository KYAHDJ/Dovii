// components/ExpenseItem.js
// =======================================================
// 🧾 EXPENSE ITEM — supports photo view/edit/remove
// =======================================================

import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import {
  Alert,
  Animated,
  DeviceEventEmitter,
  Image,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { colors } from '../theme';

export default function ExpenseItem({ item, onEdit, onDelete, currencySymbol }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(item.name);
  const [amount, setAmount] = useState(String(item.amount));
  const [notes, setNotes] = useState(item.notes || '');
  const [location, setLocation] = useState(item.locationName || '');
  const [photoUri, setPhotoUri] = useState(item.photoUri || null);
  const [showFullImage, setShowFullImage] = useState(false);

  // =======================================================
  // 🖊️ SAVE EDIT
  // =======================================================
  async function save() {
    const parsed = parseFloat(amount);
    if (!name.trim() || isNaN(parsed) || parsed <= 0) {
      Alert.alert('Invalid entry', 'Please fill out all fields correctly.');
      return;
    }

    const updated = {
      ...item,
      name: name.trim(),
      amount: Math.round(parsed),
      notes: notes.trim(),
      locationName: location.trim(),
      photoUri,
    };
    onEdit(updated);
    setEditing(false);
    DeviceEventEmitter.emit('expensesUpdated');
  }

  // =======================================================
  // 📸 PICK OR TAKE PHOTO
  // =======================================================
  async function pickPhotoOption() {
    Alert.alert(
      'Change Photo',
      'Choose a photo option',
      [
        {
          text: 'Take Photo 📷',
          onPress: async () => {
            const camPerm = await ImagePicker.requestCameraPermissionsAsync();
            if (!camPerm.granted) {
              Alert.alert('Permission needed', 'Please allow camera access.');
              return;
            }
            const result = await ImagePicker.launchCameraAsync({ quality: 0.6 });
            if (!result.canceled) setPhotoUri(result.assets[0].uri);
          },
        },
        {
          text: 'Choose from Gallery 🖼️',
          onPress: async () => {
            const galPerm = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (!galPerm.granted) {
              Alert.alert('Permission needed', 'Please allow photo access.');
              return;
            }
            const result = await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ImagePicker.MediaTypeOptions.Images,
              quality: 0.6,
            });
            if (!result.canceled) setPhotoUri(result.assets[0].uri);
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ],
      { cancelable: true }
    );
  }

  // =======================================================
  // 🧾 UI
  // =======================================================
  return (
    <Animated.View style={styles.card}>
      {editing ? (
        <>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Title"
            style={styles.input}
          />
          <TextInput
            value={amount}
            onChangeText={setAmount}
            placeholder="Amount"
            keyboardType="numeric"
            style={styles.input}
          />
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="Notes"
            multiline
            style={[styles.input, { minHeight: 60 }]}
          />
          <TextInput
            value={location}
            onChangeText={setLocation}
            placeholder="Location"
            style={styles.input}
          />

          {/* 🖼️ Edit Photo Section */}
          {photoUri ? (
            <View style={styles.photoPreviewBox}>
              <Image source={{ uri: photoUri }} style={styles.photoPreview} />
              <View style={styles.photoActions}>
                <TouchableOpacity
                  onPress={() => setPhotoUri(null)}
                  style={styles.removePhotoBtn}
                >
                  <Text style={{ color: colors.accent }}>Remove</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={pickPhotoOption}
                  style={styles.changePhotoBtn}
                >
                  <Text style={{ color: colors.primary }}>Change</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <TouchableOpacity style={styles.photoBtn} onPress={pickPhotoOption}>
              <Text style={styles.photoBtnText}>📸 Add Photo</Text>
            </TouchableOpacity>
          )}

          <View style={styles.actions}>
            <TouchableOpacity onPress={save} style={styles.saveBtn}>
              <Text style={{ color: '#fff', fontWeight: '700' }}>Save</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setEditing(false)}
              style={styles.cancelBtn}
            >
              <Text style={{ color: colors.primary, fontWeight: '700' }}>
                Cancel
              </Text>
            </TouchableOpacity>
          </View>
        </>
      ) : (
        <>
          {/* 🖼️ Photo Preview (Clickable) */}
          {photoUri ? (
            <TouchableOpacity onPress={() => setShowFullImage(true)}>
              <Image source={{ uri: photoUri }} style={styles.photoPreview} />
            </TouchableOpacity>
          ) : null}

          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.amount}>
            {currencySymbol}
            {item.amount.toLocaleString()}
          </Text>
          {item.notes ? (
            <Text style={styles.notes}>📝 {item.notes}</Text>
          ) : null}
          {item.locationName ? (
            <Text style={styles.location}>📍 {item.locationName}</Text>
          ) : null}

          <View style={styles.actions}>
            <TouchableOpacity
              onPress={() => setEditing(true)}
              style={styles.editBtn}
            >
              <Text style={{ color: colors.primary, fontWeight: '700' }}>
                Edit
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                Alert.alert('Delete', 'Are you sure you want to delete this?', [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: () => onDelete(item.id),
                  },
                ]);
              }}
              style={styles.deleteBtn}
            >
              <Text style={{ color: colors.accent, fontWeight: '700' }}>
                Delete
              </Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      {/* 🖼️ FULLSCREEN IMAGE MODAL */}
      <Modal visible={showFullImage} transparent animationType="fade">
        <View style={styles.modalBg}>
          <TouchableOpacity
            style={styles.closeArea}
            onPress={() => setShowFullImage(false)}
          >
            <Text style={styles.closeText}>✕</Text>
          </TouchableOpacity>
          <Image source={{ uri: photoUri }} style={styles.fullImage} />
        </View>
      </Modal>
    </Animated.View>
  );
}

// =======================================================
// 🎨 STYLES
// =======================================================
const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#f1e6f8',
    marginBottom: 10,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 10,
    padding: 8,
    marginBottom: 8,
  },
  name: { fontSize: 16, fontWeight: '800', color: colors.darkText },
  amount: { color: colors.primary, fontWeight: '800', marginTop: 2 },
  notes: { color: colors.mutedText, marginTop: 2 },
  location: { color: '#777', marginTop: 2 },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 6,
    gap: 10,
  },
  editBtn: {
    backgroundColor: '#eef3ff',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  deleteBtn: {
    backgroundColor: '#ffe8ed',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  saveBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
  },
  cancelBtn: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },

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
  photoActions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
  },
  removePhotoBtn: { padding: 6 },
  changePhotoBtn: { padding: 6 },

  // Fullscreen modal
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullImage: { width: '90%', height: '70%', borderRadius: 12, resizeMode: 'contain' },
  closeArea: {
    position: 'absolute',
    top: 40,
    right: 20,
    zIndex: 10,
    padding: 8,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 20,
  },
  closeText: { color: '#fff', fontSize: 18, fontWeight: '900' },
});
