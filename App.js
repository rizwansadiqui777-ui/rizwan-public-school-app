import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, Alert } from 'react-native';

const GREEN = '#14532d';
const GOLD = '#c9a227';

export default function App() {
  const [tab, setTab] = useState('dashboard');
  const [students, setStudents] = useState([]);
  const [staff, setStaff] = useState([]);
  const [payments, setPayments] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [name, setName] = useState('');
  const [father, setFather] = useState('');
  const [cls, setCls] = useState('');
  const [phone, setPhone] = useState('');
  const [fee, setFee] = useState('');
  const [sName, setSName] = useState('');
  const [sRole, setSRole] = useState('');
  const [sSalary, setSSalary] = useState('');
  const [payStudent, setPayStudent] = useState('');
  const [payAmount, setPayAmount] = useState('');
  const [payMonth, setPayMonth] = useState('');

  const classes = [...new Set(students.map(s => s.cls).filter(Boolean))];
  const totalFees = payments.reduce((a, p) => a + Number(p.amount || 0), 0);
  const totalSalaries = staff.reduce((a, s) => a + Number(s.salary || 0), 0);
  const present = Object.values(attendance).filter(Boolean).length;

  const addStudent = () => {
    if (!name || !cls) return Alert.alert('Error', 'Name and Class are required');
    setStudents([...students, { id: Date.now(), name, father, cls, phone, fee }]);
    setName(''); setFather(''); setCls(''); setPhone(''); setFee('');
    Alert.alert('Success', 'Student admitted');
    setTab('students');
  };

  const addStaff = () => {
    if (!sName || !sSalary) return Alert.alert('Error', 'Name and Salary are required');
    setStaff([...staff, { id: Date.now(), name: sName, role: sRole, salary: sSalary }]);
    setSName(''); setSRole(''); setSSalary('');
  };

  const addPayment = () => {
    if (!payStudent || !payAmount) return Alert.alert('Error', 'Student and Amount are required');
    setPayments([...payments, { id: Date.now(), student: payStudent, amount: payAmount, month: payMonth }]);
    setPayStudent(''); setPayAmount(''); setPayMonth('');
  };

  const Input = (props) => <TextInput style={styles.input} placeholderTextColor="#888" {...props} />;
  const Card = ({ title, lines }) => (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>
      {lines.map((l, i) => <Text key={i} style={styles.cardText}>{l}</Text>)}
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Madrasa Management</Text>
        <Text style={styles.subtitle}>Welcome</Text>
      </View>

      <ScrollView style={styles.body}>
        {tab === 'dashboard' && (
          <View>
            <Text style={styles.heading}>Dashboard</Text>
            <View style={styles.row}>
              <View style={styles.stat}><Text style={styles.statNum}>{students.length}</Text><Text>Students</Text></View>
              <View style={styles.stat}><Text style={styles.statNum}>{classes.length}</Text><Text>Classes</Text></View>
            </View>
            <View style={styles.row}>
              <View style={styles.stat}><Text style={styles.statNum}>{staff.length}</Text><Text>Staff</Text></View>
              <View style={styles.stat}><Text style={styles.statNum}>{present}</Text><Text>Present Today</Text></View>
            </View>
            <Card title="Finance" lines={[`Fees Collected: Rs ${totalFees}`, `Monthly Salaries: Rs ${totalSalaries}`]} />
          </View>
        )}

        {tab === 'students' && (
          <View>
            <Text style={styles.heading}>Students</Text>
            {students.length === 0 && <Text>No students yet</Text>}
            {students.map(s => <Card key={s.id} title={s.name} lines={[`Father: ${s.father}`, `Class: ${s.cls}`, `Phone: ${s.phone}`, `Monthly Fee: Rs ${s.fee}`]} />)}
          </View>
        )}

        {tab === 'admission' && (
          <View>
            <Text style={styles.heading}>New Admission</Text>
            <Input placeholder="Student Name" value={name} onChangeText={setName} />
            <Input placeholder="Father Name" value={father} onChangeText={setFather} />
            <Input placeholder="Class" value={cls} onChangeText={setCls} />
            <Input placeholder="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
            <Input placeholder="Monthly Fee" value={fee} onChangeText={setFee} keyboardType="numeric" />
            <TouchableOpacity style={styles.button} onPress={addStudent}><Text style={styles.buttonText}>Add Student</Text></TouchableOpacity>
          </View>
        )}

        {tab === 'classes' && (
          <View>
            <Text style={styles.heading}>Classes</Text>
            {classes.length === 0 && <Text>No classes yet</Text>}
            {classes.map(c => <Card key={c} title={c} lines={[`Students: ${students.filter(s => s.cls === c).length}`]} />)}
          </View>
        )}

        {tab === 'fees' && (
          <View>
            <Text style={styles.heading}>Fees</Text>
            <Input placeholder="Student Name" value={payStudent} onChangeText={setPayStudent} />
            <Input placeholder="Amount" value={payAmount} onChangeText={setPayAmount} keyboardType="numeric" />
            <Input placeholder="Month (e.g. January)" value={payMonth} onChangeText={setPayMonth} />
            <TouchableOpacity style={styles.button} onPress={addPayment}><Text style={styles.buttonText}>Record Payment</Text></TouchableOpacity>
            <Text style={styles.subHeading}>Total Collected: Rs {totalFees}</Text>
            {payments.map(p => <Card key={p.id} title={p.student} lines={[`Amount: Rs ${p.amount}`, `Month: ${p.month}`]} />)}
          </View>
        )}

        {tab === 'staff' && (
          <View>
            <Text style={styles.heading}>Staff & Salaries</Text>
            <Input placeholder="Staff Name" value={sName} onChangeText={setSName} />
            <Input placeholder="Role (Teacher, Qari...)" value={sRole} onChangeText={setSRole} />
            <Input placeholder="Monthly Salary" value={sSalary} onChangeText={setSSalary} keyboardType="numeric" />
            <TouchableOpacity style={styles.button} onPress={addStaff}><Text style={styles.buttonText}>Add Staff</Text></TouchableOpacity>
            <Text style={styles.subHeading}>Total Salaries: Rs {totalSalaries}</Text>
            {staff.map(s => <Card key={s.id} title={s.name} lines={[`Role: ${s.role}`, `Salary: Rs ${s.salary}`]} />)}
          </View>
        )}

        {tab === 'attendance' && (
          <View>
            <Text style={styles.heading}>Attendance</Text>
            {students.length === 0 && <Text>Add students first</Text>}
            {students.map(s => (
              <TouchableOpacity key={s.id} style={styles.card} onPress={() => setAttendance({ ...attendance, [s.id]: !attendance[s.id] })}>
                <Text style={styles.cardTitle}>{attendance[s.id] ? '✅' : '⬜'} {s.name}</Text>
                <Text style={styles.cardText}>Class: {s.cls} - {attendance[s.id] ? 'Present' : 'Absent'}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
        <View style={{ height: 30 }} />
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsBar} contentContainerStyle={styles.tabs}>
        {[['dashboard','Dashboard'],['students','Students'],['admission','Admission'],['classes','Classes'],['fees','Fees'],['staff','Staff'],['attendance','Attendance']].map(([k,label]) => (
          <TouchableOpacity key={k} onPress={() => setTab(k)} style={[styles.tab, tab === k && styles.activeTab]}>
            <Text style={[styles.tabText, tab === k && styles.activeTabText]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff8e6' },
  header: { backgroundColor: GREEN, paddingTop: 50, paddingBottom: 18, alignItems: 'center', borderBottomWidth: 4, borderBottomColor: GOLD },
  title: { color: GOLD, fontSize: 24, fontWeight: 'bold' },
  subtitle: { color: '#fff', marginTop: 4 },
  body: { flex: 1, padding: 16 },
  heading: { fontSize: 22, fontWeight: 'bold', color: GREEN, marginBottom: 14 },
  subHeading: { fontSize: 17, fontWeight: 'bold', color: GREEN, marginVertical: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  stat: { flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: GOLD, borderRadius: 12, padding: 16, alignItems: 'center', marginHorizontal: 4 },
  statNum: { fontSize: 28, fontWeight: 'bold', color: GREEN },
  card: { backgroundColor: '#fff', borderWidth: 1, borderColor: GOLD, borderRadius: 12, padding: 14, marginBottom: 10 },
  cardTitle: { fontSize: 17, fontWeight: 'bold', color: GREEN },
  cardText: { marginTop: 4, color: '#333' },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: GOLD, borderRadius: 10, padding: 12, marginBottom: 10 },
  button: { backgroundColor: GREEN, padding: 14, borderRadius: 10, alignItems: 'center' },
  buttonText: { color: GOLD, fontWeight: 'bold', fontSize: 16 },
  tabsBar: { backgroundColor: GREEN, flexGrow: 0 },
  tabs: { paddingTop: 10, paddingBottom: 34, paddingHorizontal: 8 },
  tab: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, marginHorizontal: 4 },
  activeTab: { backgroundColor: GOLD },
  tabText: { color: '#fff', fontWeight: 'bold' },
  activeTabText: { color: GREEN },
});
