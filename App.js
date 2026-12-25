import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
const rs = n => 'Rs. ' + Number(n || 0).toLocaleString('en-PK');
export default function App() {
  const [screen, setScreen] = useState('dashboard');
  const [session, setSession] = useState('2026-27');
  const [classes, setClasses] = useState([{id:'1',name:'Class 1',fee:2000},{id:'2',name:'Class 2',fee:2200},{id:'3',name:'Class 3',fee:2500}]);
  const [students, setStudents] = useState([]);
  const [payments, setPayments] = useState([]);
  const [form, setForm] = useState({name:'',father:'',className:'Class 1',phone:''});
  const [classForm, setClassForm] = useState({name:'',fee:''});
  const [selected, setSelected] = useState(null);
  const [amount, setAmount] = useState('');
  const [search, setSearch] = useState('');
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { AsyncStorage.getItem('rps-data').then(v => { if (v) { const d = JSON.parse(v); setSession(d.session||session); setClasses(d.classes||classes); setStudents(d.students||[]); setPayments(d.payments||[]); } setLoaded(true); }); }, []);
  useEffect(() => { if (loaded) AsyncStorage.setItem('rps-data', JSON.stringify({session,classes,students,payments})); }, [session,classes,students,payments,loaded]);
  const feeOf = s => Number((classes.find(c=>c.name===s.className)||{}).fee||0);
  const paidOf = id => payments.filter(p=>p.studentId===id).reduce((a,p)=>a+Number(p.amount),0);
  const totalFee = students.reduce((a,s)=>a+feeOf(s),0);
  const collected = payments.reduce((a,p)=>a+Number(p.amount),0);
  const outstanding = Math.max(totalFee-collected,0);
  const percent = totalFee ? Math.min(Math.round(collected*100/totalFee),100) : 0;
  const defaulters = students.filter(s=>paidOf(s.id)<feeOf(s));
  const shown = students.filter(s=>(s.name+s.className).toLowerCase().includes(search.toLowerCase()));
  const addStudent = () => { if(!form.name.trim()) return Alert.alert('نام لکھیں'); setStudents([...students,{id:Date.now()+'',...form}]); setForm({name:'',father:'',className:classes[0]?.name||'Class 1',phone:''}); Alert.alert('محفوظ ہو گیا'); };
  const collect = () => { if(!selected||!amount) return Alert.alert('بچہ اور رقم منتخب کریں'); setPayments([{id:Date.now()+'',studentId:selected.id,name:selected.name,amount:Number(amount),date:new Date().toLocaleDateString('en-GB')},...payments]); setAmount(''); setSelected(null); Alert.alert('فیس جمع ہو گئی'); };
  const Header = () => (<View style={styles.header}><View style={styles.logo}><Text style={styles.logoText}>RPS</Text></View><Text style={styles.title}>Rizwan Public School</Text><Text style={styles.subtitle}>Fee Management System</Text></View>);
  const Btn = ({label,icon,go,purple}) => (<TouchableOpacity onPress={()=>setScreen(go)} style={[styles.btn,purple&&styles.purple]}><Text style={styles.btnIcon}>{icon}</Text><Text style={styles.btnText}>{label}</Text></TouchableOpacity>);
  const Bar = ({label,icon}) => (<View style={styles.bar}><Text style={styles.barText}>{icon}  {label}</Text><TouchableOpacity onPress={()=>setScreen('dashboard')}><Text style={styles.barText}>⌂</Text></TouchableOpacity></View>);
  const Tile = ({label,sub,icon,go,color}) => (<TouchableOpacity onPress={()=>setScreen(go)} style={[styles.tile,{backgroundColor:color}]}><Text style={styles.tileIcon}>{icon}</Text><Text style={styles.tileTitle}>{label}</Text><Text style={styles.tileSub}>{sub}</Text></TouchableOpacity>);
  const Kpi = ({label,value,color}) => (<View style={[styles.kpi,{backgroundColor:color}]}><Text style={styles.kpiLabel}>{label}</Text><Text style={styles.kpiValue}>{value}</Text></View>);
  const StudentRow = ({s,onPress}) => (<TouchableOpacity onPress={onPress} style={styles.row}><View style={{flex:1}}><Text style={styles.rowTitle}>{s.name}</Text><Text style={styles.muted}>{s.className} • {s.father}</Text></View><Text style={styles.rowTitle}>{rs(Math.max(feeOf(s)-paidOf(s.id),0))} باقی</Text></TouchableOpacity>);
  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.wrap}>
      <Header />
      {screen==='dashboard' && <>
        <View style={styles.grid3}><Btn label="Dashboard" icon="◉" go="dashboard" /><Btn label="Students" icon="👥" go="students" /><Btn label="Classes" icon="🎓" go="classes" /></View>
        <View style={styles.grid2}><Btn label="Fee Cards" icon="🪪" go="cards" /><Btn label="Finance" icon="🪙" go="finance" purple /></View>
        <View style={styles.card}>
          <View style={styles.barIn}><Text style={styles.barText}>🪙  Finance</Text><Text style={styles.session}>{session}</Text></View>
          <View style={styles.grid2}>
