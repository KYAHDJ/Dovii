// screens/CalendarScreen.js
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import {
  Alert,
  DeviceEventEmitter,
  ScrollView,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { Calendar } from 'react-native-calendars';
import ExpenseItem from '../components/ExpenseItem';
import { colors } from '../theme';

const STORAGE_KEY = '@together_expenses';

export default function CalendarScreen() {
  const [expenses, setExpenses] = useState([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [markedDates, setMarkedDates] = useState({});

  useEffect(() => {
    loadExpenses();
    const interval = setInterval(loadExpenses, 2000);
    const sub = DeviceEventEmitter.addListener('expensesUpdated', loadExpenses);
    return () => {
      clearInterval(interval);
      sub.remove();
    };
  }, []);

  async function loadExpenses() {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      const list = raw ? JSON.parse(raw) : [];
      setExpenses(list);
      updateMarkedDates(list, selectedDate);
    } catch (e) {
      console.warn('loadExpenses error', e);
    }
  }

  async function saveExpenses(updated) {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      setExpenses(updated);
      updateMarkedDates(updated, selectedDate);
      DeviceEventEmitter.emit('expensesUpdated');
    } catch (e) {
      console.warn('saveExpenses error', e);
    }
  }

  // ✅ Fixed highlight logic: accept "currentDay" explicitly
  function updateMarkedDates(expensesList, currentDay) {
    const marks = {};
    expensesList.forEach((exp) => {
      if (!marks[exp.dateKey]) {
        marks[exp.dateKey] = { marked: true, dots: [{ color: colors.primary }] };
      }
    });

    if (currentDay) {
      marks[currentDay] = {
        ...(marks[currentDay] || {}),
        selected: true,
        selectedColor: colors.accent,
      };
    }
    setMarkedDates(marks);
  }

  function handleDayPress(day) {
    const newDate = day.dateString;
    setSelectedDate(newDate);
    updateMarkedDates(expenses, newDate); // ✅ instantly apply highlight
  }

  function deleteExpense(id) {
    Alert.alert('Delete Expense', 'Are you sure you want to delete this?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const updated = expenses.filter((e) => e.id !== id);
          await saveExpenses(updated);
        },
      },
    ]);
  }

  function editExpense(updatedItem) {
    const updated = expenses.map((e) => (e.id === updatedItem.id ? updatedItem : e));
    saveExpenses(updated);
  }

  const expensesByDate = selectedDate
    ? expenses.filter((e) => e.dateKey === selectedDate)
    : [];

  const totalForDate = expensesByDate.reduce(
    (sum, e) => sum + Number(e.amount || 0),
    0
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Calendar & Memories</Text>
      <Calendar
        style={styles.calendar}
        onDayPress={handleDayPress}
        markedDates={markedDates}
        theme={{
          selectedDayBackgroundColor: colors.accent,
          todayTextColor: colors.primary,
          dotColor: colors.primary,
          arrowColor: colors.primary,
        }}
      />

      {selectedDate ? (
        <View style={styles.listContainer}>
          <Text style={styles.dateHeader}>
            {new Date(selectedDate).toDateString()}
          </Text>

          <Text style={styles.totalLabel}>
            💰 Total: ₱{totalForDate.toLocaleString()}
          </Text>

          {expensesByDate.length === 0 ? (
  <Text style={styles.emptyText}>No memories on this day.</Text>
) : (
  <ScrollView
    style={styles.expenseScroll}
    contentContainerStyle={{ paddingBottom: 60 }}
    showsVerticalScrollIndicator={false}
  >
    {expensesByDate.map((item) => (
      <ExpenseItem
        key={item.id}
        item={item}
        onEdit={editExpense}
        onDelete={() => deleteExpense(item.id)}
        currencySymbol="₱"
      />
    ))}
  </ScrollView>
)}

        </View>
      ) : (
        <View style={styles.noDateContainer}>
          <Text style={styles.hint}>Select a date to view your memories</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, backgroundColor: colors.lightBg, flex: 1 },
  title: { fontSize: 22, fontWeight: '900', color: colors.darkText, marginBottom: 10 },
  calendar: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.subtleBorder,
    marginBottom: 16,
  },
  listContainer: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 12,
    marginBottom: 30,
  },
  dateHeader: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.primary,
    marginBottom: 8,
  },
  totalLabel: {
    fontWeight: '700',
    color: colors.accent,
    marginBottom: 10,
    textAlign: 'right',
  },
  emptyText: { textAlign: 'center', color: colors.mutedText, padding: 20 },
  noDateContainer: { padding: 20, alignItems: 'center' },
  hint: { color: colors.mutedText },
  expenseScroll: {
  maxHeight: 300, // adjust as needed (or remove for full height)
},

});
