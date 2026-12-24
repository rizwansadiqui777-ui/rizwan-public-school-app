import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, Image, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import * as Print from 'expo-print';

const CLASSES = ['Nursery','KG','1','2','3','4','5','6','7','8','9','10'];

export default function App() {
  const [screen, setScreen] = useState('dashboard');
  const [students, setStudents] = useState([]);
  const [receipts, setReceipts] = useState([]);
  const [logo, setLogo] = useState(null);
  const [filterClass, setFilterClass] = useState('All');
  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const [father, setFather] = useState('');
  const [phone, setPhone] = useState('');
  const [cls, setCls] = useState('1');
  const [fee, setFee] = useState('');
  const [payId, setPayId] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => { loadData(); }, []);
  useEffect(() => { if (loaded) saveData(); }, [students, receipts, logo]);

  async function loadData() {
    try {
      const d = Object.fromEntries(await AsyncStorage.multiGet(['students3','receipts3','logo']));
      if (d.students3) setStudents(JSON.parse(d.students3));
      if (d.receipts3) setReceipts(JSON.parse(d.receipts3));
      if (d.logo) setLogo(d.logo);
    } catch (e) {}
    setLoaded(true);
  }

  async function saveData() {
    try {
      await AsyncStorage.multiSet([
        ['students3', JSON.stringify(students)],
        ['receipts3', JSON.stringify(receipts)],
        ['logo', logo || ''],
      ]);
    } catch (e) {}
  }

  async function pickLogo() {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (!res.canceled) setLogo(res.assets[0].uri);
  }

  function addStudent() {
    if (!name || !father || !fee) { Alert.alert('نام، والد کا نام اور فیس لکھیں'); return; }
    setStudents([...students, { id: Date.now().toString(), name, father, phone, cls, fee: parseInt(fee) || 0, paid: 0 }]);
    setName(''); setFather(''); setPhone(''); setFee('');
    Alert.alert('اندراج ہو گیا');
    setScreen('students');
  }

  function deleteStudent(s) {
    Alert.alert('حذف کریں؟', s.name, [
      { text: 'نہیں' },
      { text: 'ہاں حذف کریں', style: 'destructive', onPress: () => setStudents(students.filter(x => x.id !== s.id)) },
    ]);
  }

  function payFee(s) {
    const amt = parseInt(payAmount) || 0;
    if (amt <= 0) { Alert.alert('رقم لکھیں'); return; }
    setStudents(students.map(x => x.id === s.id ? { ...x, paid: x.paid + amt } : x));
    setReceipts([{ id: Date.now().toString(), no: receipts.length + 1, name: s.name, father: s.father, phone: s.phone, cls: s.cls, amount: amt, totalFee: s.fee, paidTotal: s.paid + amt, remaining: s.fee - (s.paid + amt), date: new Date().toLocaleDateString() }, ...receipts]);
    setPayId(null); setPayAmount('');
    Alert.alert('فیس جمع ہو گئی', 'فیس کارڈ رسیدوں میں بن گیا ہے');
  }

  async function printCard(r) {
    const html = `<div style="font-family:sans-serif;border:3px solid #1A5276;padding:24px">
      <h1 style="color:red;text-align:center;margin:0">Rizwan Public School</h1>
      <h2 style="text-align:center;color:#1A5276">FEE CARD / RECEIPT</h2>
      <p>Receipt No: ${r.no} &nbsp;&nbsp; Date: ${r.date}</p>
      <table style="width:100%;font-size:19px;border-collapse:collapse">
        <tr><td style="border:1px solid #999;padding:10px">Student Name</td><td style="border:1px solid #999;padding:10px">${r.name}</td></tr>
        <tr><td style="border:1px solid #999;padding:10px">Father Name</td><td style="border:1px solid #999;padding:10px">${r.father}</td></tr>
        <tr><td style="border:1px solid #999;padding:10px">Class</td><td style="border:1px solid #999;padding:10px">${r.cls}</td></tr>
        <tr><td style="border:1px solid #999;padding:10px">Paid Now</td><td style="border:1px solid #999;padding:10px">Rs. ${r.amount}</td></tr>
        <tr><td style="border:1px solid #999;padding:10px">Total Fee</td><td style="border:1px solid #999;padding:10px">Rs. ${r.totalFee}</td></tr>
        <tr><td style="border:1px solid #999;padding:10px">Total Paid</td><td style="border:1px solid #999;padding:10px">Rs. ${r.paidTotal}</td></tr>
        <tr><td style="border:1px solid #999;padding:10px"><b>Remaining</b></td><td style="border:1px solid #999;padding:10px"><b>Rs. ${r.remaining}</b></td></tr>
      </table>
      <p style="margin-top:40px">Signature: ____________________</p></div>`;
    await Print.printAsync({ html });
  }

  const totalFee = students.reduce((a, s) => a + s.fee, 0);
  const collected = students.reduce((a, s) => a + s.paid, 0);
  const arrears = totalFee - collected;
  const percent = totalFee > 0 ? Math.round((collected / totalFee) * 100) : 0;
  const paidList = students.filter(s => s.paid >= s.fee && s.fee > 0);
  const defaulters = students.filter(s => s.paid < s.fee);
  const shown = students
    .filter(s => filterClass === 'All' || s.cls === filterClass)
    .filter(s => s.name.toLowerCase().includes(search.toLowerCase()) || s.father.toLowerCase().includes(search.toLowerCase()));

  const Btn = ({ t, s }) => (
    <TouchableOpacity style={[styles.btn, screen === s && styles.btnOn]} onPress={() => setScreen(s)}>
      <Text style={styles.btnText}>{t}</Text>
    </TouchableOpacity>
  );

  const Stat = ({ title, value, color }) => (
    <View style={[styles.stat, { borderTopColor: color }]}>
      <Text style={styles.statTitle}>{title}</Text>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <TouchableOpacity onPress={pickLogo}>
            {logo ? <Image source={{ uri: logo }} style={styles.logo} /> :
              <View style={styles.logoEmpty}><Text style={styles.logoEmptyText}>لوگو{'\n'}لگائیں</Text></View>}
          </TouchableOpacity>
          <Text style={styles.school}>Rizwan Public School</Text>
          <Text style={styles.sub}>Fee Management System</Text>
        </View>

        <View style={styles.row}><Btn t="ڈیش بورڈ" s="dashboard" /><Btn t="اندراج" s="add" /><Btn t="بچے" s="students" /></View>
        <View style={styles.row}><Btn t="فیس کارڈ" s="receipts" /><Btn t="Finance" s="finance" /></View>

        {screen === 'dashboard' && (
          <View>
            <View style={styles.row}>
              <Stat title="کل بچے" value={students.length} color="#2471A3" />
              <Stat title="کل فیس" value={'Rs. ' + totalFee} color="#7D3C98" />
            </View>
            <View style={styles.row}>
              <Stat title="جمع شدہ" value={'Rs. ' + collected} color="green" />
              <Stat title="بقایا" value={'Rs. ' + arrears} color="red" />
            </View>
            <View style={styles.card}>
              <Text style={styles.big}>فیس جمع ہونے کی شرح: {percent}%</Text>
              <View style={styles.barBack}><View style={[styles.barFill, { width: percent + '%' }]} /></View>
              <Text style={{ marginTop: 10 }}>فیس دینے والے: {paidList.length} | ڈیفالٹر: {defaulters.length}</Text>
            </View>
          </View>
        )}

        {screen === 'add' && (
          <View style={styles.card}>
            <Text style={styles.heading}>نیا اندراج</Text>
            <Text style={styles.label}>کلاس منتخب کریں:</Text>
            <View style={styles.chips}>
              {CLASSES.map(c => (
                <TouchableOpacity key={c} style={[styles.chip, cls === c && styles.chipOn]} onPress={() => setCls(c)}>
                  <Text style={cls === c ? styles.chipTextOn : styles.chipText}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput style={styles.input} placeholder="بچے کا نام" value={name} onChangeText={setName} />
            <TextInput style={styles.input} placeholder="والد کا نام" value={father} onChangeText={setFather} />
            <TextInput style={styles.input} placeholder="موبائل نمبر" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
            <TextInput style={styles.input} placeholder="کل فیس" value={fee} onChangeText={setFee} keyboardType="numeric" />
            <TouchableOpacity style={styles.saveBtn} onPress={addStudent}><Text style={styles.btnText}>اندراج سیو کریں</Text></TouchableOpacity>
          </View>
        )}

        {screen === 'students' && (
          <View>
            <TextInput style={styles.input} placeholder="نام سے تلاش کریں" value={search} onChangeText={setSearch} />
            <View style={styles.chips}>
              {['All', ...CLASSES].map(c => (
                <TouchableOpacity key={c} style={[styles.chip, filterClass === c && styles.chipOn]} onPress={() => setFilterClass(c)}>
                  <Text style={filterClass === c ? styles.chipTextOn : styles.chipText}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {shown.length === 0 && <Text style={styles.big}>کوئی بچہ نہیں ملا</Text>}
            {shown.map(s => (
              <View key={s.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.big, { fontWeight: 'bold' }]}>{s.name}</Text>
                  <Text style={styles.classBadge}>کلاس {s.cls}</Text>
                </View>
                <Text>والد: {s.father} | نمبر: {s.phone}</Text>
                <Text>فیس: Rs. {s.fee} | جمع: Rs. {s.paid}</Text>
                <Text style={{ color: s.fee - s.paid > 0 ? 'red' : 'green', fontWeight: 'bold' }}>
                  {s.fee - s.paid > 0 ? 'بقایا: Rs. ' + (s.fee - s.paid) : 'فیس مکمل ✓'}
                </Text>
                {payId === s.id ? (
                  <View>
                    <TextInput style={[styles.input, { marginTop: 10 }]} placeholder="جمع ہونے والی رقم" value={payAmount} onChangeText={setPayAmount} keyboardType="numeric" autoFocus />
                    <TouchableOpacity style={styles.saveBtn} onPress={() => payFee(s)}><Text style={styles.btnText}>فیس جمع کریں</Text></TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.row}>
                    <TouchableOpacity style={[styles.saveBtn, { flex: 2 }]} onPress={() => setPayId(s.id)}><Text style={styles.btnText}>فیس لیں</Text></TouchableOpacity>
                    <TouchableOpacity style={[styles.deleteBtn, { flex: 1 }]} onPress={() => deleteStudent(s)}><Text style={styles.btnText}>حذف</Text></TouchableOpacity>
                  </View>
                )}
              </View>
            ))}
          </View>
        )}

        {screen === 'receipts' && (
          <View>
            {receipts.length === 0 && <Text style={styles.big}>ابھی کوئی فیس کارڈ نہیں بنا</Text>}
            {receipts.map(r => (
              <View key={r.id} style={styles.feeCard}>
                <Text style={[styles.big, { color: 'red', fontWeight: 'bold', textAlign: 'center' }]}>Rizwan Public School</Text>
                <Text style={{ textAlign: 'center', color: '#1A5276', fontWeight: 'bold', marginBottom: 8 }}>FEE CARD</Text>
                <Text>رسید نمبر: {r.no} | تاریخ: {r.date}</Text>
                <Text style={[styles.big, { fontWeight: 'bold' }]}>{r.name} - کلاس {r.cls}</Text>
                <Text>والد: {r.father} | نمبر: {r.phone}</Text>
                <View style={styles.line} />
                <Text>اب جمع: Rs. {r.amount}</Text>
                <Text>کل فیس: Rs. {r.totalFee} | کل جمع: Rs. {r.paidTotal}</Text>
                <Text style={{ fontWeight: 'bold', color: r.remaining > 0 ? 'red' : 'green' }}>بقایا: Rs. {r.remaining}</Text>
                <TouchableOpacity style={styles.saveBtn} onPress={() => printCard(r)}><Text style={styles.btnText}>فیس کارڈ پرنٹ کریں</Text></TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {screen === 'finance' && (
          <View>
            <View style={styles.card}>
              <Text style={styles.heading}>Finance خلاصہ</Text>
              <Text style={styles.big}>کل فیس: Rs. {totalFee}</Text>
              <Text style={[styles.big, { color: 'green' }]}>جمع شدہ: Rs. {collected} ({percent}%)</Text>
              <Text style={[styles.big, { color: 'red' }]}>بقایا: Rs. {arrears}</Text>
              <View style={styles.barBack}><View style={[styles.barFill, { width: percent + '%' }]} /></View>
            </View>
            <Text style={styles.heading}>کلاس وائز تفصیل</Text>
            {CLASSES.map(c => {
              const list = students.filter(s => s.cls === c);
              if (list.length === 0) return null;
              const t = list.reduce((a, s) => a + s.fee, 0);
              const p = list.reduce((a, s) => a + s.paid, 0);
              return (
                <View key={c} style={styles.card}>
                  <Text style={[styles.big, { fontWeight: 'bold' }]}>کلاس {c} - بچے: {list.length}</Text>
                  <Text>کل: Rs. {t} | جمع: Rs. {p} | بقایا: Rs. {t - p}</Text>
                </View>
              );
            })}
            <Text style={styles.heading}>فیس دینے والے ({paidList.length})</Text>
            {paidList.map(s => <View key={s.id} style={styles.card}><Text style={styles.big}>✓ {s.name} - کلاس {s.cls} - Rs. {s.paid}</Text></View>)}
            <Text style={styles.heading}>ڈیفالٹر ({defaulters.length})</Text>
            {defaulters.map(s => (
              <View key={s.id} style={styles.card}>
                <Text style={[styles.big, { color: 'red' }]}>{s.name} - کلاس {s.cls}</Text>
                <Text>والد: {s.father} | نمبر: {s.phone}</Text>
                <Text style={{ fontWeight: 'bold' }}>بقایا: Rs. {s.fee - s.paid}</Text>
              </View>
            ))}
          </View>
        )}
        <View style={{ height: 60 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#D6EAF8', padding: 14, paddingTop: 44 },
  header: { backgroundColor: '#fff', borderRadius: 18, padding: 18, alignItems: 'center', marginBottom: 14, elevation: 4 },
  logo: { width: 90, height: 90, borderRadius: 45 },
  logoEmpty: { width: 90, height: 90, borderRadius: 45, backgroundColor: '#D6EAF8', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#2471A3', borderStyle: 'dashed' },
  logoEmptyText: { textAlign: 'center', color: '#2471A3', fontWeight: 'bold' },
  school: { fontSize: 27, fontWeight: 'bold', color: 'red', textAlign: 'center', marginTop: 10 },
  sub: { color: '#1A5276', fontWeight: 'bold', marginTop: 2 },
  row: { flexDirection: 'row', marginBottom: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  btn: { backgroundColor: '#2471A3', padding: 13, borderRadius: 12, flex: 1, marginHorizontal: 3, elevation: 2 },
  btnOn: { backgroundColor: 'red' },
  btnText: { color: '#fff', textAlign: 'center', fontWeight: 'bold', fontSize: 15 },
  stat: { backgroundColor: '#fff', borderRadius: 14, padding: 16, flex: 1, marginHorizontal: 3, borderTopWidth: 5, elevation: 3 },
  statTitle: { color: '#555', fontSize: 15 },
  statValue: { fontSize: 21, fontWeight: 'bold', marginTop: 4 },
  card: { backgroundColor: '#fff', padding: 16, borderRadius: 14, marginBottom: 12, elevation: 2 },
  feeCard: { backgroundColor: '#fff', padding: 16, borderRadius: 14, marginBottom: 12, borderWidth: 2, borderColor: '#1A5276', elevation: 3 },
  big: { fontSize: 18, marginBottom: 6 },
  heading: { fontSize: 20, fontWeight: 'bold', marginVertical: 10, color: '#1A5276' },
  label: { fontSize: 16, fontWeight: 'bold', marginBottom: 8 },
  input: { backgroundColor: '#F4F8FB', padding: 14, borderRadius: 10, marginBottom: 12, fontSize: 17, borderWidth: 1, borderColor: '#AED6F1' },
  saveBtn: { backgroundColor: 'green', padding: 14, borderRadius: 10, marginTop: 10, marginHorizontal: 2 },
  deleteBtn: { backgroundColor: '#C0392B', padding: 14, borderRadius: 10, marginTop: 10, marginHorizontal: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 14 },
  chip: { backgroundColor: '#fff', paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, margin: 3, borderWidth: 1, borderColor: '#AED6F1' },
  chipOn: { backgroundColor: '#2471A3' },
  chipText: { color: '#333', fontWeight: 'bold' },
  chipTextOn: { color: '#fff', fontWeight: 'bold' },
  classBadge: { backgroundColor: '#D6EAF8', color: '#1A5276', fontWeight: 'bold', paddingVertical: 4, paddingHorizontal: 10, borderRadius: 12, overflow: 'hidden' },
  line: { borderBottomWidth: 1, borderBottomColor: '#ccc', marginVertical: 8 },
  barBack: { height: 16, backgroundColor: '#EAEDED', borderRadius: 8, overflow: 'hidden', marginTop: 6 },
  barFill: { height: 16, backgroundColor: 'green', borderRadius: 8 },
});
