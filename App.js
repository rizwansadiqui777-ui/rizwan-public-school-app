import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  AppState,
  BackHandler,
  Image,
  Modal,
  SafeAreaView,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

let AsyncStorage = null;
let ImagePicker = null;
let FileSystem = null;
let Print = null;

try {
  AsyncStorage = require('@react-native-async-storage/async-storage').default;
} catch {}
try {
  ImagePicker = require('expo-image-picker');
} catch {}
try {
  FileSystem = require('expo-file-system');
} catch {}
try {
  Print = require('expo-print');
} catch {}

const STORAGE_KEY = '@rps_fee_finance_db_v1';
let memoryStore = '';

const DEFAULT_MONTH = new Date().toISOString().slice(0, 7);

const DEFAULT_DB = {
  logoUri: '',
  activeSession: '2026-27',
  activeMonth: DEFAULT_MONTH,
  sessions: ['2026-27', '2025-26'],
  classes: [
    { id: 'c1', name: 'Class 1', section: 'A', monthlyFee: 600 },
    { id: 'c2', name: 'Class 5', section: 'A', monthlyFee: 1200 },
  ],
  students: [],
  payments: [],
  transactions: [],
  staff: ['Principal Office', 'Electricity Bill', 'Building Rent', 'Stationery Vendor'],
  voucherSeq: 1,
};

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function uid(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function cleanNum(v) {
  const n = Number(String(v ?? 0).replace(/[^0-9.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

function fmtRs(n) {
  return `Rs. ${cleanNum(n).toLocaleString()}`;
}

export default function App() {
  const [db, setDb] = useState(() => clone(DEFAULT_DB));
  const [hydrated, setHydrated] = useState(false);
  const [saveStatus, setSaveStatus] = useState('Offline Ready');
  const [navStack, setNavStack] = useState(['dashboard']);

  const [clsName, setClsName] = useState('');
  const [clsSection, setClsSection] = useState('A');
  const [clsFee, setClsFee] = useState('');
  const [editingClassId, setEditingClassId] = useState(null);

  const [stName, setStName] = useState('');
  const [stFather, setStFather] = useState('');
  const [stRoll, setStRoll] = useState('');
  const [stClassId, setStClassId] = useState('c1');
  const [stPhone, setStPhone] = useState('');
  const [stDiscount, setStDiscount] = useState('0');
  const [editingStudentId, setEditingStudentId] = useState(null);

  const [payStudentId, setPayStudentId] = useState('');
  const [payMonth, setPayMonth] = useState(DEFAULT_MONTH);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Cash');
  const [payNote, setPayNote] = useState('Monthly Fee');

  const [txType, setTxType] = useState('OUT');
  const [txCategory, setTxCategory] = useState('');
  const [txParty, setTxParty] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txMethod, setTxMethod] = useState('Cash');
  const [txFilter, setTxFilter] = useState('ALL');
  const [txSearch, setTxSearch] = useState('');
  const [editingTxId, setEditingTxId] = useState(null);

  const [newSession, setNewSession] = useState('');
  const [newStaff, setNewStaff] = useState('');
  const [backupJson, setBackupJson] = useState('');
  const [selectedCardStudentId, setSelectedCardStudentId] = useState('');

  const [confirmState, setConfirmState] = useState({ visible: false, message: '', onConfirm: null });
  const writeQueueRef = useRef(Promise.resolve());
  const dbRef = useRef(db);
  dbRef.current = db;

  const currentScreen = navStack[navStack.length - 1] || 'dashboard';
  const activeMonth = db.activeMonth || DEFAULT_MONTH;

  const persistNow = (nextDb, label = 'Saved Offline') => {
    const serialized = JSON.stringify(nextDb);
    writeQueueRef.current = writeQueueRef.current.then(async () => {
      try {
        if (AsyncStorage) {
          await AsyncStorage.setItem(STORAGE_KEY, serialized);
          setSaveStatus(`${label} • ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
          return;
        }
      } catch {}
      memoryStore = serialized;
      setSaveStatus(`Memory Offline • ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
    });
  };

  const commitDb = (updater, label = 'Saved Offline') => {
    setDb((prev) => {
      const next = typeof updater === 'function' ? updater(clone(prev)) : clone(updater);
      persistNow(next, label);
      return next;
    });
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const raw = AsyncStorage ? (await AsyncStorage.getItem(STORAGE_KEY)) || '' : memoryStore;
        if (raw && active) {
          const parsed = JSON.parse(raw);
          const classes = Array.isArray(parsed.classes) && parsed.classes.length ? parsed.classes : clone(DEFAULT_DB.classes);
          const students = (Array.isArray(parsed.students) ? parsed.students : []).map((s) => {
            const cls = classes.find((c) => c.id === s.classId);
            const monthlyFee = cleanNum(s.monthlyFee ?? cls?.monthlyFee ?? 0);
            return { ...s, monthlyFee, discount: Math.max(0, cleanNum(s.discount)) };
          });
          const payments = (Array.isArray(parsed.payments) ? parsed.payments : []).map((p) => ({
            ...p,
            month: p.month || String(p.date || '').slice(0, 7) || DEFAULT_MONTH,
            amount: cleanNum(p.amount),
          }));

          setDb({
            ...clone(DEFAULT_DB),
            ...parsed,
            activeMonth: parsed.activeMonth || DEFAULT_MONTH,
            sessions: Array.isArray(parsed.sessions) && parsed.sessions.length ? parsed.sessions : clone(DEFAULT_DB.sessions),
            classes,
            students,
            payments,
            transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
            staff: Array.isArray(parsed.staff) ? parsed.staff : clone(DEFAULT_DB.staff),
          });
          setPayMonth(parsed.activeMonth || DEFAULT_MONTH);
          setSaveStatus('Loaded Offline');
        }
      } catch {
        setSaveStatus('Offline Ready');
      } finally {
        if (active) setHydrated(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background' || state === 'inactive') {
        persistNow(dbRef.current, 'Auto-saved');
      }
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (navStack.length > 1) {
        setNavStack((prev) => prev.slice(0, -1));
        return true;
      }
      setConfirmState({
        visible: true,
        message: 'Are you sure you want to exit Rizwan Public School Fee Management System?',
        onConfirm: () => BackHandler.exitApp(),
      });
      return true;
    });
    return () => sub.remove();
  }, [navStack]);

  const navigate = (screen) => setNavStack((prev) => (prev[prev.length - 1] === screen ? prev : [...prev, screen]));
  const goBack = () => navStack.length > 1 && setNavStack((prev) => prev.slice(0, -1));
  const goHome = () => setNavStack(['dashboard']);
  const askConfirm = (message, onConfirm) => setConfirmState({ visible: true, message, onConfirm });

  const pickLogo = async () => {
    if (!ImagePicker) {
      Alert.alert('Offline Notice', 'Install expo-image-picker to select a logo.');
      return;
    }
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.8 });
    if (res.canceled || !res.assets?.[0]?.uri) return;
    let finalUri = res.assets[0].uri;
    if (FileSystem?.documentDirectory) {
      try {
        const dest = `${FileSystem.documentDirectory}school-logo.png`;
        await FileSystem.copyAsync({ from: finalUri, to: dest });
        finalUri = dest;
      } catch {}
    }
    commitDb((d) => ({ ...d, logoUri: finalUri }), 'Logo Saved Offline');
  };

  const sessionStudents = useMemo(
    () => db.students.filter((s) => s.session === db.activeSession),
    [db.students, db.activeSession]
  );

  const getStudentMonthlyGross = (student) => {
    const cls = db.classes.find((c) => c.id === student.classId);
    return cleanNum(student.monthlyFee ?? cls?.monthlyFee ?? 0);
  };

  const getStudentMonthlyNet = (student) =>
    Math.max(0, getStudentMonthlyGross(student) - Math.max(0, cleanNum(student.discount)));

  const getStudentMonthPaid = (studentId, month = activeMonth) =>
    db.payments
      .filter(
        (p) =>
          p.studentId === studentId &&
          p.session === db.activeSession &&
          (p.month || String(p.date || '').slice(0, 7)) === month
      )
      .reduce((sum, p) => sum + cleanNum(p.amount), 0);

  const metrics = useMemo(() => {
    const totalStudents = sessionStudents.length;
    const totalFee = sessionStudents.reduce((sum, s) => sum + getStudentMonthlyNet(s), 0);
    const totalCollected = sessionStudents.reduce((sum, s) => sum + getStudentMonthPaid(s.id, activeMonth), 0);
    const totalOutstanding = Math.max(0, totalFee - totalCollected);
    const pct = totalFee > 0 ? Math.min(100, Math.round((totalCollected / totalFee) * 100)) : 0;

    const txSession = db.transactions.filter((t) => t.session === db.activeSession);
    const moneyIn = txSession.filter((t) => t.type === 'IN').reduce((sum, t) => sum + cleanNum(t.amount), 0);
    const moneyOut = txSession.filter((t) => t.type === 'OUT').reduce((sum, t) => sum + cleanNum(t.amount), 0);
    const netCash = moneyIn - moneyOut;

    return { totalStudents, totalFee, totalCollected, totalOutstanding, pct, moneyIn, moneyOut, netCash };
  }, [sessionStudents, db.payments, db.transactions, db.activeSession, activeMonth, db.classes]);

  const saveClass = () => {
    const fee = cleanNum(clsFee);
    if (!clsName.trim() || fee <= 0) return;
    commitDb((d) => {
      if (editingClassId) {
        d.classes = d.classes.map((c) =>
          c.id === editingClassId ? { ...c, name: clsName.trim(), section: clsSection.trim() || 'A', monthlyFee: fee } : c
        );
        d.students = d.students.map((s) => (s.classId === editingClassId ? { ...s, monthlyFee: fee } : s));
      } else {
        d.classes.push({ id: uid('cls'), name: clsName.trim(), section: clsSection.trim() || 'A', monthlyFee: fee });
      }
      return d;
    }, editingClassId ? 'Class Updated' : 'Class Saved');
    setEditingClassId(null);
    setClsName('');
    setClsSection('A');
    setClsFee('');
  };

  const deleteClass = (id) => {
    askConfirm('Delete this class?', () => {
      commitDb((d) => ({ ...d, classes: d.classes.filter((c) => c.id !== id) }), 'Class Deleted');
    });
  };

  const saveStudent = () => {
    if (!stName.trim()) return;
    const cls = db.classes.find((c) => c.id === stClassId) || db.classes[0];
    const monthlyFee = cleanNum(cls?.monthlyFee);
    const discount = Math.max(0, cleanNum(stDiscount));
    commitDb((d) => {
      if (editingStudentId) {
        d.students = d.students.map((s) =>
          s.id === editingStudentId
            ? {
                ...s,
                name: stName.trim(),
                father: stFather.trim(),
                rollNo: stRoll.trim() || 'N/A',
                classId: cls?.id || s.classId,
                phone: stPhone.trim(),
                discount,
                monthlyFee,
              }
            : s
        );
      } else {
        d.students.push({
          id: uid('st'),
          session: d.activeSession,
          name: stName.trim(),
          father: stFather.trim(),
          rollNo: stRoll.trim() || 'N/A',
          classId: cls?.id || '',
          phone: stPhone.trim(),
          discount,
          monthlyFee,
        });
      }
      return d;
    }, editingStudentId ? 'Student Updated' : 'Student Saved');
    setEditingStudentId(null);
    setStName('');
    setStFather('');
    setStRoll('');
    setStPhone('');
    setStDiscount('0');
  };

  const deleteStudent = (id) => {
    askConfirm('Delete this student and related fee records?', () => {
      commitDb((d) => {
        const removedPayIds = d.payments.filter((p) => p.studentId === id).map((p) => p.id);
        d.payments = d.payments.filter((p) => p.studentId !== id);
        d.transactions = d.transactions.filter((t) => !removedPayIds.includes(t.paymentId));
        d.students = d.students.filter((s) => s.id !== id);
        return d;
      }, 'Student Deleted');
    });
  };

  const collectFee = () => {
    const targetId = payStudentId || sessionStudents[0]?.id;
    const amount = cleanNum(payAmount);
    const st = sessionStudents.find((s) => s.id === targetId);
    const month = (payMonth || activeMonth).trim() || activeMonth;
    if (!st || amount <= 0) return;

    commitDb((d) => {
      const voucher = `RPS-${String(d.activeSession).slice(0, 4)}-${String(d.voucherSeq++).padStart(4, '0')}`;
      const paymentId = uid('pay');
      const date = new Date().toISOString().slice(0, 10);
      const cls = d.classes.find((c) => c.id === st.classId);

      d.payments.push({
        id: paymentId,
        session: d.activeSession,
        month,
        studentId: st.id,
        amount,
        method: payMethod,
        date,
        voucher,
        note: payNote.trim() || `Fee (${month})`,
      });

      d.transactions.push({
        id: uid('tx'),
        paymentId,
        session: d.activeSession,
        type: 'IN',
        category: 'Fee Income',
        party: `${st.name} (${cls?.name || ''} #${st.rollNo})`,
        amount,
        method: payMethod,
        date,
        voucher,
      });
      return d;
    }, 'Monthly Fee Synced');

    setPayAmount('');
    goBack();
  };

  const saveTransaction = () => {
    const amount = cleanNum(txAmount);
    if (!txParty.trim() || amount <= 0) return;
    const category = txCategory.trim() || (txType === 'IN' ? 'Misc. Income' : 'Expense');

    if (!editingTxId && txType === 'IN' && /fee/i.test(category)) {
      Alert.alert('Auto-Sync Rule', 'Use Collect Fee for student fee income to avoid double-counting.');
      return;
    }

    commitDb((d) => {
      if (editingTxId) {
        d.transactions = d.transactions.map((t) => {
          if (t.id !== editingTxId) return t;
          if (t.paymentId) {
            d.payments = d.payments.map((p) => (p.id === t.paymentId ? { ...p, amount, method: txMethod } : p));
          }
          return { ...t, type: txType, category, party: txParty.trim(), amount, method: txMethod };
        });
      } else {
        d.transactions.push({
          id: uid('tx'),
          paymentId: null,
          session: d.activeSession,
          type: txType,
          category,
          party: txParty.trim(),
          amount,
          method: txMethod,
          date: new Date().toISOString().slice(0, 10),
          voucher: `RPS-${String(d.activeSession).slice(0, 4)}-${String(d.voucherSeq++).padStart(4, '0')}`,
        });
      }
      return d;
    }, editingTxId ? 'Transaction Updated' : 'Transaction Saved');

    setEditingTxId(null);
    setTxCategory('');
    setTxParty('');
    setTxAmount('');
  };

  const deleteTransaction = (id) => {
    askConfirm('Delete this transaction?', () => {
      commitDb((d) => {
        const tx = d.transactions.find((t) => t.id === id);
        if (tx?.paymentId) d.payments = d.payments.filter((p) => p.id !== tx.paymentId);
        d.transactions = d.transactions.filter((t) => t.id !== id);
        return d;
      }, 'Transaction Deleted');
    });
  };

  const printFeeCard = async (student) => {
    if (!student) return;
    const cls = db.classes.find((c) => c.id === student.classId);
    const gross = getStudentMonthlyGross(student);
    const disc = cleanNum(student.discount);
    const net = getStudentMonthlyNet(student);
    const paid = getStudentMonthPaid(student.id, activeMonth);
    const due = Math.max(0, net - paid);
    const status = due === 0 ? 'PAID' : paid > 0 ? 'PARTIAL' : 'DUE';
    const latestReceipt =
      db.payments
        .filter((p) => p.studentId === student.id && p.session === db.activeSession && p.month === activeMonth)
        .slice(-1)[0]?.voucher || 'PENDING';

    const html = `
      <html>
      <body style="font-family:Arial,sans-serif;padding:22px;color:#1B365D;">
        <div style="border:2px solid #0A4DA2;border-radius:14px;padding:18px;">
          <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #D4AF37;padding-bottom:10px;">
            <div>
              <h1 style="margin:0;font-size:24px;color:#C8102E;text-shadow:0 1px 0 #FFD700;">Rizwan Public School</h1>
              <div style="font-size:12px;font-weight:700;">Official Monthly Fee Card • Session ${db.activeSession} • Month ${activeMonth}</div>
            </div>
            <div style="text-align:right;font-size:12px;">
              <div><b>Voucher:</b> ${latestReceipt}</div>
              <div><b>Status:</b> <span style="padding:2px 8px;border:1px solid #0A4DA2;border-radius:6px;">${status}</span></div>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:14px 0;font-size:13px;background:#F8FBFF;padding:10px;border-radius:8px;">
            <div><b>Student:</b> ${student.name}</div>
            <div><b>Roll / GR No.:</b> ${student.rollNo}</div>
            <div><b>Father Name:</b> ${student.father || '-'}</div>
            <div><b>Class:</b> ${cls ? `${cls.name} (${cls.section})` : '-'}</div>
          </div>

          <table border="1" cellpadding="8" cellspacing="0" width="100%" style="border-collapse:collapse;font-size:13px;">
            <tr style="background:#EFF6FF;">
              <th>Monthly Fee</th><th>Discount</th><th>Net Payable</th><th>Paid (${activeMonth})</th><th>Balance Due</th>
            </tr>
            <tr>
              <td>${fmtRs(gross)}</td>
              <td>${fmtRs(disc)}</td>
              <td><b>${fmtRs(net)}</b></td>
              <td style="color:#1B7A3E;"><b>${fmtRs(paid)}</b></td>
              <td style="color:#9E1B32;"><b>${fmtRs(due)}</b></td>
            </tr>
          </table>

          <div style="display:flex;justify-content:space-between;margin-top:34px;font-size:12px;">
            <div>Prepared By: ______________________</div>
            <div>Principal / Stamp: ______________________</div>
          </div>
        </div>
      </body>
      </html>
    `;
    if (Print?.printAsync) {
      await Print.printAsync({ html });
    } else {
      await Share.share({
        message: `Rizwan Public School (${activeMonth}) Fee Card - ${student.name} (#${student.rollNo}): Net ${fmtRs(net)}, Paid ${fmtRs(paid)}, Due ${fmtRs(due)} [${status}]`,
      });
    }
  };

  if (!hydrated) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={[styles.card, { marginTop: 40, alignItems: 'center' }]}>
          <Text style={styles.subtitle}>Loading Offline Database...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const cardStudent = sessionStudents.find((s) => s.id === selectedCardStudentId) || sessionStudents[0];
  const cardGross = cardStudent ? getStudentMonthlyGross(cardStudent) : 0;
  const cardDisc = cardStudent ? cleanNum(cardStudent.discount) : 0;
  const cardNet = cardStudent ? getStudentMonthlyNet(cardStudent) : 0;
  const cardPaid = cardStudent ? getStudentMonthPaid(cardStudent.id, activeMonth) : 0;
  const cardDue = Math.max(0, cardNet - cardPaid);
  const cardStatus = cardDue === 0 ? 'PAID' : cardPaid > 0 ? 'PARTIAL' : 'DUE';

  const renderSubBar = (title) => (
    <View style={styles.sectionBar}>
      <View style={styles.rowGap}>
        <TouchableOpacity style={styles.smallBtn} onPress={goBack}>
          <Text style={styles.smallBtnText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.sectionBarText}>{title}</Text>
      </View>
      <TouchableOpacity style={styles.smallBtn} onPress={goHome}>
        <Text style={styles.smallBtnText}>Home</Text>
      </TouchableOpacity>
    </View>
  );

  const filteredTx = db.transactions
    .filter((t) => t.session === db.activeSession)
    .filter((t) => (txFilter === 'ALL' ? true : t.type === txFilter))
    .filter((t) => (!txSearch.trim() ? true : `${t.party} ${t.category} ${t.voucher}`.toLowerCase().includes(txSearch.toLowerCase())))
    .slice()
    .reverse();

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={[styles.card, styles.headerCard]}>
          <TouchableOpacity style={styles.logoCircle} onPress={pickLogo}>
            {db.logoUri ? <Image source={{ uri: db.logoUri }} style={styles.logoImg} /> : <Text style={{ fontWeight: '900', color: '#0A4DA2' }}>RPS</Text>}
          </TouchableOpacity>
          <Text style={styles.logoHint}>Tap to upload logo (Offline)</Text>
          <Text style={styles.title3d}>Rizwan Public School</Text>
          <Text style={styles.subtitle}>Fee Management System</Text>
          <Text style={styles.saveStatus}>{saveStatus}</Text>
        </View>

        {currentScreen === 'dashboard' && (
          <>
            <View style={styles.card}>
              <View style={styles.grid3}>
                <TouchableOpacity style={styles.navBtn} onPress={() => navigate('dashboard')}><Text style={styles.navBtnText}>Dashboard</Text></TouchableOpacity>
                <TouchableOpacity style={styles.navBtn} onPress={() => navigate('students')}><Text style={styles.navBtnText}>Students</Text></TouchableOpacity>
                <TouchableOpacity style={styles.navBtn} onPress={() => navigate('classes')}><Text style={styles.navBtnText}>Classes</Text></TouchableOpacity>
              </View>
              <View style={[styles.grid2, { marginTop: 8 }]}>
                <TouchableOpacity style={styles.navBtn} onPress={() => navigate('feecards')}><Text style={styles.navBtnText}>Fee Cards</Text></TouchableOpacity>
                <TouchableOpacity style={[styles.navBtn, styles.financeBtn]} onPress={() => navigate('finance')}><Text style={styles.navBtnText}>Finance</Text></TouchableOpacity>
              </View>
            </View>

            <View style={styles.card}>
              <View style={styles.sectionBar}>
                <Text style={styles.sectionBarText}>Finance ({activeMonth})</Text>
                <View style={styles.rowGap}>
                  {db.sessions.map((s) => (
                    <TouchableOpacity
                      key={s}
                      style={[styles.chip, db.activeSession === s && styles.chipActive]}
                      onPress={() => commitDb((d) => ({ ...d, activeSession: s }), 'Session Updated')}
                    >
                      <Text style={[styles.chipText, db.activeSession === s && styles.chipTextActive]}>{s}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={[styles.rowGap, { marginTop: 8 }]}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#1B365D' }}>Billing Month:</Text>
                <TextInput
                  style={[styles.input, { marginBottom: 0, paddingVertical: 6 }]}
                  value={activeMonth}
                  onChangeText={(m) => {
                    setPayMonth(m);
                    commitDb((d) => ({ ...d, activeMonth: m }), 'Month Updated');
                  }}
                  placeholder="YYYY-MM"
                />
              </View>

              <View style={[styles.grid2, { marginTop: 10 }]}>
                <View style={[styles.kpi, { backgroundColor: '#E7EFFA' }]}>
                  <Text style={styles.kpiLabel}>Total Students</Text>
                  <Text style={[styles.kpiVal, { color: '#1E4E8C' }]}>{metrics.totalStudents}</Text>
                </View>
                <View style={[styles.kpi, { backgroundColor: '#ECE6FA' }]}>
                  <Text style={styles.kpiLabel}>Monthly Fee</Text>
                  <Text style={[styles.kpiVal, { color: '#4C2A85' }]}>{fmtRs(metrics.totalFee)}</Text>
                </View>
                <View style={[styles.kpi, { backgroundColor: '#E4F5E6' }]}>
                  <Text style={styles.kpiLabel}>Collected ({activeMonth})</Text>
                  <Text style={[styles.kpiVal, { color: '#1B7A3E' }]}>{fmtRs(metrics.totalCollected)} ({metrics.pct}%)</Text>
                </View>
                <View style={[styles.kpi, { backgroundColor: '#FCE8EC' }]}>
                  <Text style={styles.kpiLabel}>Due ({activeMonth})</Text>
                  <Text style={[styles.kpiVal, { color: '#9E1B32' }]}>{fmtRs(metrics.totalOutstanding)}</Text>
                </View>
              </View>

              <View style={styles.progressBox}>
                <View style={styles.progressRow}>
                  <Text style={styles.progressLabel}>Fee Collection Progress</Text>
                  <Text style={styles.progressLabel}>{metrics.pct}%</Text>
                </View>
                <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${metrics.pct}%` }]} /></View>
              </View>

              <View style={styles.cashRow}>
                <Text style={[styles.cashPill, { color: '#1B7A3E' }]}>In: {fmtRs(metrics.moneyIn)}</Text>
                <Text style={[styles.cashPill, { color: '#9E1B32' }]}>Out: {fmtRs(metrics.moneyOut)}</Text>
                <Text style={[styles.cashPill, { color: '#0A4DA2' }]}>Net: {fmtRs(metrics.netCash)}</Text>
              </View>

              <View style={[styles.grid4, { marginTop: 10 }]}>
                <TouchableOpacity style={styles.quickTile} onPress={() => navigate('collect')}><Text style={styles.quickText}>Collect Fee</Text></TouchableOpacity>
                <TouchableOpacity style={styles.quickTile} onPress={() => navigate('reports')}><Text style={styles.quickText}>Fee Report</Text></TouchableOpacity>
                <TouchableOpacity style={styles.quickTile} onPress={() => navigate('defaulters')}><Text style={styles.quickText}>Defaulters</Text></TouchableOpacity>
                <TouchableOpacity style={styles.quickTile} onPress={() => navigate('transactions')}><Text style={styles.quickText}>Transactions</Text></TouchableOpacity>
              </View>
            </View>
          </>
        )}

        {currentScreen === 'finance' && (
          <View style={styles.card}>
            {renderSubBar('Finance')}
            <View style={[styles.grid2, { marginTop: 10 }]}>
              {[
                { screen: 'reports', bg: '#E7EFFA', title: 'Finance Dashboard', sub: 'Overview & Summary' },
                { screen: 'collect', bg: '#E4F5E6', title: 'Collect Fee', sub: 'Receive Monthly Fee' },
                { screen: 'feecards', bg: '#ECE6FA', title: 'Fee Cards', sub: 'Modern Printable Card' },
                { screen: 'reports', bg: '#FDF1E2', title: 'Fee Report', sub: 'Monthly Dues Report' },
                { screen: 'defaulters', bg: '#FCE8EC', title: 'Defaulters', sub: 'Unpaid This Month' },
                { screen: 'transactions', bg: '#E8F1FC', title: 'Transactions', sub: 'From / To Ledger' },
                { screen: 'classes', bg: '#E3F4EE', title: 'Fee Structure', sub: 'Monthly Class Fees' },
                { screen: 'settings', bg: '#EFE8FC', title: 'Finance Settings', sub: 'Sessions & Backup' },
              ].map((t, idx) => (
                <TouchableOpacity key={`${t.title}_${idx}`} style={[styles.pastelTile, { backgroundColor: t.bg }]} onPress={() => navigate(t.screen)}>
                  <Text style={styles.pastelTitle}>{t.title}</Text>
                  <Text style={styles.pastelSub}>{t.sub}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {currentScreen === 'classes' && (
          <View style={styles.card}>
            {renderSubBar('Classes & Monthly Fee')}
            <TextInput style={styles.input} placeholder="Class Name (e.g. Class 2)" value={clsName} onChangeText={setClsName} />
            <View style={styles.grid2}>
              <TextInput style={styles.input} placeholder="Section" value={clsSection} onChangeText={setClsSection} />
              <TextInput style={styles.input} placeholder="Monthly Fee (Rs.)" keyboardType="numeric" value={clsFee} onChangeText={setClsFee} />
            </View>
            <TouchableOpacity style={styles.primaryAction} onPress={saveClass}>
              <Text style={styles.actionText}>{editingClassId ? 'Update Class' : '+ Save Class'}</Text>
            </TouchableOpacity>
            {db.classes.map((c) => (
              <View key={c.id} style={styles.itemCard}>
                <Text style={styles.itemTitle}>{c.name} ({c.section})</Text>
                <Text style={styles.itemSub}>Monthly Fee: {fmtRs(c.monthlyFee)}</Text>
                <View style={styles.rowGap}>
                  <TouchableOpacity style={styles.softBtn} onPress={() => { setEditingClassId(c.id); setClsName(c.name); setClsSection(c.section); setClsFee(String(c.monthlyFee)); }}>
                    <Text>Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.dangerBtn} onPress={() => deleteClass(c.id)}>
                    <Text style={{ color: '#fff' }}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}

        {currentScreen === 'students' && (
          <View style={styles.card}>
            {renderSubBar(`Students (${activeMonth})`)}
            <TextInput style={styles.input} placeholder="Student Name" value={stName} onChangeText={setStName} />
            <TextInput style={styles.input} placeholder="Father Name" value={stFather} onChangeText={setStFather} />
            <View style={styles.grid2}>
              <TextInput style={styles.input} placeholder="Roll / GR No." value={stRoll} onChangeText={setStRoll} />
              <TextInput style={styles.input} placeholder="Discount (Rs.)" keyboardType="numeric" value={stDiscount} onChangeText={setStDiscount} />
            </View>
            <TextInput style={styles.input} placeholder="Phone / WhatsApp" value={stPhone} onChangeText={setStPhone} />
            <View style={[styles.rowGap, { marginBottom: 8, flexWrap: 'wrap' }]}>
              {db.classes.map((c) => (
                <TouchableOpacity key={c.id} style={[styles.chip, stClassId === c.id && styles.chipActive]} onPress={() => setStClassId(c.id)}>
                  <Text style={[styles.chipText, stClassId === c.id && styles.chipTextActive]}>{c.name} ({fmtRs(c.monthlyFee)})</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity style={styles.primaryAction} onPress={saveStudent}>
              <Text style={styles.actionText}>{editingStudentId ? 'Update Student' : '+ Add Student'}</Text>
            </TouchableOpacity>
            {sessionStudents.map((s) => {
              const net = getStudentMonthlyNet(s);
              const paid = getStudentMonthPaid(s.id, activeMonth);
              const due = Math.max(0, net - paid);
              return (
                <View key={s.id} style={styles.itemCard}>
                  <Text style={styles.itemTitle}>{s.name} (#{s.rollNo})</Text>
                  <Text style={styles.itemSub}>Monthly Net: {fmtRs(net)} • Paid: {fmtRs(paid)} • Due: {fmtRs(due)}</Text>
                  <View style={styles.rowGap}>
                    <TouchableOpacity style={styles.softBtn} onPress={() => { setEditingStudentId(s.id); setStName(s.name); setStFather(s.father || ''); setStRoll(s.rollNo || ''); setStClassId(s.classId); setStPhone(s.phone || ''); setStDiscount(String(s.discount || 0)); }}>
                      <Text>Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.dangerBtn} onPress={() => deleteStudent(s.id)}>
                      <Text style={{ color: '#fff' }}>Delete</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {currentScreen === 'collect' && (
          <View style={styles.card}>
            {renderSubBar('Collect Monthly Fee')}
            <ScrollView horizontal style={{ marginBottom: 8 }}>
              {sessionStudents.map((s) => (
                <TouchableOpacity key={s.id} style={[styles.chip, (payStudentId || sessionStudents[0]?.id) === s.id && styles.chipActive]} onPress={() => setPayStudentId(s.id)}>
                  <Text style={[styles.chipText, (payStudentId || sessionStudents[0]?.id) === s.id && styles.chipTextActive]}>{s.name} (#{s.rollNo})</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <View style={styles.grid2}>
              <TextInput style={styles.input} placeholder="Month (YYYY-MM)" value={payMonth} onChangeText={setPayMonth} />
              <TextInput style={styles.input} placeholder="Amount (Rs.)" keyboardType="numeric" value={payAmount} onChangeText={setPayAmount} />
            </View>
            <TextInput style={styles.input} placeholder="Method (Cash / Bank / EasyPaisa / JazzCash)" value={payMethod} onChangeText={setPayMethod} />
            <TextInput style={styles.input} placeholder="Remarks" value={payNote} onChangeText={setPayNote} />
            <TouchableOpacity style={[styles.primaryAction, { backgroundColor: '#1B7A3E' }]} onPress={collectFee}>
              <Text style={styles.actionText}>Confirm & Sync Income</Text>
            </TouchableOpacity>
          </View>
        )}

        {currentScreen === 'transactions' && (
          <View style={styles.card}>
            {renderSubBar('Transactions (From / To)')}
            <View style={styles.cashRow}>
              <Text style={[styles.cashPill, { color: '#1B7A3E' }]}>In: {fmtRs(metrics.moneyIn)}</Text>
              <Text style={[styles.cashPill, { color: '#9E1B32' }]}>Out: {fmtRs(metrics.moneyOut)}</Text>
              <Text style={[styles.cashPill, { color: '#0A4DA2' }]}>Net: {fmtRs(metrics.netCash)}</Text>
            </View>
            <View style={[styles.rowGap, { marginVertical: 8 }]}>
              <TouchableOpacity style={[styles.chip, txType === 'OUT' && styles.chipActive]} onPress={() => setTxType('OUT')}><Text style={[styles.chipText, txType === 'OUT' && styles.chipTextActive]}>Paid To (Out)</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.chip, txType === 'IN' && styles.chipActive]} onPress={() => setTxType('IN')}><Text style={[styles.chipText, txType === 'IN' && styles.chipTextActive]}>Received From (In)</Text></TouchableOpacity>
            </View>
            <TextInput style={styles.input} placeholder={txType === 'IN' ? 'Received From (Payer)' : 'Paid To (Staff / Vendor)'} value={txParty} onChangeText={setTxParty} />
            <View style={styles.grid2}>
              <TextInput style={styles.input} placeholder="Category" value={txCategory} onChangeText={setTxCategory} />
              <TextInput style={styles.input} placeholder="Amount" keyboardType="numeric" value={txAmount} onChangeText={setTxAmount} />
            </View>
            <TouchableOpacity style={styles.primaryAction} onPress={saveTransaction}>
              <Text style={styles.actionText}>{editingTxId ? 'Update Transaction' : '+ Save Transaction'}</Text>
            </TouchableOpacity>
            <View style={[styles.rowGap, { marginTop: 10 }]}>
              {['ALL', 'IN', 'OUT'].map((f) => (
                <TouchableOpacity key={f} style={[styles.chip, txFilter === f && styles.chipActive]} onPress={() => setTxFilter(f)}>
                  <Text style={[styles.chipText, txFilter === f && styles.chipTextActive]}>{f}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput style={[styles.input, { marginTop: 6 }]} placeholder="Search party / voucher..." value={txSearch} onChangeText={setTxSearch} />
            {filteredTx.map((t) => (
              <View key={t.id} style={styles.itemCard}>
                <Text style={[styles.itemTitle, { color: t.type === 'IN' ? '#1B7A3E' : '#9E1B32' }]}>{t.type === 'IN' ? 'From' : 'To'}: {t.party} — {fmtRs(t.amount)}</Text>
                <Text style={styles.itemSub}>{t.category} • {t.method} • {t.voucher} • {t.date}</Text>
                <View style={styles.rowGap}>
                  <TouchableOpacity style={styles.softBtn} onPress={() => { setEditingTxId(t.id); setTxType(t.type); setTxParty(t.party); setTxCategory(t.category); setTxAmount(String(t.amount)); setTxMethod(t.method || 'Cash'); }}>
                    <Text>Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.dangerBtn} onPress={() => deleteTransaction(t.id)}><Text style={{ color: '#fff' }}>Delete</Text></TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}

        {currentScreen === 'defaulters' && (
          <View style={styles.card}>
            {renderSubBar(`Defaulters (${activeMonth})`)}
            {sessionStudents
              .map((s) => ({ s, due: Math.max(0, getStudentMonthlyNet(s) - getStudentMonthPaid(s.id, activeMonth)) }))
              .filter((x) => x.due > 0)
              .map(({ s, due }) => (
                <View key={s.id} style={styles.itemCard}>
                  <Text style={styles.itemTitle}>{s.name} (#{s.rollNo})</Text>
                  <Text style={[styles.itemSub, { color: '#9E1B32', fontWeight: '700' }]}>Due ({activeMonth}): {fmtRs(due)}</Text>
                  <TouchableOpacity style={styles.softBtn} onPress={() => Share.share({ message: `Rizwan Public School (${activeMonth}): Fee reminder for ${s.name} (#${s.rollNo}). Due: ${fmtRs(due)}.` })}>
                    <Text>Share Reminder</Text>
                  </TouchableOpacity>
                </View>
              ))}
          </View>
        )}

        {currentScreen === 'feecards' && (
          <View style={styles.card}>
            {renderSubBar('Official Fee Card')}
            <ScrollView horizontal style={{ marginBottom: 8 }}>
              {sessionStudents.map((s) => (
                <TouchableOpacity key={s.id} style={[styles.chip, cardStudent?.id === s.id && styles.chipActive]} onPress={() => setSelectedCardStudentId(s.id)}>
                  <Text style={[styles.chipText, cardStudent?.id === s.id && styles.chipTextActive]}>{s.name} (#{s.rollNo})</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            {cardStudent ? (
              <View style={styles.feeCardPro}>
                <View style={styles.feeCardTop}>
                  <View style={styles.rowGap}>
                    {db.logoUri ? <Image source={{ uri: db.logoUri }} style={styles.cardLogo} /> : null}
                    <View>
                      <Text style={styles.cardTitle3d}>Rizwan Public School</Text>
                      <Text style={styles.itemSub}>Session {db.activeSession} • Month {activeMonth}</Text>
                    </View>
                  </View>
                  <View style={[styles.statusStamp, cardStatus === 'PAID' ? styles.stampPaid : styles.stampDue]}>
                    <Text style={styles.statusText}>{cardStatus}</Text>
                  </View>
                </View>

                <View style={styles.cardMetaBox}>
                  <Text style={styles.itemSub}><Text style={{ fontWeight: '800' }}>Student:</Text> {cardStudent.name} (#{cardStudent.rollNo})</Text>
                  <Text style={styles.itemSub}><Text style={{ fontWeight: '800' }}>Father:</Text> {cardStudent.father || '-'}</Text>
                </View>

                <View style={styles.cardTable}>
                  <View style={styles.tableRow}><Text style={styles.cell}>Monthly</Text><Text style={styles.cell}>Disc.</Text><Text style={styles.cell}>Net</Text><Text style={styles.cell}>Paid</Text><Text style={styles.cell}>Due</Text></View>
                  <View style={[styles.tableRow, { backgroundColor: '#fff' }]}>
                    <Text style={styles.cellVal}>{fmtRs(cardGross)}</Text>
                    <Text style={styles.cellVal}>{fmtRs(cardDisc)}</Text>
                    <Text style={styles.cellVal}>{fmtRs(cardNet)}</Text>
                    <Text style={[styles.cellVal, { color: '#1B7A3E' }]}>{fmtRs(cardPaid)}</Text>
                    <Text style={[styles.cellVal, { color: '#9E1B32' }]}>{fmtRs(cardDue)}</Text>
                  </View>
                </View>

                <View style={styles.signRow}>
                  <Text style={styles.signText}>Prepared By: ________</Text>
                  <Text style={styles.signText}>Principal / Stamp: ________</Text>
                </View>

                <TouchableOpacity style={[styles.primaryAction, { marginTop: 10 }]} onPress={() => printFeeCard(cardStudent)}>
                  <Text style={styles.actionText}>Print / Share Official Fee Card</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <Text style={styles.itemSub}>Add a student first.</Text>
            )}
          </View>
        )}

        {currentScreen === 'reports' && (
          <View style={styles.card}>
            {renderSubBar(`Finance Report (${activeMonth})`)}
            <View style={styles.grid2}>
              <View style={[styles.kpi, { backgroundColor: '#E4F5E6' }]}><Text style={styles.kpiLabel}>Total Income</Text><Text style={[styles.kpiVal, { color: '#1B7A3E' }]}>{fmtRs(metrics.moneyIn)}</Text></View>
              <View style={[styles.kpi, { backgroundColor: '#FCE8EC' }]}><Text style={styles.kpiLabel}>Total Expenses</Text><Text style={[styles.kpiVal, { color: '#9E1B32' }]}>{fmtRs(metrics.moneyOut)}</Text></View>
            </View>
          </View>
        )}

        {currentScreen === 'settings' && (
          <View style={styles.card}>
            {renderSubBar('Settings & Offline Backup')}
            <View style={styles.grid2}>
              <TextInput style={styles.input} placeholder="New Session" value={newSession} onChangeText={setNewSession} />
              <TouchableOpacity style={styles.primaryAction} onPress={() => { if (!newSession.trim()) return; commitDb((d) => { if (!d.sessions.includes(newSession.trim())) d.sessions.unshift(newSession.trim()); d.activeSession = newSession.trim(); return d; }, 'Session Added'); setNewSession(''); }}>
                <Text style={styles.actionText}>+ Session</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.grid2}>
              <TextInput style={styles.input} placeholder="Add Payee" value={newStaff} onChangeText={setNewStaff} />
              <TouchableOpacity style={styles.softBtn} onPress={() => { if (!newStaff.trim()) return; commitDb((d) => { if (!d.staff.includes(newStaff.trim())) d.staff.push(newStaff.trim()); return d; }, 'Payee Added'); setNewStaff(''); }}>
                <Text>+ Payee</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.softBtn} onPress={() => setBackupJson(JSON.stringify(db))}><Text>Generate JSON Backup</Text></TouchableOpacity>
            <TextInput style={[styles.input, { marginTop: 8, minHeight: 70 }]} multiline placeholder="Paste JSON here to restore..." value={backupJson} onChangeText={setBackupJson} />
            <TouchableOpacity style={styles.primaryAction} onPress={() => { try { commitDb({ ...clone(DEFAULT_DB), ...JSON.parse(backupJson) }, 'Backup Restored'); } catch { Alert.alert('Invalid JSON', 'Paste valid backup JSON.'); } }}>
              <Text style={styles.actionText}>Restore Backup</Text>
            </TouchableOpacity>
          </View>
        )}

        <Modal visible={confirmState.visible} transparent animationType="fade">
          <View style={styles.modalBg}>
            <View style={styles.modalCard}>
              <Text style={styles.itemTitle}>Confirm Action</Text>
              <Text style={[styles.itemSub, { marginVertical: 10 }]}>{confirmState.message}</Text>
              <View style={[styles.rowGap, { justifyContent: 'flex-end' }]}>
                <TouchableOpacity style={styles.softBtn} onPress={() => setConfirmState({ visible: false, message: '', onConfirm: null })}><Text>Cancel</Text></TouchableOpacity>
                <TouchableOpacity style={styles.dangerBtn} onPress={() => { const cb = confirmState.onConfirm; setConfirmState({ visible: false, message: '', onConfirm: null }); if (cb) cb(); }}>
                  <Text style={{ color: '#fff', fontWeight: '700' }}>Confirm</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#DCEBFA' },
  container: { padding: 12, gap: 12 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 14, elevation: 3, shadowColor: '#0A4DA2', shadowOpacity: 0.08, shadowRadius: 10 },
  headerCard: { alignItems: 'center' },
  logoCircle: { width: 78, height: 78, borderRadius: 39, borderWidth: 3, borderColor: '#D4AF37', backgroundColor: '#F8FAFC', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  logoImg: { width: '100%', height: '100%' },
  logoHint: { fontSize: 10.5, color: '#64748B', marginTop: 4, fontWeight: '700' },
  title3d: { fontSize: 23, fontWeight: '900', color: '#C8102E', marginTop: 4, textShadowColor: '#FFD700', textShadowOffset: { width: 0, height: 1.5 }, textShadowRadius: 2 },
  subtitle: { fontSize: 13, fontWeight: '700', color: '#1B365D', marginTop: 2 },
  saveStatus: { fontSize: 11, color: '#1B7A3E', fontWeight: '700', marginTop: 4 },
  grid3: { flexDirection: 'row', gap: 8 },
  grid2: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  grid4: { flexDirection: 'row', gap: 6 },
  navBtn: { flex: 1, minWidth: '30%', backgroundColor: '#0A4DA2', borderRadius: 14, paddingVertical: 12, alignItems: 'center' },
  financeBtn: { backgroundColor: '#4C2A85' },
  navBtnText: { color: '#fff', fontWeight: '800', fontSize: 12.5 },
  sectionBar: { backgroundColor: '#0A4DA2', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionBarText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  smallBtn: { backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8 },
  smallBtnText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  chip: { backgroundColor: '#E2E8F0', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 10, marginRight: 6 },
  chipActive: { backgroundColor: '#FFFFFF' },
  chipText: { fontSize: 11.5, fontWeight: '700', color: '#1B365D' },
  chipTextActive: { color: '#0A4DA2' },
  kpi: { width: '48.5%', borderRadius: 14, padding: 11 },
  kpiLabel: { fontSize: 11.5, color: '#475569', fontWeight: '700' },
  kpiVal: { fontSize: 15, fontWeight: '900', marginTop: 3 },
  progressBox: { marginTop: 10 },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  progressLabel: { fontSize: 12, fontWeight: '700', color: '#1B365D' },
  progressTrack: { height: 10, backgroundColor: '#E2E8F0', borderRadius: 999, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#1B7A3E' },
  cashRow: { flexDirection: 'row', gap: 6, marginTop: 8 },
  cashPill: { flex: 1, backgroundColor: '#F1F5F9', padding: 7, borderRadius: 10, textAlign: 'center', fontSize: 11, fontWeight: '800' },
  quickTile: { flex: 1, backgroundColor: '#F8FBFF', borderWidth: 1, borderColor: '#DCE6F2', borderRadius: 11, paddingVertical: 9, alignItems: 'center' },
  quickText: { fontSize: 10.5, fontWeight: '800', color: '#1B365D' },
  pastelTile: { width: '48.5%', borderRadius: 15, padding: 14, alignItems: 'center' },
  pastelTitle: { fontSize: 13, fontWeight: '800', color: '#1B365D' },
  pastelSub: { fontSize: 10.5, color: '#475569', marginTop: 2, textAlign: 'center' },
  input: { flex: 1, minWidth: '47%', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, marginBottom: 8, backgroundColor: '#fff' },
  primaryAction: { backgroundColor: '#0A4DA2', borderRadius: 11, padding: 10, alignItems: 'center', marginBottom: 8 },
  actionText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  softBtn: { backgroundColor: '#E2E8F0', borderRadius: 9, paddingHorizontal: 10, paddingVertical: 7, alignItems: 'center' },
  dangerBtn: { backgroundColor: '#9E1B32', borderRadius: 9, paddingHorizontal: 10, paddingVertical: 7, alignItems: 'center' },
  itemCard: { borderWidth: 1, borderColor: '#DCE6F2', borderRadius: 13, padding: 10, marginTop: 8, backgroundColor: '#FAFBFD', gap: 4 },
  itemTitle: { fontSize: 13, fontWeight: '800', color: '#1B365D' },
  itemSub: { fontSize: 11.5, color: '#475569' },
  feeCardPro: { borderWidth: 2, borderColor: '#0A4DA2', borderRadius: 16, padding: 12, backgroundColor: '#FFFFFF' },
  feeCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 2, borderBottomColor: '#D4AF37', paddingBottom: 8 },
  cardLogo: { width: 42, height: 42, borderRadius: 21, borderWidth: 1.5, borderColor: '#D4AF37' },
  cardTitle3d: { fontSize: 16, fontWeight: '900', color: '#C8102E', textShadowColor: '#FFD700', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 1.5 },
  statusStamp: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, borderWidth: 1.5 },
  stampPaid: { backgroundColor: '#E4F5E6', borderColor: '#1B7A3E' },
  stampDue: { backgroundColor: '#FCE8EC', borderColor: '#9E1B32' },
  statusText: { fontSize: 10.5, fontWeight: '900', color: '#1B365D' },
  cardMetaBox: { backgroundColor: '#F8FBFF', borderRadius: 10, padding: 8, marginTop: 8, gap: 2 },
  cardTable: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 10, overflow: 'hidden', marginTop: 8 },
  tableRow: { flexDirection: 'row', backgroundColor: '#EFF6FF' },
  cell: { flex: 1, fontSize: 10, fontWeight: '800', padding: 6, textAlign: 'center', color: '#1B365D' },
  cellVal: { flex: 1, fontSize: 10, fontWeight: '700', padding: 6, textAlign: 'center', color: '#1B365D' },
  signRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 18 },
  signText: { fontSize: 10.5, color: '#475569', fontWeight: '700' },
  modalBg: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'center', padding: 18 },
  modalCard: { backgroundColor: '#fff', borderRadius: 16, padding: 16 },
});
