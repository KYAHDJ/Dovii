// screens/AchievementsScreen.js
// =======================================================
// 🏅 Achievements Screen — shows unlocked & locked badges
// =======================================================

import React from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors } from '../theme';

const ALL_ACHIEVEMENTS = [
  { id: 'first', label: 'First Memory Added', icon: '🪙', description: 'You added your very first shared memory!' },
  { id: 'half', label: 'Halfway Spent', icon: '💸', description: 'You’ve spent 50% of your daily budget — keep an eye!' },
  { id: 'goal', label: 'Daily Limit Reached', icon: '🎯', description: 'You reached your daily spending limit.' },
  { id: 'saver', label: 'Smart Saver', icon: '🧘', description: 'You saved more than half your daily budget!' },
  { id: 'master', label: 'Budget Master', icon: '💰', description: 'Stayed under budget for 3 days straight.' },
  { id: 'consistent', label: 'Consistent Logger', icon: '🌍', description: 'Logged memories 5 days in a row.' },
];

export default function AchievementsScreen({ route, navigation }) {
  const { achievements = [] } = route.params || {};
  const [selected, setSelected] = React.useState(null);

  return (
    <View style={styles.container}>
      <Text style={styles.header}>🏅 Achievements</Text>

      <ScrollView contentContainerStyle={styles.scroll}>
        {ALL_ACHIEVEMENTS.map((ach) => {
          const unlocked = achievements.includes(ach.id);
          return (
            <TouchableOpacity
              key={ach.id}
              style={[styles.badge, unlocked ? styles.unlocked : styles.locked]}
              onPress={() => setSelected(ach)}
            >
              <Text style={styles.icon}>{ach.icon}</Text>
              <Text style={styles.label}>{ach.label}</Text>
              <Text style={[styles.status, unlocked ? styles.done : styles.todo]}>
                {unlocked ? 'Unlocked' : 'Locked'}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
        <Text style={styles.backText}>← Back</Text>
      </TouchableOpacity>

      {/* Detail Modal */}
      <Modal visible={!!selected} transparent animationType="fade">
        <View style={styles.modalBg}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>
              {selected?.icon} {selected?.label}
            </Text>
            <Text style={styles.modalDesc}>{selected?.description}</Text>
            <TouchableOpacity onPress={() => setSelected(null)} style={styles.closeBtn}>
              <Text style={{ color: colors.primary }}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.lightBg, paddingTop: 60, paddingHorizontal: 16 },
  header: { fontSize: 22, fontWeight: '900', textAlign: 'center', marginBottom: 16, color: colors.primary },
  scroll: { paddingBottom: 100 },
  badge: {
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    alignItems: 'center',
  },
  unlocked: { backgroundColor: '#f6f0ff' },
  locked: { backgroundColor: '#f0f0f0' },
  icon: { fontSize: 28 },
  label: { fontWeight: '700', marginTop: 6, fontSize: 14 },
  status: { marginTop: 4, fontSize: 12 },
  done: { color: '#0a8' },
  todo: { color: '#999' },
  backBtn: {
    position: 'absolute',
    bottom: 40,
    alignSelf: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  backText: { color: '#fff', fontWeight: '700' },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalBox: { backgroundColor: '#fff', borderRadius: 20, padding: 20, width: '90%' },
  modalTitle: { fontSize: 18, fontWeight: '800', textAlign: 'center', marginBottom: 10 },
  modalDesc: { textAlign: 'center', color: colors.mutedText, marginBottom: 12 },
  closeBtn: { marginTop: 8, alignItems: 'center' },
});
