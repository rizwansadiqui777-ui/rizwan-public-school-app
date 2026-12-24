import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CLASSES = [
  { name: 'Nursery', fee: 600 },
  { name: 'Prep', fee: 600 },
  { name: 'Class 1', fee: 650 },
  { name: 'Class 2', fee: 650 },
  { name: 'Class 3', fee: 650 },
  { name: 'Class 4', fee: 650 },
  { name: 'Class 5', fee: 650 },
  { name: 'Class 6', fee: 750 },
  { name: 'Class 7', fee: 750 },
  { name: 'Class 8', fee: 750 },
];

const STORAGE_KEY = 'rps_students_v1';

function currentMonthKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function currentMonthLabel() {
  return new Date().toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
  });
}

export default function App() {
  const [students, setStudents] = useState([]);
  const [name, setName] = useState('');
  const [father, setFather] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedClass, setSelectedClass] = useState(CLASSES[0]);
  const [search, setSearch] = useState('');
  const monthKey = currentMonthKey();

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((data) => {
      if (data) setStudents(JSON.parse(data));
    });
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(students));
  }, [students]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.father.toLowerCase().includes(q) ||
        s.className.toLowerCase().includes(q)
    );
  }, [students, search]);

  const paidCount = students.filter((s) =>
    s.paidMonths.includes(monthKey)
  ).length;

  const pendingAmount = students
    .filter((s) => !s.paidMonths.includes(monthKey))
    .reduce((sum, s) => sum + s.fee, 0);

  function addStudent() {
    if (!name.trim()) {
      Alert.alert('نام لکھیں', 'طالب علم کا نام ضروری ہے۔');
      return;
    }
    const student = {
      id: Date.now().toString(),
      name: name.trim(),
      father: father.trim(),
      phone: phone.trim(),
      className: selectedClass.name,
      fee: selectedClass.fee,
      paidMonths: [],
    };
    setStudents([student, ...students]);
    setName('');
    setFather('');
    setPhone('');
  }

  function toggleFee(id) {
    setStudents(
      students.map((s) => {
        if (s.id !== id) return s;
        const paid = s.paidMonths.includes(monthKey);
        return {
          ...s,
          paidMonths: paid
            ? s.paidMonths.filter((m) => m !== monthKey)
            : [...s.paidMonths, monthKey],
        };
      })
    );
  }

  function deleteStudent(id) {
    Alert.alert('حذف کریں؟', 'کیا آپ اس طالب علم کو حذف کرنا چاہتے ہیں؟', [
      { text: 'نہیں', style: 'cancel' },
      {
        text: 'حذف کریں',
        style: 'destructive',
        onPress: () => setStudents(students.filter((s) => s.id !== id)),
      },
    ]);
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Rizwan Public School</Text>
        <Text style={styles.subtitle}>Fee Management - {currentMonthLabel()}</Text>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={styles.statNumber}>{students.length}</Text>
          <Text style={styles.statLabel}>Total Students</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statNumber}>{paidCount}</Text>
          <Text style={styles.statLabel}>Fee Paid</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statNumber}>Rs {pendingAmount}</Text>
          <Text style={styles.statLabel}>Pending</Text>
        </View>
      </View>

      <ScrollView style={styles.form}>
        <Text style={styles.sectionTitle}>Add Student</Text>
        <TextInput
          style={styles.input}
          placeholder="Student name"
          value={name}
          onChangeText={setName}
        />
        <TextInput
          style={styles.input}
          placeholder="Father name"
          value={father}
          onChangeText={setFather}
        />
        <TextInput
          style={styles.input}
          placeholder="Mobile number"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {CLASSES.map((c) => (
            <TouchableOpacity
              key={c.name}
              style={[
                styles.chip,
                selectedClass.name === c.name && styles.chipSelected,
              ]}
              onPress={() => setSelectedClass(c)}
            >
              <Text
                style={[
                  styles.chipText,
                  selectedClass.name === c.name && styles.chipTextSelected,
                ]}
              >
                {c.name} - Rs {c.fee}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <TouchableOpacity style={styles.addButton} onPress={addStudent}>
          <Text style={styles.addButtonText}>Add Student</Text>
        </TouchableOpacity>

        <TextInput
          style={styles.input}
          placeholder="Search student or class"
          value={search}
          onChangeText={setSearch}
        />

        <Text style={styles.sectionTitle}>Students</Text>
        {filtered.length === 0 ? (
          <Text style={styles.empty}>No students yet</Text>
        ) : (
          filtered.map((item) => {
            const paid = item.paidMonths.includes(monthKey);
            return (
              <View key={item.id} style={styles.card}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.studentName}>{item.name}</Text>
                  <Text style={styles.studentInfo}>
                    {item.className} | Father: {item.father || '-'}
                  </Text>
                  <Text style={styles.studentInfo}>
                    Fee: Rs {item.fee} | {item.phone || 'No mobile'}
                  </Text>
                </View>
                <View>
                  <TouchableOpacity
                    style={[styles.feeButton, paid && styles.feePaid]}
                    onPress={() => toggleFee(item.id)}
                  >
                    <Text style={styles.feeButtonText}>
                      {paid ? 'Paid' : 'Pending'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => deleteStudent(item.id)}>
                    <Text style={styles.deleteText}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F7F5' },
  header: { backgroundColor: '#0B6E4F', padding: 20, paddingTop: 36 },
  title: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
  subtitle: { color: '#D9F2E6', marginTop: 4 },
  statsRow: { flexDirection: 'row', padding: 12, gap: 10 },
  statBox: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  statNumber: { fontSize: 18, fontWeight: 'bold', color: '#0B6E4F' },
  statLabel: { fontSize: 12, color: '#555', marginTop: 3 },
  form: { paddingHorizontal: 16 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginVertical: 12 },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#D8E2DC',
    borderRadius: 10,
    padding: 13,
    marginBottom: 10,
  },
  chip: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#0B6E4F',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 14,
    marginRight: 8,
  },
  chipSelected: { backgroundColor: '#0B6E4F' },
  chipText: { color: '#0B6E4F', fontWeight: '600' },
  chipTextSelected: { color: '#fff' },
  addButton: {
    backgroundColor: '#0B6E4F',
    borderRadius: 10,
    padding: 15,
    alignItems: 'center',
    marginVertical: 14,
  },
  addButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  empty: { textAlign: 'center', color: '#777', padding: 20 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
  },
  studentName: { fontSize: 17, fontWeight: 'bold' },
  studentInfo: { color: '#555', marginTop: 3 },
  feeButton: {
    backgroundColor: '#D97706',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  feePaid: { backgroundColor: '#15803D' },
  feeButtonText: { color: '#fff', fontWeight: 'bold' },
  deleteText: { color: '#DC2626', textAlign: 'center', marginTop: 10 },
});
