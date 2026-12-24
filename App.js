import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, Switch } from 'react-native';

const GREEN = '#14532d';
const GOLD = '#c9a227';
const CREAM = '#fdf8ec';

export default function App() {
  const [tab, setTab] = useState('dashboard');
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState(['Nursery', 'KG', '1', '2', '3', '4', '5']);
  const [name, setName] = useState('');
  const [father, setFather] = useState('');
  const [cls, setCls] = useState('1');
  const [orphan, setOrphan] = useState(false);
  const [newClass, setNewClass] = useState('');

  const addStudent = () => {
    if (!name.trim()) return;
    const id = 'RPS-' + String(students.length + 1).padStart(4, '0');
    setStudents([...students, { id, name, father, cls, orphan }]);
    setName(''); setFather(''); setOrphan(false);
    setTab('students');
  };

  const addClass = () => {
    if (!newClass.trim()) return;
    setClasses([...classes, newClass.trim()]);
    setNewClass('');
  };

  const orphans = students.filter(s => s.orphan).length;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Rizwan Public Schools</Text>
        <Text style={styles.subtitle}>Sarrian</Text>
      </View>

      <ScrollView style={styles.body}>
        {tab === 'dashboard' && (
          <View>
            <Text style={styles.heading}>ڈیش بورڈ</Text>
            <View style={styles.row}>
              <View style={styles.card}><Text style={styles.num}>{students.length}</Text><Text>کل طلبہ</Text></View>
              <View style={styles.card}><Text style={styles.num}>{orphans}</Text><Text>یتیم طلبہ</Text></View>
            </View>
            <View style={styles.row}>
              <View style={styles.card}><Text style={styles.num}>{classes.length}</Text><Text>کلاسز</Text></View>
              <View style={styles.card}><Text style={styles.num}>{students.length - orphans}</Text><Text>دیگر طلبہ</Text></View>
            </View>
            <Text style={styles.heading}>کلاس کے حساب سے طلبہ</Text>
            {classes.map(c => (
              <View key={c} style={styles.listItem}>
                <Text>کلاس {c}</Text>
                <Text style={styles.gold}>{students.filter(s => s.cls === c).length}</Text>
              </View>
            ))}
          </View>
        )}

        {tab === 'students' && (
          <View>
            <Text style={styles.heading}>طلبہ</Text>
            {students.length === 0 && <Text>ابھی کوئی طالب علم شامل نہیں۔</Text>}
            {students.map(s => (
              <View key={s.id} style={styles.listItem}>
                <View>
                  <Text style={styles.bold}>{s.name}</Text>
                  <Text>{s.id} | والد: {s.father} | کلاس {s.cls}</Text>
                </View>
                {s.orphan && <Text style={styles.gold}>یتیم</Text>}
              </View>
            ))}
          </View>
        )}

        {tab === 'add' && (
          <View>
            <Text style={styles.heading}>نیا داخلہ</Text>
            <TextInput style={styles.input} placeholder="طالب علم کا نام" value={name} onChangeText={setName} />
            <TextInput style={styles.input} placeholder="والد کا نام" value={father} onChangeText={setFather} />
            <Text style={styles.bold}>کلاس منتخب کریں</Text>
            <View style={styles.chips}>
              {classes.map(c => (
                <TouchableOpacity key={c} onPress={() => setCls(c)} style={[styles.chip, cls === c && styles.chipActive]}>
                  <Text style={cls === c ? styles.white : null}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.rowBetween}>
              <Text>یتیم طالب علم</Text>
              <Switch value={orphan} onValueChange={setOrphan} trackColor={{ true: GOLD }} />
            </View>
            <TouchableOpacity style={styles.button} onPress={addStudent}>
              <Text style={styles.buttonText}>داخلہ محفوظ کریں</Text>
            </TouchableOpacity>
          </View>
        )}

        {tab === 'classes' && (
          <View>
            <Text style={styles.heading}>کلاسز</Text>
            {classes.map(c => (
              <View key={c} style={styles.listItem}>
                <Text>کلاس {c}</Text>
                <Text style={styles.gold}>{students.filter(s => s.cls === c).length} طلبہ</Text>
              </View>
            ))}
            <TextInput style={styles.input} placeholder="نئی کلاس، مثلاً 6" value={newClass} onChangeText={setNewClass} />
            <TouchableOpacity style={styles.button} onPress={addClass}>
              <Text style={styles.buttonText}>کلاس شامل کریں</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      <View style={styles.tabs}>
      {[['dashboard','Dashboard'],['students','Students'],['admission','Admission'],['classes','Classes']].map(([k,label]) => (
          <TouchableOpacity key={k} onPress={() => setTab(k)} style={styles.tabBtn}>
            <Text style={[styles.tabText, tab === k && styles.tabActive]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: CREAM },
  header: { backgroundColor: GREEN, paddingTop: 50, paddingBottom: 16, alignItems: 'center' },
  title: { color: GOLD, fontSize: 22, fontWeight: 'bold' },
  subtitle: { color: '#fff' },
  body: { flex: 1, padding: 16 },
  heading: { fontSize: 20, fontWeight: 'bold', color: GREEN, marginVertical: 12 },
  row: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  card: { flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 16, alignItems: 'center', borderTopWidth: 4, borderTopColor: GOLD },
  num: { fontSize: 28, fontWeight: 'bold', color: GREEN },
  listItem: { backgroundColor: '#fff', borderRadius: 10, padding: 14, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: GOLD, borderRadius: 10, padding: 12, marginBottom: 12 },
  button: { backgroundColor: GOLD, borderRadius: 10, padding: 14, alignItems: 'center', marginTop: 8 },
  buttonText: { color: GREEN, fontWeight: 'bold', fontSize: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 10 },
  chip: { borderWidth: 1, borderColor: GOLD, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6 },
  chipActive: { backgroundColor: GREEN },
  white: { color: '#fff' },
  bold: { fontWeight: 'bold' },
  gold: { color: GOLD, fontWeight: 'bold' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 10 },
  tabs: { flexDirection: 'row', backgroundColor: GREEN, paddingTop: 12, paddingBottom: 34} ,
  tabBtn: { flex: 1, alignItems: 'center' },
  tabText: { color: '#ccc' },
  tabActive: { color: GOLD, fontWeight: 'bold' },
});
