import React, {useState, useEffect} from 'react';
import {View, Text, TouchableOpacity, StyleSheet, ScrollView, TextInput, Image, BackHandler, Alert} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';

export default function App() {
  const [screen, setScreen] = useState('dashboard');
  const [history, setHistory] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [logo, setLogo] = useState(null);
  const [session, setSession] = useState('2026-27');
  const [classes, setClasses] = useState([
    {id: 1, name: 'Class 1', fee: 2000},
    {id: 2, name: 'Class 2', fee: 2200},
    {id: 3, name: 'Class 3', fee: 2500},
    {id: 4, name: 'Class 4', fee: 2800},
    {id: 5, name: 'Class 5', fee: 3000},
  ]);
  const [students, setStudents] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [name, setName] = useState('');
  const [roll, setRoll] = useState('');
  const [selClass, setSelClass] = useState(1);
  const [className, setClassName] = useState('');
  const [classFee, setClassFee] = useState('');
  const [selStudent, setSelStudent] = useState(null);
  const [amount, setAmount] = useState('');
  const [month, setMonth] = useState('April');

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem('rps-data');
        if (raw) {
          const d = JSON.parse(raw);
          if (d.classes) setClasses(d.classes);
          if (d.students) setStudents(d.students);
          if (d.transactions) setTransactions(d.transactions);
          if (d.session) setSession(d.session);
          if (d.logo) setLogo(d.logo);
        }
      } catch (e) {}
      setLoaded(true);
    })();
  }, []);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem('rps-data', JSON.stringify({classes, students, transactions, session, logo})).catch(() => {});
  }, [classes, students, transactions, session, logo, loaded]);

  const go = next => {
    if (next === screen) return;
    setHistory([...history, screen]);
    setScreen(next);
  };
  const goBack = () => {
    if (history.length === 0) { setScreen('dashboard'); return; }
    const h = [...history];
    const prev = h.pop();
    setHistory(h);
    setScreen(prev);
  };
  const goHome = () => { setHistory([]); setScreen('dashboard'); };

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen !== 'dashboard') { goBack(); return true; }
      Alert.alert('Exit App', 'Are you sure you want to exit?', [
        {text: 'Cancel', style: 'cancel'},
        {text: 'Exit', onPress: () => BackHandler.exitApp()},
      ]);
      return true;
    });
    return () => sub.remove();
  }, [screen, history]);

  const pickLogo = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { Alert.alert('Permission', 'Gallery ki permission chahiye'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7, base64: true,
    });
    if (!result.canceled && result.assets && result.assets[0]) {
      const a = result.assets[0];
      setLogo(a.base64 ? 'data:image/jpeg;base64,' + a.base64 : a.uri);
    }
  };

  const feeOf = s => { const c = classes.find(x => x.id === s.classId); return c ? c.fee : 0; };
  const paidOf = s => transactions.filter(t => t.studentId === s.id).reduce((a, t) => a + t.amount, 0);
  const totalFee = students.reduce((a, s) => a + feeOf(s), 0);
  const collected = transactions.reduce((a, t) => a + t.amount, 0);
  const outstanding = totalFee - collected;
  const percent = totalFee > 0 ? Math.round((collected / totalFee) * 100) : 0;

  const addStudent = () => {
    if (!name.trim()) return;
    setStudents([...students, {id: Date.now(), name: name.trim(), roll: roll || '-', classId: selClass}]);
    setName(''); setRoll('');
  };
  const addClass = () => {
    if (!className.trim() || !classFee) return;
    setClasses([...classes, {id: Date.now(), name: className.trim(), fee: Number(classFee) || 0}]);
    setClassName(''); setClassFee('');
  };
  const collect = () => {
    if (!selStudent || !amount) return;
    const st = students.find(s => s.id === selStudent);
    setTransactions([{id: Date.now(), studentId: selStudent, student: st.name, amount: Number(amount) || 0, month: month, session: session}, ...transactions]);
    setAmount('');
    Alert.alert('Done', 'Fee receive ho gayi');
  };

  const Header = () => (
    <View style={s.header}>
      <TouchableOpacity style={s.logoWrap} onPress={pickLogo}>
        {logo ? <Image source={{uri: logo}} style={s.logoImg} /> : (
          <View style={s.logo}><Text style={s.logoText}>RPS</Text></View>
        )}
        <View style={s.badge}><Text style={s.badgeText}>+</Text></View>
      </TouchableOpacity>
      <Text style={s.school}>Rizwan Public School</Text>
      <Text style={s.sub}>Fee Management System</Text>
      <Text style={s.hint}>Logo lagane ke liye gol dayre par dabayen</Text>
    </View>
  );
  const Bar = ({title}) => (
    <View style={s.bar}>
      <TouchableOpacity onPress={goBack}><Text style={s.barText}>Back</Text></TouchableOpacity>
      <Text style={s.barText}>{title}</Text>
      <TouchableOpacity onPress={goHome}><Text style={s.barText}>Home</Text></TouchableOpacity>
    </View>
  );
  const Tile = ({t, d, dest, bg, fg}) => (
    <TouchableOpacity style={[s.tile, {backgroundColor: bg}]} onPress={() => go(dest)}>
      <Text style={[s.tileTitle, {color: fg}]}>{t}</Text>
      <Text style={s.tileSub}>{d}</Text>
    </TouchableOpacity>
  );
  const NavBtn = ({t, dest, purple}) => (
    <TouchableOpacity style={[s.nav, purple ? s.navPurple : null]} onPress={() => go(dest)}>
      <Text style={s.navText}>{t}</Text>
    </TouchableOpacity>
  );

  let body = null;

  if (screen === 'dashboard') {
    body = (
      <View>
        <View style={s.row}>
          <NavBtn t="Dashboard" dest="dashboard" />
          <NavBtn t="Students" dest="students" />
          <NavBtn t="Classes" dest="classes" />
        </View>
        <View style={s.row}>
          <NavBtn t="Fee Cards" dest="cards" />
          <NavBtn t="Finance" dest="finance" purple={true} />
        </View>
        <View style={s.card}>
          <View style={s.bar}>
            <Text style={s.barText}>Finance</Text>
            <Text style={s.barText}>{session}</Text>
          </View>
          <View style={s.grid}>
            <View style={[s.kpi, {backgroundColor: '#E7EFFA'}]}><Text style={s.kpiLabel}>Total Students</Text><Text style={s.kpiVal}>{students.length}</Text></View>
            <View style={[s.kpi, {backgroundColor: '#ECE6FA'}]}><Text style={s.kpiLabel}>Total Fee</Text><Text style={s.kpiVal}>Rs. {totalFee}</Text></View>
            <View style={[s.kpi, {backgroundColor: '#E4F5E6'}]}><Text style={s.kpiLabel}>Total Collected</Text><Text style={s.kpiVal}>Rs. {collected} ({percent}%)</Text></View>
            <View style={[s.kpi, {backgroundColor: '#FCE8EC'}]}><Text style={s.kpiLabel}>Total Outstanding</Text><Text style={s.kpiVal}>Rs. {outstanding}</Text></View>
          </View>
          <View style={s.rowBetween}><Text style={s.bold}>Fee Collection Progress</Text><Text style={s.bold}>{percent}%</Text></View>
          <View style={s.track}><View style={[s.fill, {width: percent + '%'}]} /></View>
          <View style={s.row}>
            <NavBtn t="Collect Fee" dest="collect" />
            <NavBtn t="Fee Report" dest="report" />
          </View>
          <View style={s.row}>
            <NavBtn t="Defaulters" dest="defaulters" />
            <NavBtn t="Transactions" dest="transactions" />
          </View>
        </View>
      </View>
    );
  } else if (screen === 'finance') {
    body = (
      <View style={s.card}>
        <Bar title="Finance" />
        <View style={s.grid}>
          <Tile t="Finance Dashboard" d="Overview and Summary" dest="dashboard" bg="#E7EFFA" fg="#1E4E8C" />
          <Tile t="Collect Fee" d="Receive Student Fee" dest="collect" bg="#E4F5E6" fg="#1B7A3E" />
          <Tile t="Fee Cards" d="View / Print Fee Card" dest="cards" bg="#ECE6FA" fg="#4C2A85" />
          <Tile t="Fee Report" d="Collection and Dues Reports" dest="report" bg="#FDF1E2" fg="#8A4B08" />
          <Tile t="Defaulters" d="Students with Due Fee" dest="defaulters" bg="#FCE8EC" fg="#9E1B32" />
          <Tile t="Transactions" d="All Fee Transactions" dest="transactions" bg="#E8F1FC" fg="#0D5C9E" />
          <Tile t="Fee Structure" d="Define Classes and Fees" dest="classes" bg="#E3F4EE" fg="#146C54" />
          <Tile t="Finance Settings" d="Session, Fee Heads and Options" dest="settings" bg="#EFE8FC" fg="#5E2CA5" />
        </View>
      </View>
    );
  } else if (screen === 'students') {
    body = (
      <View style={s.card}>
        <Bar title="Students" />
        <TextInput style={s.input} placeholder="Student name" value={name} onChangeText={setName} />
        <TextInput style={s.input} placeholder="Roll number" value={roll} onChangeText={setRoll} keyboardType="numeric" />
        <View style={s.chips}>
          {classes.map(c => (
            <TouchableOpacity key={c.id} style={[s.chip, selClass === c.id ? s.chipOn : null]} onPress={() => setSelClass(c.id)}>
              <Text style={selClass === c.id ? s.chipTextOn : s.chipText}>{c.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <TouchableOpacity style={s.bigBtn} onPress={addStudent}><Text style={s.navText}>Add Student</Text></TouchableOpacity>
        {students.map(st => (
          <View key={st.id} style={s.listRow}>
            <Text style={s.bold}>{st.name}</Text>
            <Text>Roll {st.roll} - Fee Rs. {feeOf(st)} - Paid Rs. {paidOf(st)}</Text>
          </View>
        ))}
        {students.length === 0 ? <Text style={s.empty}>No students yet</Text> : null}
      </View>
    );
  } else if (screen === 'classes') {
    body = (
      <View style={s.card}>
        <Bar title="Fee Structure" />
        {classes.map(c => (
          <View key={c.id} style={s.listRow}><Text style={s.bold}>{c.name}</Text><Text>Monthly Fee: Rs. {c.fee}</Text></View>
        ))}
        <TextInput style={s.input} placeholder="New class name" value={className} onChangeText={setClassName} />
        <TextInput style={s.input} placeholder="Monthly fee" value={classFee} onChangeText={setClassFee} keyboardType="numeric" />
        <TouchableOpacity style={s.bigBtn} onPress={addClass}><Text style={s.navText}>Add Class</Text></TouchableOpacity>
      </View>
    );
  } else if (screen === 'collect') {
    body = (
      <View style={s.card}>
        <Bar title="Collect Fee" />
        <Text style={s.bold}>Select Student</Text>
        <View style={s.chips}>
          {students.map(st => (
            <TouchableOpacity key={st.id} style={[s.chip, selStudent === st.id ? s.chipOn : null]} onPress={() => setSelStudent(st.id)}>
              <Text style={selStudent === st.id ? s.chipTextOn : s.chipText}>{st.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {students.length === 0 ? <Text style={s.empty}>Pehle Students mein student add karen</Text> : null}
        <TextInput style={s.input} placeholder="Month, e.g. April" value={month} onChangeText={setMonth} />
        <TextInput style={s.input} placeholder="Amount Rs." value={amount} onChangeText={setAmount} keyboardType="numeric" />
        <TouchableOpacity style={s.bigBtn} onPress={collect}><Text style={s.navText}>Receive Fee</Text></TouchableOpacity>
      </View>
    );
  } else if (screen === 'cards') {
    body = (
      <View>
        <Bar title="Fee Cards" />
        {students.map(st => (
          <View key={st.id} style={s.feeCard}>
            {logo ? <Image source={{uri: logo}} style={s.cardLogo} /> : null}
            <Text style={s.schoolSmall}>Rizwan Public School</Text>
            <Text style={s.bold}>{st.name}</Text>
            <Text>Roll: {st.roll}</Text>
            <Text>Session: {session}</Text>
            <Text>Monthly Fee: Rs. {feeOf(st)}</Text>
            <Text>Paid: Rs. {paidOf(st)}   Due: Rs. {feeOf(st) - paidOf(st)}</Text>
          </View>
        ))}
        {students.length === 0 ? <Text style={s.empty}>No students yet</Text> : null}
      </View>
    );
  } else if (screen === 'defaulters') {
    const list = students.filter(st => paidOf(st) < feeOf(st));
    body = (
      <View style={s.card}>
        <Bar title="Defaulters" />
        {list.map(st => (
          <View key={st.id} style={s.listRow}><Text style={s.bold}>{st.name}</Text><Text>Due: Rs. {feeOf(st) - paidOf(st)}</Text></View>
        ))}
        {list.length === 0 ? <Text style={s.empty}>No defaulters</Text> : null}
      </View>
    );
  } else if (screen === 'transactions') {
    body = (
      <View style={s.card}>
        <Bar title="Transactions" />
        {transactions.map(t => (
          <View key={t.id} style={s.listRow}><Text style={s.bold}>{t.student}</Text><Text>{t.month} - Rs. {t.amount} - {t.session}</Text></View>
        ))}
        {transactions.length === 0 ? <Text style={s.empty}>No transactions yet</Text> : null}
      </View>
    );
  } else if (screen === 'report') {
    body = (
      <View style={s.card}>
        <Bar title="Fee Report" />
        <View style={s.listRow}><Text>Total Students: {students.length}</Text></View>
        <View style={s.listRow}><Text>Total Fee: Rs. {totalFee}</Text></View>
        <View style={s.listRow}><Text>Collected: Rs. {collected} ({percent}%)</Text></View>
        <View style={s.listRow}><Text>Outstanding: Rs. {outstanding}</Text></View>
        {classes.map(c => {
          const cs = students.filter(st => st.classId === c.id);
          return <View key={c.id} style={s.listRow}><Text style={s.bold}>{c.name}</Text><Text>{cs.length} students - Rs. {cs.length * c.fee}</Text></View>;
        })}
      </View>
    );
  } else if (screen === 'settings') {
    body = (
      <View style={s.card}>
        <Bar title="Settings" />
        <Text style={s.bold}>Current Session</Text>
        <View style={s.chips}>
          {['2025-26', '2026-27', '2027-28'].map(x => (
            <TouchableOpacity key={x} style={[s.chip, session === x ? s.chipOn : null]} onPress={() => setSession(x)}>
              <Text style={session === x ? s.chipTextOn : s.chipText}>{x}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={s.empty}>Fee Heads: Tuition Fee, Admission Fee, Exam Fee</Text>
      </View>
    );
  }

  return (
    <ScrollView style={s.page} contentContainerStyle={s.wrap}>
      <Header />
      {body}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: {flex: 1, backgroundColor: '#DCEBFA'},
  wrap: {padding: 14, paddingTop: 36, paddingBottom: 30},
  header: {backgroundColor: '#ffffff', borderRadius: 20, padding: 18, alignItems: 'center', marginBottom: 14, elevation: 3},
  logoWrap: {width: 86, height: 86, marginBottom: 8},
  logo: {width: 86, height: 86, borderRadius: 43, backgroundColor: '#0A4DA2', alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#D4AF37'},
  logoImg: {width: 86, height: 86, borderRadius: 43, borderWidth: 3, borderColor: '#D4AF37'},
  logoText: {color: '#FFD700', fontSize: 24, fontWeight: 'bold'},
  badge: {position: 'absolute', right: 0, bottom: 0, width: 26, height: 26, borderRadius: 13, backgroundColor: '#C8102E', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#ffffff'},
  badgeText: {color: '#ffffff', fontWeight: 'bold', fontSize: 16},
  school: {fontSize: 27, fontWeight: '900', color: '#D40000', textAlign: 'center', textShadowColor: '#D4AF37', textShadowOffset: {width: 2, height: 2}, textShadowRadius: 1},
  schoolSmall: {fontSize: 18, fontWeight: '900', color: '#D40000', marginBottom: 6, textShadowColor: '#D4AF37', textShadowOffset: {width: 1, height: 1}, textShadowRadius: 1},
  sub: {fontSize: 17, fontWeight: 'bold', color: '#1B365D'},
  hint: {fontSize: 11, color: '#94A3B8', marginTop: 4},
  row: {flexDirection: 'row', gap: 8, marginBottom: 8},
  rowBetween: {flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, marginBottom: 6},
  nav: {flex: 1, backgroundColor: '#0A4DA2', borderRadius: 14, paddingVertical: 15, paddingHorizontal: 6, alignItems: 'center'},
  navPurple: {backgroundColor: '#5B21B6'},
  navText: {color: '#ffffff', fontWeight: 'bold', fontSize: 15, textAlign: 'center'},
  card: {backgroundColor: '#ffffff', borderRadius: 18, padding: 14, elevation: 3},
  bar: {backgroundColor: '#0A4DA2', borderRadius: 12, padding: 13, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12},
  barText: {color: '#ffffff', fontWeight: 'bold', fontSize: 15},
  grid: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between'},
  kpi: {width: '48%', borderRadius: 14, padding: 14, marginBottom: 10},
  kpiLabel: {fontSize: 13, color: '#334155'},
  kpiVal: {fontSize: 19, fontWeight: 'bold', color: '#1B365D', marginTop: 4},
  tile: {width: '48%', borderRadius: 16, padding: 18, marginBottom: 10, alignItems: 'center'},
  tileTitle: {fontSize: 16, fontWeight: 'bold', textAlign: 'center'},
  tileSub: {fontSize: 12, color: '#64748B', textAlign: 'center', marginTop: 5},
  track: {height: 14, backgroundColor: '#E2E8F0', borderRadius: 8, overflow: 'hidden', marginBottom: 14},
  fill: {height: 14, backgroundColor: '#1B7A3E', borderRadius: 8},
  bold: {fontWeight: 'bold', color: '#1B365D', fontSize: 15},
  input: {borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 10, padding: 12, marginBottom: 10, backgroundColor: '#ffffff'},
  chips: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 8},
  chip: {borderWidth: 1, borderColor: '#0A4DA2', borderRadius: 20, paddingVertical: 8, paddingHorizontal: 13},
  chipOn: {backgroundColor: '#0A4DA2'},
  chipText: {color: '#0A4DA2', fontWeight: 'bold'},
  chipTextOn: {color: '#ffffff', fontWeight: 'bold'},
  bigBtn: {backgroundColor: '#0A4DA2', borderRadius: 12, padding: 15, alignItems: 'center', marginVertical: 8},
  listRow: {backgroundColor: '#F1F5F9', borderRadius: 10, padding: 12, marginBottom: 8},
  feeCard: {backgroundColor: '#ffffff', borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 2, borderColor: '#0A4DA2', alignItems: 'center'},
  cardLogo: {width: 60, height: 60, borderRadius: 30, marginBottom: 6},
  empty: {textAlign: 'center', color: '#64748B', padding: 14},
});
