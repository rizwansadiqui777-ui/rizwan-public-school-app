import React, { useEffect, useState } from 'react';
import {Image, BackHandler, View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet, Alert } from 'react-native';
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
  useEffect(() => { const h = BackHandler.addEventListener('hardwareBackPress', () => { if (screen !== 'dashboard') { setScreen('dashboard'); return true; } return false; }); return () => h.remove(); }, [screen]);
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
  const Header = () => (<View style={styles.header}><View style={styles.logo}><Image source={require('./IMG-20261130-WA0153.jpg')} style={styles.logoImg} /><Text style={styles.logoText}>RPS</Text></View><Text style={styles.title}>Rizwan Public School</Text><Text style={styles.subtitle}>Fee Management System</Text></View>);
  const Btn = ({label,icon,go,purple}) => (<TouchableOpacity onPress={()=>setScreen(go)} style={[styles.btn,purple&&styles.purple]}><Text style={styles.btnIcon}>{icon}</Text><Text style={styles.btnText}>{label}</Text></TouchableOpacity>);
  const Bar = ({label,icon}) => (<View style={styles.bar}><Text style={styles.barText}>{icon}  {label}</Text><TouchableOpacity onPress={()=>setScreen('dashboard')}><Text style={styles.barText}>< Back</Text></TouchableOpacity></View>);
  const Tile = ({label,sub,icon,go,color}) => (<TouchableOpacity onPress={()=>setScreen(go)} style={[styles.tile,{backgroundColor:color}]}><Text style={styles.tileIcon}>{icon}</Text><Text style={styles.tileTitle}>{label}</Text><Text< Backstyle={styles.tileSub}>{sub}</Text></TouchableOpacity>);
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
            <Kpi label="Total Students" value={students.length} color="#E7EFFA" />
            <Kpi label="Total Fee" value={rs(totalFee)} color="#ECE6FA" />
            <Kpi label="Total Collected" value={rs(collected)+' ('+percent+'%)'} color="#E4F5E6" />
            <Kpi label="Total Outstanding" value={rs(outstanding)} color="#FCE8EC" />
          </View>
          <View style={styles.progressHead}><Text style={styles.rowTitle}>💰 Fee Collection Progress</Text><Text style={styles.rowTitle}>{percent}%</Text></View>
          <View style={styles.track}><View style={[styles.fill,{width:percent+'%'}]} /></View>
          <View style={styles.grid4}>{[['Collect Fee','collect'],['Fee Report','report'],['Defaulters','defaulters'],['Transactions','transactions']].map(x=>(<TouchableOpacity key={x[1]} onPress={()=>setScreen(x[1])} style={styles.quick}><Text style={styles.quickText}>{x[0]}</Text></TouchableOpacity>))}</View>
        </View>
      </>}
      {screen==='finance' && <View style={styles.card}><Bar label="Finance" icon="🪙" /><View style={styles.grid2}>
        <Tile label="Finance Dashboard" sub="Overview & Summary" icon="📊" go="dashboard" color="#E7EFFA" />
        <Tile label="Collect Fee" sub="Receive Student Fee" icon="💵" go="collect" color="#E4F5E6" />
        <Tile label="Fee Cards" sub="View / Print Fee Card" icon="🪪" go="cards" color="#ECE6FA" />
        <Tile label="Fee Report" sub="Collection & Dues Reports" icon="📄" go="report" color="#FDF1E2" />
        <Tile label="Defaulters" sub="Students with Due Fee" icon="⚠️" go="defaulters" color="#FCE8EC" />
        <Tile label="Transactions" sub="All Fee Transactions" icon="🧾" go="transactions" color="#E8F1FC" />
        <Tile label="Fee Structure" sub="Define Classes & Fees" icon="🏫" go="classes" color="#E3F4EE" />
        <Tile label="Finance Settings" sub="Session, Fee Heads & Options" icon="⚙️" go="settings" color="#EFE8FC" />
      </View></View>}
      {screen==='students' && <View style={styles.card}><Bar label="Students" icon="👥" />
        <TextInput style={styles.input} placeholder="Student Name" value={form.name} onChangeText={v=>setForm({...form,name:v})} />
        <TextInput style={styles.input} placeholder="Father Name" value={form.father} onChangeText={v=>setForm({...form,father:v})} />
        <TextInput style={styles.input} placeholder="Phone" keyboardType="phone-pad" value={form.phone} onChangeText={v=>setForm({...form,phone:v})} />
        <View style={styles.chips}>{classes.map(c=>(<TouchableOpacity key={c.id} onPress={()=>setForm({...form,className:c.name})} style={[styles.chip,form.className===c.name&&styles.chipOn]}><Text>{c.name}</Text></TouchableOpacity>))}</View>
        <TouchableOpacity style={styles.save} onPress={addStudent}><Text style={styles.saveText}>Add Student</Text></TouchableOpacity>
        <TextInput style={styles.input} placeholder="Search student" value={search} onChangeText={setSearch} />
        {shown.map(s=><StudentRow key={s.id} s={s} onPress={()=>{setSelected(s);setScreen('collect');}} />)}
      </View>}
      {screen==='classes' && <View style={styles.card}><Bar label="Fee Structure" icon="🏫" />
        {classes.map(c=>(<View key={c.id} style={styles.row}><Text style={[styles.rowTitle,{flex:1}]}>{c.name}</Text><TextInput style={styles.feeInput} keyboardType="numeric" value={String(c.fee)} onChangeText={v=>setClasses(classes.map(x=>x.id===c.id?{...x,fee:Number(v)||0}:x))} /></View>))}
        <TextInput style={styles.input} placeholder="New Class, e.g. Class 4" value={classForm.name} onChangeText={v=>setClassForm({...classForm,name:v})} />
        <TextInput style={styles.input} placeholder="Monthly Fee" keyboardType="numeric" value={classForm.fee} onChangeText={v=>setClassForm({...classForm,fee:v})} />
        <TouchableOpacity style={styles.save} onPress={()=>{if(!classForm.name)return;setClasses([...classes,{id:Date.now()+'',name:classForm.name,fee:Number(classForm.fee)||0}]);setClassForm({name:'',fee:''});}}><Text style={styles.saveText}>Add Class</Text></TouchableOpacity>
      </View>}
      {screen==='collect' && <View style={styles.card}><Bar label="Collect Fee" icon="💵" />
        {selected ? <><Text style={styles.big}>{selected.name}</Text><Text style={styles.muted}>{selected.className} • Fee {rs(feeOf(selected))} • Paid {rs(paidOf(selected.id))}</Text><TextInput style={styles.input} placeholder="Amount" keyboardType="numeric" value={amount} onChangeText={setAmount} /><TouchableOpacity style={styles.save} onPress={collect}><Text style={styles.saveText}>Receive Fee</Text></TouchableOpacity></> : students.map(s=><StudentRow key={s.id} s={s} onPress={()=>setSelected(s)} />)}
        {!students.length && <Text style={styles.muted}>پہلے Students میں بچہ شامل کریں۔</Text>}
      </View>}
      {screen==='defaulters' && <View style={styles.card}><Bar label="Defaulters" icon="⚠️" />{defaulters.map(s=><StudentRow key={s.id} s={s} onPress={()=>{setSelected(s);setScreen('collect');}} />)}{!defaulters.length && <Text style={styles.muted}>کوئی فیس باقی نہیں۔</Text>}</View>}
      {screen==='transactions' && <View style={styles.card}><Bar label="Transactions" icon="🧾" />{payments.map(p=>(<View key={p.id} style={styles.row}><View style={{flex:1}}><Text style={styles.rowTitle}>{p.name}</Text><Text style={styles.muted}>{p.date}</Text></View><Text style={styles.rowTitle}>{rs(p.amount)}</Text></View>))}{!payments.length && <Text style={styles.muted}>ابھی کوئی ادائیگی نہیں۔</Text>}</View>}
      {screen==='cards' && <View style={styles.card}><Bar label="Fee Cards" icon="🪪" />{students.map(s=>(<View key={s.id} style={styles.feeCard}><Text style={styles.cardSchool}>Rizwan Public School</Text><Text style={styles.big}>{s.name}</Text><Text>Father: {s.father}</Text><Text>Class: {s.className} • Session: {session}</Text><Text>Monthly Fee: {rs(feeOf(s))} • Paid: {rs(paidOf(s.id))}</Text><Text>Balance: {rs(Math.max(feeOf(s)-paidOf(s.id),0))}</Text></View>))}{!students.length && <Text style={styles.muted}>پہلے بچہ شامل کریں، کارڈ خود بن جائے گا۔</Text>}</View>}
      {screen==='report' && <View style={styles.card}><Bar label="Fee Report" icon="📄" /><View style={styles.grid2}><Kpi label="Total Students" value={students.length} color="#E7EFFA" /><Kpi label="Total Fee" value={rs(totalFee)} color="#ECE6FA" /><Kpi label="Collected" value={rs(collected)} color="#E4F5E6" /><Kpi label="Outstanding" value={rs(outstanding)} color="#FCE8EC" /></View><Text style={styles.big}>Defaulters: {defaulters.length}</Text></View>}
      {screen==='settings' && <View style={styles.card}><Bar label="Finance Settings" icon="⚙️" /><Text style={styles.rowTitle}>Current Session</Text><TextInput style={styles.input} value={session} onChangeText={setSession} /><Text style={styles.muted}>Session بدلتے ہی Dashboard اور Fee Cards پر خود بدل جائے گا۔</Text></View>}
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  page:{flex:1,backgroundColor:'#DCEBFA'}, wrap:{padding:14,paddingTop:36,maxWidth:430,width:'100%',alignSelf:'center'},
  header:{backgroundColor:'#fff',borderRadius:20,padding:18,alignItems:'center',marginBottom:12,elevation:3},
  logo:{width:76,height:76,borderRadius:38,backgroundColor:'#0A4DA2',borderWidth:3,borderColor:'#C8102E',alignItems:'center',justifyContent:'center'},
  logoText:{color:'#fff',fontWeight:'900',fontSize:20}, title:{color:'#C8102E',fontSize:25,fontWeight:'900',marginTop:8,textAlign:'center'},
  subtitle:{color:'#1B365D',fontSize:17,fontWeight:'700'}, grid3:{flexDirection:'row',gap:8,marginBottom:8},
  grid2:{flexDirection:'row',flexWrap:'wrap',gap:8,marginBottom:8}, grid4:{flexDirection:'row',gap:6,marginTop:14},
  btn:{flex:1,backgroundColor:'#0A4DA2',borderRadius:14,paddingVertical:13,alignItems:'center'}, purple:{backgroundColor:'#5B21B6'},
  btnIcon:{fontSize:20}, btnText:{color:'#fff',fontWeight:'800',marginTop:3},
  card:{backgroundColor:'#fff',borderRadius:20,padding:12,elevation:3},
  bar:{backgroundColor:'#0A4DA2',borderRadius:14,padding:14,flexDirection:'row',justifyContent:'space-between',marginBottom:12},
  barIn:{backgroundColor:'#0A4DA2',borderRadius:14,padding:14,flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:12},
  barText:{color:'#fff',fontSize:19,fontWeight:'900'}, session:{backgroundColor:'#fff',borderRadius:8,paddingHorizontal:10,paddingVertical:
    5,fontWeight:'800',color:'#1B365D'},
  kpi:{width:'48.5%',borderRadius:16,padding:16,minHeight:92}, kpiLabel:{color:'#334155',fontWeight:'700'},
  kpiValue:{fontSize:22,fontWeight:'900',color:'#1B365D',marginTop:8},
  progressHead:{flexDirection:'row',justifyContent:'space-between',marginTop:8},
  track:{height:14,backgroundColor:'#E2E8F0',borderRadius:10,marginTop:8,overflow:'hidden'}, fill:{height:14,backgroundColor:'#16A34A',borderRadius:10},
  quick:{flex:1,borderWidth:1,borderColor:'#CBD5E1',borderRadius:12,paddingVertical:12,alignItems:'center'},
  quickText:{fontSize:11,fontWeight:'800',textAlign:'center',color:'#1B365D'},
  tile:{width:'48.5%',borderRadius:16,padding:18,alignItems:'center',minHeight:132,justifyContent:'center'},
  tileIcon:{fontSize:34}, tileTitle:{fontWeight:'900',color:'#1B365D',textAlign:'center',marginTop:8},
  tileSub:{color:'#64748B',fontSize:12,textAlign:'center',marginTop:4},
  input:{borderWidth:1,borderColor:'#CBD5E1',borderRadius:12,padding:13,marginBottom:10,backgroundColor:'#fff'},
  feeInput:{borderWidth:1,borderColor:'#CBD5E1',borderRadius:10,padding:9,width:100,textAlign:'center'},
  chips:{flexDirection:'row',flexWrap:'wrap',gap:7,marginBottom:10},
  chip:{borderWidth:1,borderColor:'#94A3B8',borderRadius:20,paddingHorizontal:12,paddingVertical:7}, chipOn:{backgroundColor:'#BFDBFE'},
  save:{backgroundColor:'#0A4DA2',borderRadius:13,padding:14,alignItems:'center',marginBottom:12},
  saveText:{color:'#fff',fontWeight:'900',fontSize:16},
  row:{flexDirection:'row',alignItems:'center',borderBottomWidth:1,borderBottomColor:'#E2E8F0',paddingVertical:13},
  rowTitle:{fontWeight:'800',color:'#1B365D'}, muted:{color:'#64748B',marginTop:3},
  big:{fontSize:21,fontWeight:'900',color:'#1B365D',marginVertical:8},
  feeCard:{borderWidth:2,borderColor:'#0A4DA2',borderRadius:16,padding:16,marginBottom:12,backgroundColor:'#EAF3FC'},
  cardSchool:{color:'#C8102E',fontWeight:'900',fontSize:17},
logo:{width:110,height:110,borderRadius:55,backgroundColor:'#fff',alignItems:'center',justifyContent:'center',overflow:'hidden'},logoImg:{width:110,height:110,resizeMode:'contain'},logoText:{display:'none'},});
