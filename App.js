import React, {useState} from 'react';
import {View, Text, TouchableOpacity, StyleSheet, ScrollView} from 'react-native';

export default function App() {
  const [screen, setScreen] = useState('dashboard');
  const tiles = [
    ['students', 'Students'],
    ['teachers', 'Teachers'],
    ['fees', 'Fees'],
    ['attendance', 'Attendance'],
    ['results', 'Results'],
    ['notice', 'Notice'],
  ];
  if (screen !== 'dashboard') {
    return (
      <View style={s.page}>
        <TouchableOpacity style={s.back} onPress={() => setScreen('dashboard')}>
          <Text style={s.backText}>Back</Text>
        </TouchableOpacity>
        <Text style={s.title}>{screen}</Text>
        <Text style={s.text}>Rizwan Public School</Text>
      </View>
    );
  }
  return (
    <ScrollView style={s.page}>
      <Text style={s.title}>Rizwan Public School</Text>
      <View style={s.grid}>
        {tiles.map(t => (
          <TouchableOpacity key={t[0]} style={s.tile} onPress={() => setScreen(t[0])}>
            <Text style={s.tileText}>{t[1]}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: {flex: 1, backgroundColor: '#f2f6ff', padding: 20, paddingTop: 50},
  title: {fontSize: 26, fontWeight: 'bold', textAlign: 'center', marginBottom: 25, color: '#123a7a', textTransform: 'capitalize'},
  text: {fontSize: 18, textAlign: 'center'},
  grid: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between'},
  tile: {width: '47%', backgroundColor: '#ffffff', padding: 28, borderRadius: 14, marginBottom: 16, alignItems: 'center', elevation: 3},
  tileText: {fontSize: 18, fontWeight: 'bold', color: '#123a7a'},
  back: {backgroundColor: '#123a7a', padding: 12, borderRadius: 10, alignSelf: 'flex-start', marginBottom: 25},
  backText: {color: '#ffffff', fontWeight: 'bold'},
});
