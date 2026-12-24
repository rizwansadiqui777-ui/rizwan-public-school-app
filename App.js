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
