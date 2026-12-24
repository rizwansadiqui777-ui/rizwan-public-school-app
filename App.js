import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, Image, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

const CLASSES = ['Playgroup','Nursery','KG','1','2','3','4','5','6','7','8','9','10'];
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const empty = { students:[], teachers:[], payments:[], expenses:[], salaries:[], classFees:{}, school:'Rizwan Public School', logo:'' };
const uid = () => Date.now().toString() + Math.random().toString(36).slice(2,7);
const rs = n => 'Rs. ' + (Number(n)||0).toLocaleString();
const thisMonth = () => MONTHS[new Date().getMonth()] + ' ' + new Date().getFullYear();

async function pickPhoto(setter) {
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes:['images'], quality:0.4, base64:true });
  if (!r.canceled && r.assets[0]) setter('data:image/jpeg;base64,' + r.assets[0].base64);
}
async function sharePDF(html) {
  try {
    const f = await Print.printToFileAsync({ html });
    await Sharing.shareAsync(f.uri, { mimeType:'application/pdf' });
  } catch(e) { Alert.alert('Error', e.message); }
}
function receiptHTML(data, title, rows, total) {
  const tr = rows.map(r => `<tr><td>${r[0]}</td><td style="text-align:right">${r[1]}</td></tr>`).join('');
  return `<html><body style="font-family:Arial;padding:30px">
  ${data.logo ? `<img src="${data.logo}" style="width:90px;height:90px;object-fit:contain"/>` : ''}
  <h1 style="margin:5px 0">${data.school}</h1><h2>${title}</h2>
  <p>Date: ${new Date().toLocaleDateString()}</p>
  <table style="width:100%;border-collapse:collapse" border="1" cellpadding="10">${tr}
  <tr><td><b>Total</b></td><td style="text-align:right"><b>${total}</b></td></tr></table>
  <p style="margin-top:40px">Signature: _______________</p></body></html>`;
}
function Btn({ t, onPress, color }) {
  return <TouchableOpacity style={[s.btn, color && { backgroundColor: color }]} onPress={onPress}><Text style={s.btnT}>{t}</Text></TouchableOpacity>;
}
function Field({ label, value, onChange, num, ph }) {
  return <View><Text style={s.label}>{label}</Text>
    <TextInput style={s.input} value={String(value ?? '')} onChangeText={onChange} keyboardType={num ? 'numeric' : 'default'} placeholder={ph || label} /></View>;
}
function Chips({ items, value, onPick }) {
  return <View style={s.chips}>{items.map(i =>
    <TouchableOpacity key={i} onPress={() => onPick(i)} style={[s.chip, value === i && s.chipOn]}>
      <Text style={value === i ? s.chipTOn : s.chipT}>{i}</Text></TouchableOpacity>)}</View>;
}

export default function App() {
  const [data, setData] = useState(empty);
  const [screen, setScreen] = useState('home');
  const [form, setForm] = useState({});
  const [sel, setSel] = useState(null);
  const [month, setMonth] = useState(thisMonth());
  const [search, setSearch] = useState('');

  useEffect(() => { (async () => {
    const saved = await AsyncStorage.getItem('rps_v2');
    if (saved) { setData({ ...empty, ...JSON.parse(saved) }); return; }
    const oldS = await AsyncStorage.getItem('students');
    const oldT = await AsyncStorage.getItem('teachers');
    setData({ ...empty,
      students: oldS ? JSON.parse(oldS) : [],
      teachers: oldT ? JSON.parse(oldT) : [] });
  })(); }, []);

  const save = d => { setData(d); AsyncStorage.setItem('rps_v2', JSON.stringify(d)); };
  const setF = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const go = (sc, f) => { setForm(f || {}); setScreen(sc); };

  const feeOf = st => Number(st.fee ?? data.classFees[st.className] ?? 0);
  const paidOf = id => data.payments.filter(p => p.studentId === id && p.month === month).reduce((a, p) => a + Number(p.amount || 0), 0);
  const pendingOf = st => Math.max(0, feeOf(st) - (Number(st.concession) || 0) - paidOf(st.id));
  const income = data.payments.filter(p => p.month === month).reduce((a, p) => a + Number(p.amount || 0), 0);
  const expense = data.expenses.filter(e => e.month === month).reduce((a, e) => a + Number(e.amount || 0), 0)
    + data.salaries.filter(x => x.month === month && x.paid).reduce((a, x) => a + Number(x.net || 0), 0);

  
  const Header = ({ t, back }) => <View style={s.head}>
    {back ? <TouchableOpacity onPress={() => setScreen(back)}><Text style={s.back}>‹ Back</Text></TouchableOpacity> : <Text style={s.back}> </Text>}
    <Text style={s.title}>{t}</Text><Text style={s.back}> </Text></View>;

  if (screen === 'home') return <ScrollView style={s.page}>
    {data.logo ? <Image source={{ uri: data.logo }} style={s.logo} /> : null}
    <Text style={s.school}>{data.school}</Text>
    <Text style={s.sub}>{month}</Text>
    <View style={s.row}>
      <View style={s.card}><Text style={s.big}>{data.students.length}</Text><Text>Students</Text></View>
      <View style={s.card}><Text style={s.big}>{data.teachers.length}</Text><Text>Teachers</Text></View>
      <View style={s.card}><Text style={s.big}>{rs(income - expense)}</Text><Text>Balance</Text></View>
    </View>
    <Btn t="👨‍🎓  Students Record" onPress={() => go('students')} />
    <Btn t="💰  Fee Management" onPress={() => go('fees')} />
    <Btn t="👩‍🏫  Teachers" onPress={() => go('teachers')} />
    <Btn t="🧾  Payroll" onPress={() => go('payroll')} />
    <Btn t="📊  Finance" onPress={() => go('finance')} />
    <Btn t="⚙️  Settings / Logo" onPress={() => go('settings', { school: data.school })} />
  </ScrollView>;

  if (screen === 'students') return <View style={s.page}>
    <Header t="Students Record" back="home" />
    <TextInput style={s.input} placeholder="Search name..." value={search} onChangeText={setSearch} />
    <Btn t="+ Add Student" onPress={() => go('studentForm', { className: '1' })} />
    <ScrollView>{data.students.filter(x => (x.name || '').toLowerCase().includes(search.toLowerCase())).map(st =>
      <TouchableOpacity key={st.id} style={s.item} onPress={() => go('studentForm', { ...st, className: st.className || st.class || '1' })}>
        {st.photo ? <Image source={{ uri: st.photo }} style={s.thumb} /> : <View style={s.thumb} />}
        <View style={{ flex: 1 }}><Text style={s.name}>{st.name}</Text>
          <Text>Father: {st.father || '-'}  •  Class {st.className || st.class || '-'}</Text>
          <Text>{st.contact || ''}  {st.orphan ? '• Orphan' : ''}</Text></View>
      </TouchableOpacity>)}</ScrollView>
  </View>;

  if (screen === 'studentForm') return <ScrollView style={s.page}>
    <Header t="Student" back="students" />
    {form.photo ? <Image source={{ uri: form.photo }} style={s.photo} /> : null}
    <Btn t="📷  Add Photo" onPress={() => pickPhoto(v => setF('photo', v))} />
    <Field label="Name" value={form.name} onChange={v => setF('name', v)} />
    <Field label="Father Name" value={form.father} onChange={v => setF('father', v)} />
    <Field label="Contact" value={form.contact} onChange={v => setF('contact', v)} num />
    <Field label="Date of Birth" value={form.dob} onChange={v => setF('dob', v)} ph="e.g. 12-05-2018" />
    <Text style={s.label}>Class</Text>
    <Chips items={CLASSES} value={form.className} onPick={v => setF('className', v)} />
    <Field label="Monthly Fee (khali chorain to class fee lagegi)" value={form.fee} onChange={v => setF('fee', v)} num />
    <Btn t={form.orphan ? '☑  Orphan' : '☐  Orphan'} color={form.orphan ? '#7b1fa2' : '#888'} onPress={() => setF('orphan', !form.orphan)} />
    <Field label="Orphan / Concession Amount" value={form.concession} onChange={v => setF('concession', v)} num />
    {form.birthCert ? <Image source={{ uri: form.birthCert }} style={s.cert} /> : null}
    <Btn t="🪪  Add Birth Certificate" onPress={() => pickPhoto(v => setF('birthCert', v))} />
    <Btn t="Save Student" color="#2e7d32" onPress={() => {
      if (!form.name) return Alert.alert('Name likhen');
      const st = { ...form, id: form.id || uid() };
      const list = form.id ? data.students.map(x => x.id === st.id ? st : x) : [...data.students, st];
      save({ ...data, students: list }); setScreen('students');
    }} />
    {form.id ? <Btn t="Delete Student" color="#c62828" onPress={() => {
      save({ ...data, students: data.students.filter(x => x.id !== form.id) }); setScreen('students');
    }} /> : null}
  </ScrollView>;

  if (screen === 'fees') {
    const totalFee = data.students.reduce((a, x) => a + feeOf(x), 0);
    const totalPending = data.students.reduce((a, x) => a + pendingOf(x), 0);
    return <View style={s.page}>
      <Header t="Fee Management" back="home" />
      <Chips items={MONTHS} value={month.split(' ')[0]} onPick={m => setMonth(m + ' ' + new Date().getFullYear())} />
      <View style={s.row}>
        <View style={s.card}><Text style={s.big}>{rs(totalFee)}</Text><Text>Total Fee</Text></View>
        <View style={s.card}><Text style={s.big}>{rs(income)}</Text><Text>Collected</Text></View>
        <View style={s.card}><Text style={s.big}>{rs(totalPending)}</Text><Text>Pending</Text></View>
      </View>
      <Btn t="Class-wise Fee Set Karen" onPress={() => go('classFees', { ...data.classFees })} />
      <ScrollView>{data.students.map(st =>
        <TouchableOpacity key={st.id} style={s.item} onPress={() => { setSel(st); go('collect', { amount: String(pendingOf(st)) }); }}>
          <View style={{ flex: 1 }}><Text style={s.name}>{st.name} • Class {st.className || st.class}</Text>
            <Text>Fee {rs(feeOf(st))}  Concession {rs(st.concession)}  Paid {rs(paidOf(st.id))}</Text></View>
          <Text style={{ color: pendingOf(st) ? '#c62828' : '#2e7d32', fontWeight: 'bold' }}>{pendingOf(st) ? rs(pendingOf(st)) : 'Paid ✓'}</Text>
        </TouchableOpacity>)}</ScrollView>
    </View>;
  }

  if (screen === 'classFees') return <ScrollView style={s.page}>
    <Header t="Class-wise Fee" back="fees" />
    {CLASSES.map(c => <Field key={c} label={'Class ' + c + ' Fee'} value={form[c]} onChange={v => setF(c, v)} num />)}
    <Btn t="Save Fees" color="#2e7d32" onPress={() => { save({ ...data, classFees: form }); setScreen('fees'); }} />
  </ScrollView>;

  if (screen === 'collect' && sel) return <ScrollView style={s.page}>
    <Header t="Collect Fee" back="fees" />
    <Text style={s.name}>{sel.name} • Class {sel.className || sel.class}</Text>
    <Text>Month: {month}   Pending: {rs(pendingOf(sel))}</Text>
    <Field label="Amount Received" value={form.amount} onChange={v => setF('amount', v)} num />
    <Btn t="Save + Fee Receipt Bhejen" color="#2e7d32" onPress={() => {
      const amt = Number(form.amount) || 0;
      save({ ...data, payments: [...data.payments, { id: uid(), studentId: sel.id, month, amount: amt, date: new Date().toLocaleDateString() }] });
      sharePDF(receiptHTML(data, 'Fee Receipt', [
        ['Student', sel.name], ['Father', sel.father || '-'], ['Class', sel.className || sel.class || '-'],
        ['Month', month], ['Total Fee', rs(feeOf(sel))], ['Concession', rs(sel.concession)],
        ['Received', rs(amt)], ['Pending', rs(Math.max(0, pendingOf(sel) - amt))]
      ], rs(amt)));
      setScreen('fees');
    }} />
  </ScrollView>;

  if (screen === 'teachers') return <View style={s.page}>
    <Header t="Teachers" back="home" />
    <Btn t="+ Add Teacher" onPress={() => go('teacherForm')} />
    <ScrollView>{data.teachers.map(t =>
      <TouchableOpacity key={t.id} style={s.item} onPress={() => go('teacherForm', { ...t })}>
        {t.photo ? <Image source={{ uri: t.photo }} style={s.thumb} /> : <View style={s.thumb} />}
        <View style={{ flex: 1 }}><Text style={s.name}>{t.name}</Text>
          <Text>{t.subject || ''}  {t.contact || ''}</Text><Text>Salary {rs(t.salary)}</Text></View>
      </TouchableOpacity>)}</ScrollView>
  </View>;

  if (screen === 'teacherForm') return <ScrollView style={s.page}>
    <Header t="Teacher" back="teachers" />
    {form.photo ? <Image source={{ uri: form.photo }} style={s.photo} /> : null}
    <Btn t="📷  Add Photo" onPress={() => pickPhoto(v => setF('photo', v))} />
    <Field label="Name" value={form.name} onChange={v => setF('name', v)} />
    <Field label="Subject / Class" value={form.subject} onChange={v => setF('subject', v)} />
    <Field label="Contact" value={form.contact} onChange={v => setF('contact', v)} num />
    <Field label="Monthly Salary" value={form.salary} onChange={v => setF('salary', v)} num />
    <Btn t="Save Teacher" color="#2e7d32" onPress={() => {
      if (!form.name) return Alert.alert('Name likhen');
      const t = { ...form, id: form.id || uid() };
      save({ ...data, teachers: form.id ? data.teachers.map(x => x.id === t.id ? t : x) : [...data.teachers, t] });
      setScreen('teachers');
    }} />
    {form.id ? <Btn t="Delete Teacher" color="#c62828" onPress={() => {
      save({ ...data, teachers: data.teachers.filter(x => x.id !== form.id) }); setScreen('teachers');
    }} /> : null}
  </ScrollView>;

  if (screen === 'payroll') return <View style={s.page}>
    <Header t="Payroll" back="home" />
    <Chips items={MONTHS} value={month.split(' ')[0]} onPick={m => setMonth(m + ' ' + new Date().getFullYear())} />
    <ScrollView>{data.teachers.map(t => {
      const rec = data.salaries.find(x => x.teacherId === t.id && x.month === month);
      return <TouchableOpacity key={t.id} style={s.item} onPress={() => { setSel(t); go('payForm', rec ? { ...rec } : { salary: t.salary || '', advance: '', deduction: '' }); }}>
        <View style={{ flex: 1 }}><Text style={s.name}>{t.name}</Text><Text>Salary {rs(t.salary)}</Text></View>
        <Text style={{ color: rec && rec.paid ? '#2e7d32' : '#c62828', fontWeight: 'bold' }}>{rec && rec.paid ? 'Paid ✓ ' + rs(rec.net) : 'Unpaid'}</Text>
      </TouchableOpacity>;
    })}</ScrollView>
  </View>;

  if (screen === 'payForm' && sel) {
    const net = (Number(form.salary) || 0) - (Number(form.advance) || 0) - (Number(form.deduction) || 0);
    const savePay = paid => {
      const rec = { id: form.id || uid(), teacherId: sel.id, month, salary: form.salary, advance: form.advance, deduction: form.deduction, net, paid, date: new Date().toLocaleDateString() };
      save({ ...data, salaries: form.id ? data.salaries.map(x => x.id === rec.id ? rec : x) : [...data.salaries, rec] });
      return rec;
    };
    return <ScrollView style={s.page}>
      <Header t="Salary" back="payroll" />
      <Text style={s.name}>{sel.name} • {month}</Text>
      <Field label="Salary" value={form.salary} onChange={v => setF('salary', v)} num />
      <Field label="Advance" value={form.advance} onChange={v => setF('advance', v)} num />
      <Field label="Deduction / Chhutti" value={form.deduction} onChange={v => setF('deduction', v)} num />
      <Text style={s.big}>Net Pay: {rs(net)}</Text>
      <Btn t="Save (Unpaid)" onPress={() => { savePay(false); setScreen('payroll'); }} />
      <Btn t="Pay + Salary Slip Bhejen" color="#2e7d32" onPress={() => {
        savePay(true);
        sharePDF(receiptHTML(data, 'Salary Slip', [
          ['Teacher', sel.name], ['Month', month], ['Salary', rs(form.salary)],
          ['Advance', rs(form.advance)], ['Deduction', rs(form.deduction)]
        ], rs(net)));
        setScreen('payroll');
      }} />
    </ScrollView>;
  }

  if (screen === 'finance') return <View style={s.page}>
    <Header t="Finance" back="home" />
    <Chips items={MONTHS} value={month.split(' ')[0]} onPick={m => setMonth(m + ' ' + new Date().getFullYear())} />
    <View style={s.row}>
      <View style={s.card}><Text style={s.big}>{rs(income)}</Text><Text>Income</Text></View>
      <View style={s.card}><Text style={s.big}>{rs(expense)}</Text><Text>Expenses</Text></View>
      <View style={s.card}><Text style={s.big}>{rs(income - expense)}</Text><Text>Balance</Text></View>
    </View>
    <Btn t="+ Add Expense" onPress={() => go('expenseForm')} />
    <ScrollView>
      <Text style={s.label}>Expenses</Text>
      {data.expenses.filter(e => e.month === month).map(e =>
        <View key={e.id} style={s.item}><Text style={{ flex: 1 }}>{e.title} • {e.date}</Text><Text>{rs(e.amount)}</Text></View>)}
      <Text style={s.label}>Teacher Salaries Paid</Text>
      {data.salaries.filter(x => x.month === month && x.paid).map(x => {
        const t = data.teachers.find(y => y.id === x.teacherId);
        return <View key={x.id} style={s.item}><Text style={{ flex: 1 }}>{t ? t.name : 'Teacher'} • {x.date}</Text><Text>{rs(x.net)}</Text></View>;
      })}
    </ScrollView>
  </View>;

  if (screen === 'expenseForm') return <ScrollView style={s.page}>
    <Header t="Add Expense" back="finance" />
    <Field label="Title (Bijli, Rent, Stationery...)" value={form.title} onChange={v => setF('title', v)} />
    <Field label="Amount" value={form.amount} onChange={v => setF('amount', v)} num />
    <Btn t="Save Expense" color="#2e7d32" onPress={() => {
      save({ ...data, expenses: [...data.expenses, { id: uid(), title: form.title || 'Expense', amount: Number(form.amount) || 0, month, date: new Date().toLocaleDateString() }] });
      setScreen('finance');
    }} />
  </ScrollView>;

  if (screen === 'settings') return <ScrollView style={s.page}>
    <Header t="Settings" back="home" />
    {data.logo ? <Image source={{ uri: data.logo }} style={s.logo} /> : null}
    <Btn t="🖼️  Logo Add / Change Karen" onPress={() => pickPhoto(v => save({ ...data, logo: v }))} />
    <Field label="School Name" value={form.school} onChange={v => setF('school', v)} />
    <Btn t="Save" color="#2e7d32" onPress={() => { save({ ...data, school: form.school || data.school }); setScreen('home'); }} />
  </ScrollView>;

  return <View style={s.page}><Text>Loading...</Text></View>;
}

const s = StyleSheet.create({
  page: { flex: 1, padding: 16, paddingTop: 45, backgroundColor: '#f5f7fa' },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  back: { color: '#1565c0', fontSize: 16, width: 70 },
  title: { fontSize: 21, fontWeight: 'bold' },
  school: { fontSize: 24, fontWeight: 'bold', textAlign: 'center', marginTop: 8 },
  sub: { textAlign: 'center', color: '#666', marginBottom: 12 },
  logo: { width: 110, height: 110, alignSelf: 'center', resizeMode: 'contain' },
  photo: { width: 120, height: 120, borderRadius: 60, alignSelf: 'center' },
  cert: { width: '100%', height: 220, resizeMode: 'contain', marginVertical: 8 },
  row: { flexDirection: 'row', gap: 8, marginVertical: 10 },
  card: { flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 12, alignItems: 'center' },
  big: { fontSize: 17, fontWeight: 'bold', marginVertical: 6 },
  btn: { backgroundColor: '#1565c0', borderRadius: 12, padding: 15, marginVertical: 6, alignItems: 'center' },
  btnT: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  label: { fontWeight: 'bold', marginTop: 12, marginBottom: 4 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#ccc', borderRadius: 10, padding: 12, marginVertical: 4 },
  item: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, padding: 12, marginVertical: 5 },
  thumb: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#ddd', marginRight: 12 },
  name: { fontSize: 16, fontWeight: 'bold' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 6 },
  chip: { backgroundColor: '#e0e0e0', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 7 },
  chipOn: { backgroundColor: '#1565c0' },
  chipT: { color: '#333' },
  chipTOn: { color: '#fff', fontWeight: 'bold' },
});
