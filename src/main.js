import * as XLSX from 'xlsx';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { GoogleAuth } from '@codetrix-studio/capacitor-google-auth';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  where,
  onSnapshot
} from 'firebase/firestore';

import {
  loadScanPrefs,
  escapeHtml,
  containsMyanmarDigits,
  normalizeBarcode,
  detectBarcodeFormat,
  findItemByBarcode,
  generateInternalBarcode,
  unlockScanAudio,
  playScanSound,
  createHardwareScannerListener,
  stopActiveCameraScanner,
  openCameraScannerModal,
  openScannerTestModal,
  renderBarcodeSVG,
  openLabelPrintModal
} from './barcode.js';

import {
  renderContactCardHTML,
  renderGuideBookHTML,
  bindGuideEvents,
  openQuickGuideModal
} from './guide.js';

const FOUNDER_EMAIL = 'zayyarmaung34960@gmail.com';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || ''
};

const WEB_CLIENT_ID = import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID || '';

const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
  firebaseConfig.projectId &&
  !firebaseConfig.apiKey.includes('YOUR_')
);

let auth = null;
let db = null;

if (isFirebaseConfigured) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
  });
}

function initNativeGoogleAuth() {
  if (!Capacitor.isNativePlatform()) return;
  try {
    GoogleAuth.initialize({
      clientId: WEB_CLIENT_ID,
      scopes: ['profile', 'email'],
      grantOfflineAccess: true
    });
  } catch (e) {
    console.warn('GoogleAuth init:', e);
  }
}
document.addEventListener('deviceready', initNativeGoogleAuth);
initNativeGoogleAuth();

// ============================================================================
// Myanmar Grocery & Mini-Mart Market Presets (36 Items + Valid EAN-13 In-Store Barcodes)
// ============================================================================
const DEFAULT_BRANCHES = [
  { id: 'shop_1', name: 'ဆိုင်(၁)', address: 'ပင်မကုန်စုံဆိုင် (၁)', phone: '09-000000001' },
  { id: 'shop_2', name: 'ဆိုင်(၂)', address: 'ဆိုင်ခွဲ (၂)', phone: '09-000000002' },
  { id: 'shop_3', name: 'ဆိုင်(၃)', address: 'ဆိုင်ခွဲ (၃)', phone: '09-000000003' }
];

const GROCERY_CATEGORIES = [
  'မုန့်နှင့် အချိုရည်',
  'ကော်ဖီနှင့် ခေါက်ဆွဲခြောက်',
  'ဆီ၊ ဆား၊ မီးဖိုချောင်သုံး',
  'ဆပ်ပြာနှင့် တစ်ကိုယ်ရေသုံး',
  'တစ်ရှူးနှင့် အိမ်သုံးပစ္စည်း',
  'စာရေးကိရိယာနှင့် အထွေထွေ'
];

const GROCERY_BRANDS = [
  'Premier', 'Sunday', 'Super', 'MAMA', 'YumYum', 'Shark', 'Sponsor',
  'Pocari Sweat', 'Good Morning', 'Meizan', 'Lucky', 'Shwe Wah',
  'Protex', 'Sunsilk', 'Clear', 'Paseo', 'Double A', 'ရိုးရိုးတံဆိပ်'
];

const GROCERY_UNITS = [
  '၁ ဖာ / ၁ သေတ္တာ (Carton / Box)',
  '၁ ဒါဇင် (၁၂ ခု / ၁၂ ထုပ်)',
  '၁ ပိဿာ (၁၀၀ ကျပ်သား)',
  '၁ ကီလိုဂရမ် (1 kg)',
  '၁၀ ကျပ်သား / ၁၀၀ ဂရမ် (ခွဲရောင်းအထုပ်)',
  '၁ စည်း / ၁ တွဲ (Pack / Strip)',
  '၁ ထုပ် / ၁ ဗူး / ၁ ချောင်း / ၁ အုပ် (အသေးဆုံးလက်လီ)'
];

const EXPENSE_CATEGORIES = [
  'ကားခ / ကုန်ပစ္စည်းသယ်ယူခ',
  'မီတာခ / ရေဖိုး',
  'အလုပ်သမားခ',
  'ဆိုင်ခန်းခ / ဂိုဒေါင်ခ',
  'အထွေထွေအသုံးစရိတ်'
];

const UNIT_RETAIL = '၁ ထုပ် / ၁ ဗူး / ၁ ချောင်း / ၁ အုပ် (အသေးဆုံးလက်လီ)';
const UNIT_100G = '၁၀ ကျပ်သား / ၁၀၀ ဂရမ် (ခွဲရောင်းအထုပ်)';
const UNIT_DOZEN = '၁ ဒါဇင် (၁၂ ခု / ၁၂ ထုပ်)';
const UNIT_PACK = '၁ စည်း / ၁ တွဲ (Pack / Strip)';
const UNIT_CARTON = '၁ ဖာ / ၁ သေတ္တာ (Carton / Box)';
const UNIT_VISS = '၁ ပိဿာ (၁၀၀ ကျပ်သား)';

// 200... prefix = official GS1 in-store internal codes (never collide with real retail 885/883/899 barcodes)
const FULL_GROCERY_PRESET = [
  // ၁။ မုန့်နှင့် အချိုရည်
  { barcode: '2000000000015', category: 'မုန့်နှင့် အချိုရည်', itemName: 'Good Morning ပေါင်မုန့် (အထုပ်ကြီး)', brandName: 'Good Morning', unit: UNIT_RETAIL, costPrice: 1800, sellPrice: 2200, qty: 25 },
  { barcode: '2000000000022', category: 'မုန့်နှင့် အချိုရည်', itemName: 'ဘီစကစ်မုန့်ထုပ် (ခရက်ကာ)', brandName: 'ရိုးရိုးတံဆိပ်', unit: UNIT_RETAIL, costPrice: 800, sellPrice: 1000, qty: 40 },
  { barcode: '2000000000039', category: 'မုန့်နှင့် အချိုရည်', itemName: 'အာလူးကြော်ထုပ် (အလတ်)', brandName: 'ရိုးရိုးတံဆိပ်', unit: UNIT_RETAIL, costPrice: 1000, sellPrice: 1300, qty: 35 },
  { barcode: '2000000000046', category: 'မုန့်နှင့် အချိုရည်', itemName: 'Shark အားဖြည့်အချိုရည် (၁ ဗူး)', brandName: 'Shark', unit: UNIT_RETAIL, costPrice: 1200, sellPrice: 1500, qty: 48 },
  { barcode: '2000000000053', category: 'မုန့်နှင့် အချိုရည်', itemName: 'Sponsor ဓာတ်ဆားအချိုရည် (၁ ပုလင်း)', brandName: 'Sponsor', unit: UNIT_RETAIL, costPrice: 1100, sellPrice: 1400, qty: 36 },
  { barcode: '2000000000060', category: 'မုန့်နှင့် အချိုရည်', itemName: 'Pocari Sweat (500ml ဗူး)', brandName: 'Pocari Sweat', unit: UNIT_RETAIL, costPrice: 1600, sellPrice: 2000, qty: 24 },
  { barcode: '2000000000077', category: 'မုန့်နှင့် အချိုရည်', itemName: 'ရေသန့် (1 Liter ၁ ဗူး)', brandName: 'ရိုးရိုးတံဆိပ်', unit: UNIT_RETAIL, costPrice: 450, sellPrice: 600, qty: 60 },
  { barcode: '2000000000084', category: 'မုန့်နှင့် အချိုရည်', itemName: 'ရေသန့် (၁ ကဒ် = ၁၂ ဗူး)', brandName: 'ရိုးရိုးတံဆိပ်', unit: UNIT_DOZEN, costPrice: 4800, sellPrice: 6000, qty: 15 },

  // ၂။ ကော်ဖီနှင့် ခေါက်ဆွဲခြောက်
  { barcode: '2000000000091', category: 'ကော်ဖီနှင့် ခေါက်ဆွဲခြောက်', itemName: 'Premier 3in1 ကော်ဖီ (၁ စည်း = ၃၀ ထုပ်)', brandName: 'Premier', unit: UNIT_PACK, costPrice: 6800, sellPrice: 7800, qty: 20 },
  { barcode: '2000000000107', category: 'ကော်ဖီနှင့် ခေါက်ဆွဲခြောက်', itemName: 'Premier 3in1 ကော်ဖီ (၁ ထုပ်လက်လီ)', brandName: 'Premier', unit: UNIT_RETAIL, costPrice: 230, sellPrice: 300, qty: 120 },
  { barcode: '2000000000114', category: 'ကော်ဖီနှင့် ခေါက်ဆွဲခြောက်', itemName: 'Sunday 3in1 ကော်ဖီ (၁ စည်း)', brandName: 'Sunday', unit: UNIT_PACK, costPrice: 6200, sellPrice: 7200, qty: 20 },
  { barcode: '2000000000121', category: 'ကော်ဖီနှင့် ခေါက်ဆွဲခြောက်', itemName: 'Super လက်ဖက်ရည်ထုပ် (၁ စည်း)', brandName: 'Super', unit: UNIT_PACK, costPrice: 6500, sellPrice: 7500, qty: 18 },
  { barcode: '2000000000138', category: 'ကော်ဖီနှင့် ခေါက်ဆွဲခြောက်', itemName: 'MAMA ခေါက်ဆွဲခြောက် (၁ ဖာ = ၃၀ ထုပ်)', brandName: 'MAMA', unit: UNIT_CARTON, costPrice: 16500, sellPrice: 18500, qty: 12 },
  { barcode: '2000000000145', category: 'ကော်ဖီနှင့် ခေါက်ဆွဲခြောက်', itemName: 'MAMA ခေါက်ဆွဲခြောက် (၁ ထုပ်လက်လီ)', brandName: 'MAMA', unit: UNIT_RETAIL, costPrice: 550, sellPrice: 700, qty: 90 },
  { barcode: '2000000000152', category: 'ကော်ဖီနှင့် ခေါက်ဆွဲခြောက်', itemName: 'YumYum ခေါက်ဆွဲခြောက် (၁ ထုပ်)', brandName: 'YumYum', unit: UNIT_RETAIL, costPrice: 550, sellPrice: 700, qty: 60 },

  // ၃။ ဆီ၊ ဆား၊ မီးဖိုချောင်သုံး
  { barcode: '2000000000169', category: 'ဆီ၊ ဆား၊ မီးဖိုချောင်သုံး', itemName: 'စားအုန်းဆီ / ပဲဆီ (၁ ပိဿာ)', brandName: 'Meizan', unit: UNIT_VISS, costPrice: 9500, sellPrice: 10800, qty: 30 },
  { barcode: '2000000000176', category: 'ဆီ၊ ဆား၊ မီးဖိုချောင်သုံး', itemName: 'စားဆီ (၁၀ ကျပ်သား ခွဲရောင်း)', brandName: 'Meizan', unit: UNIT_100G, costPrice: 950, sellPrice: 1150, qty: 50 },
  { barcode: '2000000000183', category: 'ဆီ၊ ဆား၊ မီးဖိုချောင်သုံး', itemName: 'Meizan ဟင်းရွက်ဆီ (1 Liter ဗူး)', brandName: 'Meizan', unit: UNIT_RETAIL, costPrice: 7200, sellPrice: 8200, qty: 24 },
  { barcode: '2000000000190', category: 'ဆီ၊ ဆား၊ မီးဖိုချောင်သုံး', itemName: 'ငံပြာရည် (ပုလင်းကြီး)', brandName: 'ရိုးရိုးတံဆိပ်', unit: UNIT_RETAIL, costPrice: 1800, sellPrice: 2300, qty: 30 },
  { barcode: '2000000000206', category: 'ဆီ၊ ဆား၊ မီးဖိုချောင်သုံး', itemName: 'အချိုမှုန့် / ကြက်သားမှုန့် (အထုပ်လတ်)', brandName: 'ရိုးရိုးတံဆိပ်', unit: UNIT_RETAIL, costPrice: 1200, sellPrice: 1500, qty: 40 },
  { barcode: '2000000000213', category: 'ဆီ၊ ဆား၊ မီးဖိုချောင်သုံး', itemName: 'အိုင်အိုဒင်းဆား (၁ ထုပ်)', brandName: 'ရိုးရိုးတံဆိပ်', unit: UNIT_RETAIL, costPrice: 400, sellPrice: 600, qty: 50 },
  { barcode: '2000000000220', category: 'ဆီ၊ ဆား၊ မီးဖိုချောင်သုံး', itemName: 'ကြက်ဥ / ဘဲဥ (၁ လုံး)', brandName: 'ရိုးရိုးတံဆိပ်', unit: UNIT_RETAIL, costPrice: 320, sellPrice: 400, qty: 150 },

  // ၄။ ဆပ်ပြာနှင့် တစ်ကိုယ်ရေသုံး
  { barcode: '2000000000237', category: 'ဆပ်ပြာနှင့် တစ်ကိုယ်ရေသုံး', itemName: 'ရွှေဝါဆပ်ပြာတောင့် (၁ တောင့်)', brandName: 'Shwe Wah', unit: UNIT_RETAIL, costPrice: 900, sellPrice: 1200, qty: 48 },
  { barcode: '2000000000244', category: 'ဆပ်ပြာနှင့် တစ်ကိုယ်ရေသုံး', itemName: 'အဝတ်လျှော်ဆပ်ပြာမှုန့် (အထုပ်ကြီး)', brandName: 'ရိုးရိုးတံဆိပ်', unit: UNIT_RETAIL, costPrice: 2200, sellPrice: 2700, qty: 30 },
  { barcode: '2000000000251', category: 'ဆပ်ပြာနှင့် တစ်ကိုယ်ရေသုံး', itemName: 'Protex ကိုယ်တိုက်ဆပ်ပြာခဲ', brandName: 'Protex', unit: UNIT_RETAIL, costPrice: 1600, sellPrice: 2000, qty: 36 },
  { barcode: '2000000000268', category: 'ဆပ်ပြာနှင့် တစ်ကိုယ်ရေသုံး', itemName: 'Sunsilk ခေါင်းလျှော်ရည် (၁ တွဲ = ၁၂ ထုပ်)', brandName: 'Sunsilk', unit: UNIT_DOZEN, costPrice: 2200, sellPrice: 2800, qty: 20 },
  { barcode: '2000000000275', category: 'ဆပ်ပြာနှင့် တစ်ကိုယ်ရေသုံး', itemName: 'Clear ခေါင်းလျှော်ရည် (၁ ထုပ်လက်လီ)', brandName: 'Clear', unit: UNIT_RETAIL, costPrice: 200, sellPrice: 300, qty: 100 },
  { barcode: '2000000000282', category: 'ဆပ်ပြာနှင့် တစ်ကိုယ်ရေသုံး', itemName: 'သွားတိုက်ဆေး (အလတ်ဗူး)', brandName: 'Lucky', unit: UNIT_RETAIL, costPrice: 2000, sellPrice: 2500, qty: 25 },

  // ၅။ တစ်ရှူးနှင့် အိမ်သုံးပစ္စည်း
  { barcode: '2000000000299', category: 'တစ်ရှူးနှင့် အိမ်သုံးပစ္စည်း', itemName: 'Paseo တစ်ရှူးခြောက် (အထုပ်ကြီး)', brandName: 'Paseo', unit: UNIT_RETAIL, costPrice: 2400, sellPrice: 3000, qty: 30 },
  { barcode: '2000000000305', category: 'တစ်ရှူးနှင့် အိမ်သုံးပစ္စည်း', itemName: 'တစ်ရှူးစို (Wet Tissue အထုပ်ကြီး)', brandName: 'ရိုးရိုးတံဆိပ်', unit: UNIT_RETAIL, costPrice: 1500, sellPrice: 2000, qty: 25 },
  { barcode: '2000000000312', category: 'တစ်ရှူးနှင့် အိမ်သုံးပစ္စည်း', itemName: 'အမွှေးတိုင် (၁ စည်း)', brandName: 'ရိုးရိုးတံဆိပ်', unit: UNIT_PACK, costPrice: 800, sellPrice: 1100, qty: 40 },
  { barcode: '2000000000329', category: 'တစ်ရှူးနှင့် အိမ်သုံးပစ္စည်း', itemName: 'ဖယောင်းတိုင် (၁ ထုပ် = ၈ တိုင်)', brandName: 'ရိုးရိုးတံဆိပ်', unit: UNIT_RETAIL, costPrice: 1200, sellPrice: 1600, qty: 35 },
  { barcode: '2000000000336', category: 'တစ်ရှူးနှင့် အိမ်သုံးပစ္စည်း', itemName: 'ပန်းကန်ဆေးဆပ်ပြာရည် (ပုလင်း)', brandName: 'ရိုးရိုးတံဆိပ်', unit: UNIT_RETAIL, costPrice: 1500, sellPrice: 2000, qty: 25 },

  // ၆။ စာရေးကိရိယာနှင့် အထွေထွေ
  { barcode: '2000000000343', category: 'စာရေးကိရိယာနှင့် အထွေထွေ', itemName: 'ဗလာစာအုပ် (စာမျက်နှာ ၈၀ - ၁ အုပ်)', brandName: 'ရိုးရိုးတံဆိပ်', unit: UNIT_RETAIL, costPrice: 650, sellPrice: 900, qty: 60 },
  { barcode: '2000000000350', category: 'စာရေးကိရိယာနှင့် အထွေထွေ', itemName: 'ဗလာစာအုပ် (၁ ဒါဇင် = ၁၂ အုပ်)', brandName: 'ရိုးရိုးတံဆိပ်', unit: UNIT_DOZEN, costPrice: 7500, sellPrice: 9500, qty: 15 },
  { barcode: '2000000000367', category: 'စာရေးကိရိယာနှင့် အထွေထွေ', itemName: 'ဘောပင် / ခဲတံ (၁ ချောင်း)', brandName: 'Double A', unit: UNIT_RETAIL, costPrice: 300, sellPrice: 500, qty: 100 }
];

const formatKs = (n) => Number(n || 0).toLocaleString('en-US') + ' Ks';
const todayISO = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};
const monthStartISO = () => todayISO().slice(0, 8) + '01';
const uid = (p = 'id') => `${p}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
const voucherNoFor = (bIdx) => `INV-G${bIdx}-${Date.now().toString().slice(-6)}`;

function daysUntil(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const [ty, tm, td] = todayISO().split('-').map(Number);
  const [ey, em, ed] = isoDate.split('-').map(Number);
  const tMs = Date.UTC(ty, tm - 1, td);
  const eMs = Date.UTC(ey, em - 1, ed);
  return Math.round((eMs - tMs) / 86400000);
}

// ============================================================================
// Bluetooth ESC/POS & Universal Receipt Printer Engine
// ============================================================================
let btCharacteristic = null;

async function connectBluetoothPrinter() {
  if (!navigator.bluetooth) {
    throw new Error('Bluetooth Direct မရပါ — "Wi-Fi / USB / Android Printer" ခလုတ်ကို သုံးပါ');
  }
  const device = await navigator.bluetooth.requestDevice({
    acceptAllDevices: true,
    optionalServices: [
      '000018f0-0000-1000-8000-00805f9b34fb',
      '49535343-fe7d-4ae5-8fa9-9fafd205e455',
      'e7810a71-73ae-499d-8c15-faa9aef0c3f2'
    ]
  });
  const server = await device.gatt.connect();
  const services = await server.getPrimaryServices();
  for (const service of services) {
    const chars = await service.getCharacteristics();
    for (const ch of chars) {
      if (ch.properties.write || ch.properties.writeWithoutResponse) {
        btCharacteristic = ch;
        return device.name || 'Bluetooth Printer';
      }
    }
  }
  throw new Error('BLE Printer Characteristic မတွေ့ပါ — System Print ကို အသုံးပြုပါ');
}

async function printEscPosBluetooth(receiptText) {
  if (!btCharacteristic) await connectBluetoothPrinter();
  const encoder = new TextEncoder();
  const initBytes = new Uint8Array([0x1b, 0x40]);
  const bodyBytes = encoder.encode(receiptText + '\n\n\n');
  const cutBytes = new Uint8Array([0x1d, 0x56, 0x41, 0x10]);
  const full = new Uint8Array(initBytes.length + bodyBytes.length + cutBytes.length);
  full.set(initBytes, 0);
  full.set(bodyBytes, initBytes.length);
  full.set(cutBytes, initBytes.length + bodyBytes.length);

  for (let i = 0; i < full.length; i += 100) {
    const chunk = full.slice(i, i + 100);
    if (btCharacteristic.properties.writeWithoutResponse) {
      await btCharacteristic.writeValueWithoutResponse(chunk);
    } else {
      await btCharacteristic.writeValue(chunk);
    }
  }
}

function buildReceiptPlainText(bizName, branchName, branchPhone, v) {
  const lines = [
    '================================',
    `       ${bizName}`,
    `       ${branchName}`,
    branchPhone ? `       Tel: ${branchPhone}` : '',
    '================================',
    `Voucher : ${v.voucherNo}`,
    `Date    : ${v.date} ${v.time || ''}`,
    `Customer: ${v.customerName}`,
    `Payment : ${v.paymentMethod}`,
    v.note ? `Note    : ${v.note}` : '',
    '--------------------------------'
  ].filter(Boolean);

  (v.items || []).forEach((it) => {
    lines.push(`${it.itemName} (${it.brandName})`);
    if (it.barcode) lines.push(`  [${it.barcode}]`);
    lines.push(`  ${it.qty} x ${Number(it.sellPrice).toLocaleString()} = ${(it.qty * it.sellPrice).toLocaleString()} Ks`);
  });

  lines.push('--------------------------------');
  if (Number(v.discount || 0) > 0) lines.push(`Discount: -${Number(v.discount).toLocaleString()} Ks`);
  lines.push(`TOTAL   : ${Number(v.totalAmount).toLocaleString()} Ks`);
  if (Number(v.receivedAmount || 0) > 0) {
    lines.push(`Paid    : ${Number(v.receivedAmount).toLocaleString()} Ks`);
    lines.push(`Change  : ${Math.max(0, Number(v.receivedAmount) - Number(v.totalAmount)).toLocaleString()} Ks`);
  }
  lines.push('================================');
  lines.push('   ဝယ်ယူအားပေးမှု ကျေးဇူးတင်ပါသည်');
  lines.push('================================');
  return lines.join('\n');
}

// ============================================================================
// Auth & Multi-Tenant SaaS Subscription (Instant Offline Fallback)
// ============================================================================
const SESSION_KEY = 'grocerypos_session';
const TENANTS_KEY = 'grocerypos_tenants';

async function resolveProfile(user) {
  const email = (user.email || '').trim().toLowerCase();
  if (email === FOUNDER_EMAIL.toLowerCase()) {
    return {
      email,
      displayName: user.displayName || 'App Founder',
      role: 'founder',
      tenantId: 'founder_master',
      assignedBranchId: 'all_shops',
      tenant: { tenantId: 'founder_master', businessName: 'Simple Grocery POS (Founder)', ownerEmail: email, planStatus: 'active', expireDate: '2099-12-31' }
    };
  }

  const cached = localStorage.getItem(`grocery_prof_${email}`);

  if (isFirebaseConfigured && db && navigator.onLine) {
    try {
      const fetchCloudProfile = Promise.race([
        (async () => {
          const uRef = doc(db, 'users', email);
          const uSnap = await getDoc(uRef);
          if (uSnap.exists()) {
            const uData = uSnap.data();
            const tSnap = await getDoc(doc(db, 'tenants', uData.tenantId));
            const tenant = tSnap.exists() ? tSnap.data() : null;
            const prof = { ...uData, email, displayName: user.displayName || email, tenant };
            localStorage.setItem(`grocery_prof_${email}`, JSON.stringify(prof));
            return prof;
          }
          const tid = `tenant_${email.replace(/[^a-z0-9]/g, '_')}`;
          const exp = new Date();
          exp.setDate(exp.getDate() + 30);
          const newTenant = { tenantId: tid, businessName: `${user.displayName || 'ကုန်စုံဆိုင်'} POS`, ownerEmail: email, planStatus: 'active', expireDate: exp.toISOString().slice(0, 10) };
          const newUser = { email, role: 'owner', tenantId: tid, assignedBranchId: 'all_shops' };
          await setDoc(doc(db, 'tenants', tid), newTenant);
          await setDoc(uRef, newUser);
          const prof = { ...newUser, displayName: user.displayName || email, tenant: newTenant };
          localStorage.setItem(`grocery_prof_${email}`, JSON.stringify(prof));
          return prof;
        })(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('profile_timeout')), 3500))
      ]);
      return await fetchCloudProfile;
    } catch (err) {
      console.warn('Firestore profile offline/timeout fallback:', err);
    }
  }

  if (cached) return JSON.parse(cached);

  const localTid = `tenant_${email.replace(/[^a-z0-9]/g, '_')}`;
  return {
    email,
    displayName: user.displayName || email,
    role: 'owner',
    tenantId: localTid,
    assignedBranchId: 'all_shops',
    tenant: { tenantId: localTid, businessName: 'ကုန်စုံဆိုင် POS', ownerEmail: email, planStatus: 'active', expireDate: '2027-12-31' }
  };
}

async function fetchTenants() {
  if (isFirebaseConfigured && db && navigator.onLine) {
    try {
      const snap = await Promise.race([
        getDocs(collection(db, 'tenants')),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 3500))
      ]);
      const list = snap.docs.map((d) => d.data());
      localStorage.setItem(TENANTS_KEY, JSON.stringify(list));
      return list;
    } catch (e) { console.warn(e); }
  }
  return JSON.parse(localStorage.getItem(TENANTS_KEY) || '[]');
}

// ============================================================================
// Multi-Branch Grocery Store (0ms Non-Blocking Offline Writes + Sync Queue)
// ============================================================================
class GroceryStore {
  constructor(profile, onUpdate) {
    this.profile = profile;
    this.tenantId = profile.tenantId;
    this.onUpdate = onUpdate;
    this.activeBranch = (profile.role === 'manager' || profile.role === 'staff') ? (profile.assignedBranchId || 'shop_1') : 'shop_1';
    this.state = {
      branches: [],
      inventory: [],
      sales: [],
      purchases: [],
      expenses: [],
      transfers: [],
      receivables: [],
      damages: [],
      customBrands: [...GROCERY_BRANDS],
      ownerPin: profile.tenant?.ownerPin || '1234',
      cart: [],
      heldOrders: []
    };
    this.unsubs = [];

    const saved = localStorage.getItem(`grocery_data_${this.tenantId}`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        this.state = {
          ...this.state,
          ...parsed,
          damages: Array.isArray(parsed.damages) ? parsed.damages : [],
          heldOrders: Array.isArray(parsed.heldOrders) ? parsed.heldOrders : [],
          customBrands: parsed.customBrands?.length ? parsed.customBrands : [...GROCERY_BRANDS],
          ownerPin: parsed.ownerPin || profile.tenant?.ownerPin || '1234',
          cart: []
        };
      } catch (e) {
        console.warn('localStorage parse fallback:', e);
      }
    }
    this.seedDefaults();
    this.bindCloud();
    if (navigator.onLine) this.flushOfflineQueue();
  }

  save(skipRender = false) {
    const { cart, ...rest } = this.state;
    try {
      localStorage.setItem(`grocery_data_${this.tenantId}`, JSON.stringify(rest));
    } catch (e) {
      console.warn('localStorage quota:', e);
    }
    if (!skipRender && typeof this.onUpdate === 'function') this.onUpdate(false);
  }

  enqueueSync(op) {
    const qKey = `grocery_sync_q_${this.tenantId}`;
    const q = JSON.parse(localStorage.getItem(qKey) || '[]');
    const filtered = q.filter((item) => !(item.col === op.col && item.id === op.id));
    filtered.push({ ...op, ts: Date.now() });
    localStorage.setItem(qKey, JSON.stringify(filtered));
  }

  dequeueSync(col, id) {
    const qKey = `grocery_sync_q_${this.tenantId}`;
    const q = JSON.parse(localStorage.getItem(qKey) || '[]');
    const filtered = q.filter((item) => !(item.col === col && item.id === id));
    localStorage.setItem(qKey, JSON.stringify(filtered));
  }

  getPendingQueue() {
    return JSON.parse(localStorage.getItem(`grocery_sync_q_${this.tenantId}`) || '[]');
  }

  async flushOfflineQueue() {
    if (!isFirebaseConfigured || !db || !navigator.onLine) return;
    const pending = this.getPendingQueue();
    if (pending.length === 0) return;
    for (const op of pending) {
      try {
        const fsCol = op.col === 'tenants' ? 'tenants' : `grocery_${op.col}`;
        if (op.type === 'put') {
          await setDoc(doc(db, fsCol, op.id), op.payload, { merge: true });
        } else if (op.type === 'remove') {
          await deleteDoc(doc(db, fsCol, op.id));
        }
        this.dequeueSync(op.col, op.id);
      } catch (e) {
        console.warn('Sync pending retry:', op.col, op.id);
      }
    }
    if (typeof this.onUpdate === 'function') this.onUpdate(true);
  }

  updateOwnerPassword(newPass) {
    const cleanPass = String(newPass || '').trim();
    this.state.ownerPin = cleanPass;
    this.save();
    if (isFirebaseConfigured && db && this.tenantId !== 'founder_master') {
      this.enqueueSync({ type: 'put', col: 'tenants', id: this.tenantId, payload: { ownerPin: cleanPass } });
      if (navigator.onLine) {
        setDoc(doc(db, 'tenants', this.tenantId), { ownerPin: cleanPass }, { merge: true })
          .then(() => this.dequeueSync('tenants', this.tenantId))
          .catch(() => {});
      }
    }
  }

  put(col, id, data) {
    const payload = { ...data, id, tenantId: this.tenantId };
    const list = this.state[col] || [];
    const idx = list.findIndex((x) => x.id === id);
    if (idx >= 0) list[idx] = payload; else list.unshift(payload);
    this.state[col] = [...list];
    this.save();

    if (isFirebaseConfigured && db) {
      this.enqueueSync({ type: 'put', col, id, payload });
      if (navigator.onLine) {
        setDoc(doc(db, `grocery_${col}`, id), payload, { merge: true })
          .then(() => this.dequeueSync(col, id))
          .catch(() => {});
      }
    }
  }

  remove(col, id) {
    this.state[col] = (this.state[col] || []).filter((x) => x.id !== id);
    this.save();

    if (isFirebaseConfigured && db) {
      this.enqueueSync({ type: 'remove', col, id });
      if (navigator.onLine) {
        deleteDoc(doc(db, `grocery_${col}`, id))
          .then(() => this.dequeueSync(col, id))
          .catch(() => {});
      }
    }
  }

  seedDefaults() {
    const seedFlag = `grocery_seeded_v1_${this.tenantId}`;
    if (this.state.branches.length === 0 && !localStorage.getItem(seedFlag)) {
      for (let i = 0; i < DEFAULT_BRANCHES.length; i++) {
        const b = DEFAULT_BRANCHES[i];
        this.put('branches', `${this.tenantId}_${b.id}`, {
          branchId: b.id, order: i + 1, name: b.name, address: b.address, phone: b.phone
        });
      }
    }
    if (this.state.inventory.length === 0 && !localStorage.getItem(seedFlag)) {
      for (const b of DEFAULT_BRANCHES) {
        for (let i = 0; i < FULL_GROCERY_PRESET.length; i++) {
          const item = FULL_GROCERY_PRESET[i];
          const qty = b.id === 'shop_1' ? item.qty : Math.max(5, Math.floor(item.qty * 0.6));
          this.put('inventory', `${this.tenantId}_${b.id}_groc_${i}`, { branchId: b.id, ...item, expiryDate: '', qty });
        }
      }
    }
    localStorage.setItem(seedFlag, '1');
  }

  bindCloud() {
    if (!isFirebaseConfigured || !db) return;
    if (this.tenantId !== 'founder_master') {
      this.unsubs.push(onSnapshot(doc(db, 'tenants', this.tenantId), (snap) => {
        if (snap.exists() && snap.data().ownerPin && !this.getPendingQueue().some((p) => p.col === 'tenants')) {
          this.state.ownerPin = snap.data().ownerPin;
          this.save(true);
          if (typeof this.onUpdate === 'function') this.onUpdate(true);
        }
      }, (err) => console.warn(err)));
    }
    ['branches', 'inventory', 'sales', 'purchases', 'expenses', 'transfers', 'receivables', 'damages'].forEach((col) => {
      const q = query(collection(db, `grocery_${col}`), where('tenantId', '==', this.tenantId));
      this.unsubs.push(onSnapshot(q, (snap) => {
        if (this.getPendingQueue().some((p) => p.col === col)) return;
        if (!snap.empty || localStorage.getItem(`grocery_seeded_v1_${this.tenantId}`)) {
          const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          if (col === 'branches') docs.sort((a, b) => (a.order || 99) - (b.order || 99));
          this.state[col] = docs;
          this.save(true);
          if (typeof this.onUpdate === 'function') this.onUpdate(true);
        }
      }, (err) => console.warn(err)));
    });
  }

  getBranches() {
    if (this.state.branches.length > 0) {
      return [...this.state.branches].sort((a, b) => (a.order || 99) - (b.order || 99));
    }
    return DEFAULT_BRANCHES.map((b, i) => ({ branchId: b.id, order: i + 1, name: b.name, address: b.address, phone: b.phone }));
  }

  getBranchName(bId) {
    if (bId === 'all_shops') return 'ပေါင်းချုပ် (ဆိုင်အားလုံး)';
    const found = this.getBranches().find((b) => b.branchId === bId);
    return found ? found.name : bId;
  }

  getExpiringCount(bId) {
    const items = this.state.inventory.filter((i) => bId === 'all_shops' ? true : i.branchId === bId);
    return items.filter((i) => {
      const d = daysUntil(i.expiryDate);
      return d !== null && d <= 30;
    }).length;
  }

  getSummary(start, end) {
    const inRange = (d) => (!start || d >= start) && (!end || d <= end);
    const calc = (bId) => {
      const sList = this.state.sales.filter((s) => s.branchId === bId && inRange(s.date));
      const eList = this.state.expenses.filter((e) => e.branchId === bId && inRange(e.date));
      const dList = (this.state.damages || []).filter((dm) => dm.branchId === bId && inRange(dm.date));
      const rList = this.state.receivables.filter((r) => r.branchId === bId && Number(r.balance || 0) > 0);
      const iList = this.state.inventory.filter((i) => i.branchId === bId);
      const sales = sList.reduce((a, s) => a + Number(s.totalAmount || 0), 0);
      const cogs = sList.reduce((a, s) => a + Number(s.totalCost || 0), 0);
      const expenses = eList.reduce((a, e) => a + Number(e.amount || 0), 0);
      const damageCost = dList.reduce((a, dm) => a + Number(dm.totalLoss || 0), 0);
      const receivables = rList.reduce((a, r) => a + Number(r.balance || 0), 0);
      const stockQty = iList.reduce((a, i) => a + Number(i.qty || 0), 0);
      return { sales, cogs, expenses, damageCost, receivables, stockQty, netProfit: sales - cogs - expenses - damageCost };
    };
    const branches = this.getBranches();
    const map = {};
    const total = { sales: 0, cogs: 0, expenses: 0, damageCost: 0, receivables: 0, stockQty: 0, netProfit: 0 };
    branches.forEach((b) => {
      const m = calc(b.branchId);
      map[b.branchId] = m;
      total.sales += m.sales; total.cogs += m.cogs; total.expenses += m.expenses;
      total.damageCost += m.damageCost; total.receivables += m.receivables;
      total.stockQty += m.stockQty; total.netProfit += m.netProfit;
    });
    map.all_shops = total;
    return map;
  }
}

// ============================================================================
// Multi-Sheet Excel Export (.xlsx) — includes Barcode & Damages
// ============================================================================
async function exportExcel(store, start, end) {
  const wb = XLSX.utils.book_new();
  const branches = store.getBranches();
  const sum = store.getSummary(start, end);

  const s1Rows = [
    [`${store.profile?.tenant?.businessName || 'Simple Grocery POS'} - ပေါင်းချုပ်စာရင်း (${start} ~ ${end})`],
    [],
    ['စာရင်းခေါင်းစဉ်', ...branches.map((b) => b.name), 'ပေါင်းချုပ် (စုစုပေါင်း)'],
    ['စုစုပေါင်း ရောင်းရငွေ (Sales)', ...branches.map((b) => sum[b.branchId]?.sales || 0), sum.all_shops.sales],
    ['ကုန်ပစ္စည်းအရင်း (COGS)', ...branches.map((b) => sum[b.branchId]?.cogs || 0), sum.all_shops.cogs],
    ['အထွေထွေအသုံးစရိတ် (Expenses)', ...branches.map((b) => sum[b.branchId]?.expenses || 0), sum.all_shops.expenses],
    ['ပျက်စီး/သက်တမ်းကုန် ဆုံးရှုံးမှု (Damage)', ...branches.map((b) => sum[b.branchId]?.damageCost || 0), sum.all_shops.damageCost],
    ['အကြွေးရရန်ကျန် (Receivables)', ...branches.map((b) => sum[b.branchId]?.receivables || 0), sum.all_shops.receivables],
    ['လက်ကျန်ပစ္စည်း (Stock Qty)', ...branches.map((b) => sum[b.branchId]?.stockQty || 0), sum.all_shops.stockQty],
    ['အသားတင်အမြတ် (Net Profit)', ...branches.map((b) => sum[b.branchId]?.netProfit || 0), sum.all_shops.netProfit]
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(s1Rows), 'ပေါင်းချုပ်စာရင်း');

  const inRange = (d) => (!start || d >= start) && (!end || d <= end);
  branches.forEach((b, idx) => {
    const sheetTitle = `${b.name} (${idx + 1})`.slice(0, 30);
    const rows = [[`${b.name} (${start} ~ ${end})`], [], ['Barcode', 'အုပ်စု', 'ကုန်ပစ္စည်းအမည်', 'တံဆိပ်', 'ယူနစ်', 'အရင်းဈေး', 'ရောင်းဈေး', 'လက်ကျန်', 'သက်တမ်းကုန်ရက်']];
    store.state.inventory.filter((i) => i.branchId === b.branchId).forEach((i) => {
      rows.push([i.barcode || '', i.category || '', i.itemName, i.brandName, i.unit, i.costPrice, i.sellPrice, i.qty, i.expiryDate || '']);
    });
    rows.push([], ['ရက်စွဲ', 'ဘောင်ချာ', 'ဝယ်သူ', 'ပေးချေမှု', 'ရောင်းရငွေ', 'အမြတ်', 'ပစ္စည်းများ', 'မှတ်ချက်']);
    store.state.sales.filter((s) => s.branchId === b.branchId && inRange(s.date)).forEach((s) => {
      const itemDesc = (s.items || []).map((it) => `${it.itemName}x${it.qty}`).join(', ');
      rows.push([s.date, s.voucherNo, s.customerName, s.paymentMethod, s.totalAmount, s.profit, itemDesc, s.note || '']);
    });
    rows.push([], ['ရက်စွဲ', 'Barcode', 'အဝင်ပစ္စည်းအမည်', 'တံဆိပ်', 'ယူနစ်', 'အရေအတွက်', 'စုစုပေါင်းအရင်း']);
    store.state.purchases.filter((p) => p.branchId === b.branchId && inRange(p.date)).forEach((p) => {
      rows.push([p.date, p.barcode || '', p.itemName, p.brandName, p.unit, p.qty, p.totalCost]);
    });
    rows.push([], ['ရက်စွဲ', 'ပျက်စီး/သက်တမ်းကုန် ပစ္စည်း', 'အကြောင်းအရင်း', 'အရေအတွက်', 'ဆုံးရှုံးတန်ဖိုး']);
    (store.state.damages || []).filter((dm) => dm.branchId === b.branchId && inRange(dm.date)).forEach((dm) => {
      rows.push([dm.date, dm.itemName, dm.reason, dm.qty, dm.totalLoss]);
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), sheetTitle);
  });

  const fileName = `SimpleGroceryPOS_${todayISO()}.xlsx`;
  if (Capacitor.isNativePlatform()) {
    const b64 = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
    const saved = await Filesystem.writeFile({ path: fileName, data: b64, directory: Directory.Cache });
    await Share.share({ title: fileName, url: saved.uri, dialogTitle: 'Excel ဖိုင် သိမ်းဆည်းရန်' });
  } else {
    XLSX.writeFile(wb, fileName);
  }
}

// ============================================================================
// UI Controller, Global Hardware Scanner & Keyboard-Safe Rendering
// ============================================================================
const root = document.getElementById('app');
let profile = null;
let store = null;
let tab = 'pos';
let previewPOS = false;
let tenants = [];
let qProd = '';
let qInv = '';
let selectedCat = 'ALL';
let invFilterMode = 'ALL'; // 'ALL' | 'LOW' | 'EXP'
let rStart = monthStartISO();
let rEnd = todayISO();
let loginErrMsg = '';
let uiRoleMode = 'owner';
let priceCheckMode = false;
let renderDeferred = false;
let hwScanner = null;
let deviceLayoutMode = window.innerWidth >= 820 ? 'tablet' : 'phone';

function applyDeviceLayoutMode() {
  document.body.classList.remove('phone-mode', 'tablet-mode');
  document.body.classList.add(deviceLayoutMode === 'tablet' ? 'tablet-mode' : 'phone-mode');
}
applyDeviceLayoutMode();

function isTypingInField() {
  const el = document.activeElement;
  if (!el || !root.contains(el)) return false;
  const tag = el.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select';
}

// Cloud snapshots defer full DOM rebuild while user is typing (Zero Keyboard Bug)
function handleStoreUpdate(isFromCloud = false) {
  if (isFromCloud && (isTypingInField() || document.querySelector('.modal-backdrop'))) {
    renderDeferred = true;
    return;
  }
  render();
}

document.addEventListener('focusout', () => {
  setTimeout(() => {
    if (renderDeferred && !isTypingInField() && !document.querySelector('.modal-backdrop')) {
      renderDeferred = false;
      render();
    }
  }, 150);
});

window.addEventListener('online', () => {
  if (store) {
    store.flushOfflineQueue();
    toast('🟢 Internet ပြန်ချိတ်ဆက်ပြီး စာရင်းများ Sync ဝင်နေပါသည်');
  }
  if (!isTypingInField()) render();
});

window.addEventListener('offline', () => {
  toast('🟡 Offline Mode — Barcode Scan နှင့် အရောင်းကို ဆက်လက်သုံးနိုင်ပါသည်');
  if (!isTypingInField()) render();
});

function toast(msg) {
  const old = document.querySelector('.toast');
  if (old) old.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

// Unlock Web Audio on first user interaction
document.addEventListener('pointerdown', unlockScanAudio, { once: true });

// Global External Hardware Scanner (USB / 2.4GHz / Bluetooth HID)
function initHardwareScanner() {
  if (hwScanner) hwScanner.destroy();
  hwScanner = createHardwareScannerListener({
    getPrefs: loadScanPrefs,
    onScan: (code, meta) => {
      if (!profile || !store) return;
      if (profile.role === 'founder' && !previewPOS) return;
      if (profile.tenant?.planStatus === 'expired') return;
      if (document.querySelector('.modal-backdrop')) return;
      handleGlobalBarcodeScan(code, { source: 'hardware', ...meta });
    }
  });
}
initHardwareScanner();

function handleGlobalBarcodeScan(rawCode, meta = {}) {
  const code = normalizeBarcode(rawCode);
  if (!code) return;
  if (meta.hadMyanmar || containsMyanmarDigits(rawCode)) {
    toast('ℹ️ မြန်မာဂဏန်းကို English 0-9 အဖြစ် အလိုအလျောက် ပြောင်းဖတ်ပြီးပါပြီ');
  }
  if (store.activeBranch === 'all_shops') {
    playScanSound('warn');
    return toast('Barcode ဖတ်ရန် အပေါ်ဘားမှ ဆိုင်ခွဲတစ်ခုခုကို ရွေးပါ');
  }
  if (tab === 'inv') {
    handleInventoryBarcodeScan(code, meta);
  } else {
    handlePosBarcodeScan(code, meta);
  }
}

function addItemToCart(it) {
  if (!it) return;
  const ex = store.state.cart.find((x) => x.invId === it.id);
  if (ex) ex.qty += 1;
  else {
    store.state.cart.push({
      invId: it.id,
      barcode: it.barcode || '',
      itemName: it.itemName,
      brandName: it.brandName,
      unit: it.unit,
      costPrice: Number(it.costPrice || 0),
      sellPrice: Number(it.sellPrice || 0),
      qty: 1
    });
  }
  if (tab === 'pos' && typeof window.__updateGroceryCart === 'function') {
    window.__updateGroceryCart();
  }
}

function handlePosBarcodeScan(code, meta = {}) {
  const found = findItemByBarcode(store.state.inventory, store.activeBranch, code);
  if (found) {
    if (priceCheckMode) {
      playScanSound('ok');
      openPriceCheckModal(found);
      return;
    }
    addItemToCart(found);
    playScanSound('add');
    const expDays = daysUntil(found.expiryDate);
    if (expDays !== null && expDays <= 0) {
      toast(`⚠️ သက်တမ်းကုန်နေပါသည်! ${found.itemName} (${found.expiryDate})`);
    } else if (Number(found.qty) <= 0) {
      toast(`⚠️ လက်ကျန် 0: ${found.itemName} (+1 ထည့်ပြီး)`);
    } else {
      toast(`✅ ထည့်ပြီး: ${found.itemName} (${formatKs(found.sellPrice)})`);
    }
  } else {
    playScanSound('warn');
    const isOwnerMode = uiRoleMode === 'owner';
    if (!isOwnerMode) {
      toast(`⚠️ Barcode (${code}) စာရင်းထဲ မရှိသေးပါ`);
      return;
    }
    // Avoid stacking modal on top of continuous camera scanner
    if (meta.source === 'camera' && meta.continuous) {
      toast(`⚠️ မရှိသေးသော ကုဒ်: ${code} (ကင်မရာပိတ်ပြီး ထည့်နိုင်ပါသည်)`);
      return;
    }
    openQuickAddBarcodeModal(code, { addToCartAfter: !priceCheckMode });
  }
}

function handleInventoryBarcodeScan(code) {
  const bcInp = document.getElementById('i-barcode');
  const existing = findItemByBarcode(store.state.inventory, store.activeBranch, code);
  if (bcInp) bcInp.value = code;
  if (existing) {
    playScanSound('ok');
    openQuickStockInModal(existing);
  } else {
    playScanSound('add');
    toast(`🆕 Barcode အသစ် (${code}) — အမည်နှင့် ဈေးနှုန်းဖြည့်ပါ`);
    const nameInp = document.getElementById('i-name');
    if (nameInp) nameInp.focus();
  }
}

// ============================================================================
// Modals: Price Check, Quick Add Barcode, Quick Stock-In, Password, Split, Receipt, Damage
// ============================================================================
function openPriceCheckModal(item) {
  const d = daysUntil(item.expiryDate);
  const expText = !item.expiryDate
    ? 'မသတ်မှတ်ထားပါ'
    : d <= 0
      ? `<span class="badge badge-expired">သက်တမ်းကုန် (${escapeHtml(item.expiryDate)})</span>`
      : d <= 30
        ? `<span class="badge badge-warn">${d} ရက်ကျန် (${escapeHtml(item.expiryDate)})</span>`
        : `<span class="badge badge-active">${escapeHtml(item.expiryDate)}</span>`;

  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-box" style="text-align:center;">
      <div class="card-title">
        <span>💰 ဈေးနှုန်းနှင့် လက်ကျန် စစ်ဆေးချက်</span>
        <button id="pc-close" class="btn btn-xs btn-outline">✕ ပိတ်မည်</button>
      </div>
      <div style="margin:6px 0;"><span class="prod-brand">${escapeHtml(item.brandName)}</span></div>
      <div style="font-size:18px; font-weight:800; color:#0f172a; margin-bottom:4px;">${escapeHtml(item.itemName)}</div>
      <div style="font-size:12px; color:#64748b; margin-bottom:8px;">${escapeHtml(item.unit.split(' (')[0])}</div>
      <div style="font-size:30px; font-weight:800; color:#047857; background:#ecfdf5; border:1.5px solid #6ee7b7; border-radius:14px; padding:12px; margin:8px 0;">
        ${formatKs(item.sellPrice)}
      </div>
      <div style="display:flex; justify-content:space-around; font-size:12.5px; margin:10px 0; background:#f8fafc; padding:9px; border-radius:10px;">
        <div>လက်ကျန်: <strong style="color:${Number(item.qty) <= 5 ? '#dc2626' : '#047857'};">${item.qty}</strong></div>
        <div>သက်တမ်းကုန်: ${expText}</div>
      </div>
      ${item.barcode ? `<div style="margin:8px 0; padding:6px; border:1px dashed #cbd5e1; border-radius:8px;">${renderBarcodeSVG(item.barcode)}<div style="font-size:11px; font-family:'Courier New',monospace;">${escapeHtml(item.barcode)}</div></div>` : ''}
      <div style="display:flex; gap:8px; margin-top:12px;">
        <button id="pc-add" class="btn btn-primary" style="flex:1;">🛒 ခြင်းတောင်းထဲထည့်မည်</button>
        <button id="pc-ok" class="btn btn-outline">ပိတ်မည်</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  modal.querySelector('#pc-close').onclick = () => modal.remove();
  modal.querySelector('#pc-ok').onclick = () => modal.remove();
  modal.querySelector('#pc-add').onclick = () => {
    addItemToCart(item);
    playScanSound('add');
    toast(`✅ ခြင်းတောင်းထဲ ထည့်ပြီး: ${item.itemName}`);
    modal.remove();
  };
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
}

function openQuickAddBarcodeModal(code, { addToCartAfter = true } = {}) {
  const bId = store.activeBranch;
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-box">
      <div class="card-title">
        <span>🆕 မရှိသေးသော Barcode အသစ်ထည့်ရန်</span>
        <button id="qa-close" class="btn btn-xs btn-outline">✕ ပိတ်မည်</button>
      </div>
      <p style="font-size:12px; color:#64748b; margin-bottom:10px;">
        Barcode <strong style="color:#047857;">${escapeHtml(code)}</strong> သည် စာရင်းထဲ မရှိသေးပါ။ အချက်အလက်ဖြည့်ပြီး ချက်ချင်း သိမ်းဆည်းနိုင်ပါသည်။
      </p>
      <div class="form-grid" style="margin-bottom:10px;">
        <div class="field"><label>Barcode</label><input id="qa-bc" type="text" data-barcode-input="1" value="${escapeHtml(code)}" /></div>
        <div class="field"><label>အုပ်စု</label><select id="qa-cat">${GROCERY_CATEGORIES.map((c) => `<option value="${c}">${c}</option>`).join('')}</select></div>
        <div class="field"><label>ကုန်ပစ္စည်းအမည် *</label><input id="qa-name" placeholder="ဥပမာ - ရေသန့်ဗူးကြီး" /></div>
        <div class="field"><label>တံဆိပ်</label><input id="qa-brand" list="qa-brand-list" placeholder="ရိုးရိုးတံဆိပ်" /><datalist id="qa-brand-list">${store.state.customBrands.map((b) => `<option value="${escapeHtml(b)}">`).join('')}</datalist></div>
        <div class="field"><label>ယူနစ်</label><select id="qa-unit">${GROCERY_UNITS.map((u) => `<option value="${u}">${u}</option>`).join('')}</select></div>
        <div class="field"><label>အရင်းဈေး (Ks)</label><input id="qa-cost" type="number" placeholder="500" /></div>
        <div class="field"><label>ရောင်းဈေး (Ks) *</label><input id="qa-sell" type="number" placeholder="700" /></div>
        <div class="field"><label>အဝင် အရေအတွက်</label><input id="qa-qty" type="number" value="10" /></div>
      </div>
      <div style="display:flex; gap:8px;">
        <button id="qa-save" class="btn btn-primary" style="flex:1;">✅ သိမ်းပြီး ${addToCartAfter ? 'ခြင်းတောင်းထည့်မည်' : 'ပိတ်မည်'}</button>
        <button id="qa-cancel" class="btn btn-outline">မလုပ်တော့ပါ</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  modal.querySelector('#qa-name').focus();
  modal.querySelector('#qa-close').onclick = () => modal.remove();
  modal.querySelector('#qa-cancel').onclick = () => modal.remove();
  modal.querySelector('#qa-save').onclick = () => {
    const bc = normalizeBarcode(modal.querySelector('#qa-bc').value);
    const name = modal.querySelector('#qa-name').value.trim();
    const brand = modal.querySelector('#qa-brand').value.trim() || 'ရိုးရိုးတံဆိပ်';
    const cat = modal.querySelector('#qa-cat').value;
    const unit = modal.querySelector('#qa-unit').value;
    const cost = Number(modal.querySelector('#qa-cost').value || 0);
    const sell = Number(modal.querySelector('#qa-sell').value || 0);
    const qty = Number(modal.querySelector('#qa-qty').value || 0);
    if (!name || sell <= 0) return toast('ကုန်ပစ္စည်းအမည်နှင့် ရောင်းဈေး ထည့်ပါ');

    if (!store.state.customBrands.includes(brand)) store.state.customBrands.unshift(brand);
    const newId = uid('prod');
    const newItem = { branchId: bId, barcode: bc, category: cat, itemName: name, brandName: brand, unit, costPrice: cost, sellPrice: sell, expiryDate: '', qty };
    store.put('inventory', newId, newItem);
    if (qty > 0) {
      store.put('purchases', uid('pur'), { branchId: bId, barcode: bc, date: todayISO(), itemName: name, brandName: brand, unit, qty, costPrice: cost, totalCost: qty * cost });
    }
    const created = store.state.inventory.find((x) => x.id === newId) || { ...newItem, id: newId };
    modal.remove();
    if (addToCartAfter && tab === 'pos') addItemToCart(created);
    playScanSound('add');
    toast(`✅ "${name}" အသစ်သိမ်းဆည်းပြီးပါပြီ`);
  };
}

function openQuickStockInModal(item) {
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-box">
      <div class="card-title">
        <span>📥 အဝင်အရေအတွက် အမြန်တိုးရန်</span>
        <button id="qs-close" class="btn btn-xs btn-outline">✕ ပိတ်မည်</button>
      </div>
      <div style="background:#ecfdf5; border:1px solid #6ee7b7; border-radius:10px; padding:10px; margin-bottom:10px; font-size:12.5px;">
        <strong>${escapeHtml(item.itemName)}</strong> (${escapeHtml(item.brandName)})<br/>
        Barcode: <code>${escapeHtml(item.barcode || '-')}</code> • လက်ရှိလက်ကျန်: <strong>${item.qty}</strong>
      </div>
      <div class="form-grid" style="margin-bottom:10px;">
        <div class="field"><label>ထပ်တိုးမည့် အဝင်အရေအတွက်</label><input id="qs-qty" type="number" value="10" min="1" /></div>
        <div class="field"><label>အရင်းဈေး (Cost Ks)</label><input id="qs-cost" type="number" value="${item.costPrice}" /></div>
        <div class="field"><label>ရောင်းဈေး (Sell Ks)</label><input id="qs-sell" type="number" value="${item.sellPrice}" /></div>
        <div class="field"><label>သက်တမ်းကုန်ရက် (ပြင်လိုလျှင်)</label><input id="qs-exp" type="date" value="${item.expiryDate || ''}" /></div>
      </div>
      <div style="display:flex; gap:8px;">
        <button id="qs-save" class="btn btn-primary" style="flex:1;">✅ လက်ကျန်ပေါင်းထည့်မည်</button>
        <button id="qs-label" class="btn btn-gold">🏷️ စတစ်ကာ</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  modal.querySelector('#qs-qty').focus();
  modal.querySelector('#qs-close').onclick = () => modal.remove();
  modal.querySelector('#qs-label').onclick = () => {
    openLabelPrintModal({ items: [item], businessName: store.profile?.tenant?.businessName || 'Simple Grocery POS', toast });
  };
  modal.querySelector('#qs-save').onclick = () => {
    const addQty = Number(modal.querySelector('#qs-qty').value || 0);
    const cost = Number(modal.querySelector('#qs-cost').value || item.costPrice);
    const sell = Number(modal.querySelector('#qs-sell').value || item.sellPrice);
    const exp = modal.querySelector('#qs-exp').value || '';
    if (addQty <= 0) return toast('အရေအတွက် မှန်ကန်စွာ ထည့်ပါ');
    store.put('inventory', item.id, { ...item, qty: Number(item.qty || 0) + addQty, costPrice: cost, sellPrice: sell, expiryDate: exp });
    store.put('purchases', uid('pur'), { branchId: item.branchId, barcode: item.barcode || '', date: todayISO(), itemName: item.itemName, brandName: item.brandName, unit: item.unit, qty: addQty, costPrice: cost, totalCost: addQty * cost });
    modal.remove();
    playScanSound('add');
    toast(`✅ "${item.itemName}" (+${addQty}) အဝင်စာရင်းသွင်းပြီးပါပြီ`);
  };
}

function openChangePasswordModal() {
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-box">
      <div class="card-title">🔐 Owner စကားဝှက် (Password) ပြောင်းလဲရန်</div>
      <p style="font-size:12px; color:#64748b; margin-bottom:10px;">
        ဆိုင်ပိုင်ရှင် (Owner) စိတ်ကြိုက် စကားဝှက် (အနည်းဆုံး ၄ လုံး) သတ်မှတ်နိုင်ပါသည်။ (မူလ Password မှာ <strong>1234</strong> ဖြစ်ပါသည်)
      </p>
      <div class="field" style="margin-bottom:8px;"><label>လက်ရှိ စကားဝှက်</label><input id="cp-old" type="password" placeholder="1234" /></div>
      <div class="field" style="margin-bottom:8px;"><label>စကားဝှက် အသစ်</label><input id="cp-new" type="text" placeholder="မိမိစိတ်ကြိုက် Password အသစ်" /></div>
      <div class="field" style="margin-bottom:12px;"><label>စကားဝှက် အသစ် ထပ်ရိုက်ပါ</label><input id="cp-confirm" type="text" placeholder="Password အသစ် ထပ်ရိုက်ပါ" /></div>
      <div style="display:flex; gap:8px; margin-bottom:10px;">
        <button id="cp-save" class="btn btn-primary" style="flex:1;">✅ စကားဝှက် ပြောင်းလဲမည်</button>
        <button id="cp-cancel" class="btn btn-outline">ပိတ်မည်</button>
      </div>
      <div style="border-top:1px solid #e2e8f0; padding-top:8px; text-align:center;">
        <button id="cp-reset-owner" class="btn btn-xs btn-outline">🔄 မေ့နေပါက Owner Account ဖြင့် အသစ်ပြန်သတ်မှတ်မည်</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  document.getElementById('cp-cancel').onclick = () => modal.remove();
  document.getElementById('cp-save').onclick = () => {
    const oldVal = document.getElementById('cp-old').value.trim();
    const newVal = document.getElementById('cp-new').value.trim();
    const confVal = document.getElementById('cp-confirm').value.trim();
    if (oldVal !== String(store.state.ownerPin || '1234')) return toast('❌ လက်ရှိ စကားဝှက် မှားယွင်းနေပါသည်');
    if (newVal.length < 4) return toast('စကားဝှက်အသစ် အနည်းဆုံး ၄ လုံး ထည့်ပါ');
    if (newVal !== confVal) return toast('စကားဝှက်အသစ် နှစ်ခု မတူညီပါ');
    store.updateOwnerPassword(newVal);
    modal.remove();
    toast(`✅ Owner စကားဝှက်အသစ် (${newVal}) သို့ ပြောင်းလဲပြီးပါပြီ`);
  };
  document.getElementById('cp-reset-owner').onclick = () => {
    const newVal = document.getElementById('cp-new').value.trim();
    if (newVal.length < 4) return toast('အပေါ်ရှိ "စကားဝှက် အသစ်" အကွက်တွင် အနည်းဆုံး ၄ လုံး အရင်ရိုက်ပါ');
    if (!confirm(`Owner Account (${profile.email}) ဖြင့် စကားဝှက်ကို "${newVal}" သို့ ပြောင်းမည်လား?`)) return;
    store.updateOwnerPassword(newVal);
    modal.remove();
    toast(`✅ Owner စကားဝှက်ကို "${newVal}" သို့ ပြောင်းလဲပြီးပါပြီ`);
  };
}

function requireOwnerPassword(actionTitle, onSuccess) {
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-box">
      <div class="card-title">🔐 Owner Password အတည်ပြုပါ</div>
      <p style="font-size:12px; color:#64748b; margin-bottom:10px;">
        <strong>${escapeHtml(actionTitle)}</strong> ပြုလုပ်ရန် ဆိုင်ပိုင်ရှင် စကားဝှက် ထည့်သွင်းပါ။
      </p>
      <div class="field" style="margin-bottom:12px;"><label>Owner Password</label><input id="pin-verify-inp" type="password" placeholder="Password ရိုက်ပါ" /></div>
      <div style="display:flex; gap:8px;">
        <button id="pin-ok" class="btn btn-primary" style="flex:1;">အတည်ပြုမည်</button>
        <button id="pin-cancel" class="btn btn-outline">မလုပ်တော့ပါ</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  const inp = document.getElementById('pin-verify-inp');
  inp.focus();
  document.getElementById('pin-cancel').onclick = () => modal.remove();
  const submit = () => {
    if (inp.value.trim() === String(store.state.ownerPin || '1234')) {
      modal.remove();
      onSuccess();
    } else {
      playScanSound('error');
      toast('❌ Owner Password မှားယွင်းနေပါသည်');
      inp.value = '';
      inp.focus();
    }
  };
  document.getElementById('pin-ok').onclick = submit;
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
}

// Pack Split Modal with separate retail barcode support
function openPackSplitModal(invItem) {
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  const isViss = invItem.unit.includes('ပိဿာ') || invItem.unit.includes('ကီလို');
  const defaultPieces = invItem.unit.includes('ဒါဇင်') ? 12 : isViss ? 10 : 30;

  modal.innerHTML = `
    <div class="modal-box">
      <div class="card-title">📦 ဖာ / ပိဿာ / ဒါဇင် ခွဲရောင်းရန် (Pack Split)</div>
      <p style="font-size:13px; margin-bottom:10px;">
        <strong>${escapeHtml(invItem.itemName)} (${escapeHtml(invItem.brandName)})</strong><br/>
        လက်ရှိယူနစ်: ${escapeHtml(invItem.unit.split(' (')[0])} (လက်ကျန်: <strong>${invItem.qty}</strong>)
      </p>
      <div class="form-grid" style="margin-bottom:10px;">
        <div class="field"><label>ခွဲထုတ်မည့် အရေအတွက် (ဖာ/ပိဿာ/ဒါဇင်)</label><input id="sp-bags" type="number" value="1" min="1" max="${invItem.qty}" /></div>
        <div class="field"><label>၁ ဖာ/ပိဿာတွင် ပါဝင်သည့် အရေအတွက်</label><input id="sp-mult" type="number" value="${defaultPieces}" min="2" /></div>
        <div class="field">
          <label>ပြောင်းလဲမည့် လက်လီယူနစ်အသေး</label>
          <select id="sp-target">
            <option value="${UNIT_RETAIL}">၁ ထုပ် / ၁ ဗူး / ၁ ချောင်း (အသေးဆုံးလက်လီ)</option>
            <option value="${UNIT_100G}" ${isViss ? 'selected' : ''}>၁၀ ကျပ်သား / ၁၀၀ ဂရမ် (ခွဲရောင်းအထုပ်)</option>
          </select>
        </div>
        <div class="field"><label>လက်လီ တစ်ခုချင်း ရောင်းဈေး (Ks)</label><input id="sp-sell" type="number" placeholder="အလိုအလျောက် တွက်ပေးပါမည်" /></div>
      </div>
      <div class="field" style="margin-bottom:12px;">
        <label>လက်လီ Barcode (သီးခြားထားလိုပါက — မထည့်လည်းရပါ)</label>
        <div class="input-with-btn">
          <input id="sp-bc" type="text" data-barcode-input="1" placeholder="လက်လီ Barcode ဖတ်ရန် သို့မဟုတ် ကုဒ်ထုတ်ရန်" />
          <button type="button" id="sp-gen" class="btn btn-xs btn-gold">⚡ ကုဒ်ထုတ်</button>
        </div>
      </div>
      <div style="display:flex; gap:8px;">
        <button id="sp-confirm" class="btn btn-primary" style="flex:1;">✅ ခွဲထုတ်မည်</button>
        <button id="sp-cancel" class="btn btn-outline">ပိတ်မည်</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  modal.querySelector('#sp-gen').onclick = () => {
    modal.querySelector('#sp-bc').value = generateInternalBarcode(store.state.inventory);
  };
  modal.querySelector('#sp-cancel').onclick = () => modal.remove();
  modal.querySelector('#sp-confirm').onclick = () => {
    const splitQty = Number(modal.querySelector('#sp-bags').value || 0);
    const mult = Number(modal.querySelector('#sp-mult').value || 0);
    if (splitQty <= 0 || splitQty > Number(invItem.qty) || mult < 2) return toast('အရေအတွက် မှန်ကန်စွာ ထည့်ပါ');
    const targetUnit = modal.querySelector('#sp-target').value;
    const retailBc = normalizeBarcode(modal.querySelector('#sp-bc').value);
    const unitCost = Math.round(Number(invItem.costPrice || 0) / mult);
    const customSell = Number(modal.querySelector('#sp-sell').value || 0);
    const defaultSell = customSell > 0 ? customSell : Math.round((Number(invItem.sellPrice || 0) / mult) / 50) * 50;
    const addedUnits = splitQty * mult;

    store.put('inventory', invItem.id, { ...invItem, qty: Number(invItem.qty) - splitQty });
    const existingSmall = store.state.inventory.find((x) => x.branchId === invItem.branchId && x.itemName === invItem.itemName && x.brandName === invItem.brandName && x.unit === targetUnit);
    if (existingSmall) {
      store.put('inventory', existingSmall.id, {
        ...existingSmall,
        barcode: retailBc || existingSmall.barcode || '',
        qty: Number(existingSmall.qty || 0) + addedUnits,
        costPrice: unitCost,
        sellPrice: customSell > 0 ? customSell : existingSmall.sellPrice
      });
    } else {
      store.put('inventory', uid('prod'), {
        branchId: invItem.branchId,
        barcode: retailBc,
        category: invItem.category || 'မုန့်နှင့် အချိုရည်',
        itemName: invItem.itemName,
        brandName: invItem.brandName,
        unit: targetUnit,
        costPrice: unitCost,
        sellPrice: defaultSell,
        expiryDate: invItem.expiryDate || '',
        qty: addedUnits
      });
    }
    modal.remove();
    toast(`${splitQty} ယူနစ်ကို လက်လီ ${addedUnits} ခု သို့ ခွဲပြီးပါပြီ`);
  };
}

function openReceiptModal(voucher) {
  const bizName = store.profile?.tenant?.businessName || 'Simple Grocery POS';
  const br = store.getBranches().find((b) => b.branchId === voucher.branchId) || {};
  const brName = br.name || voucher.branchId;
  const brPhone = br.phone || '';
  const plainText = buildReceiptPlainText(bizName, brName, brPhone, voucher);

  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-box">
      <div class="card-title">
        <span>🧾 ဘောင်ချာထုတ်ရန် (Receipt Print)</span>
        <button id="rc-close" class="btn btn-xs btn-outline">✕ ပိတ်မည်</button>
      </div>
      <div id="printable-receipt" class="receipt-paper">
        <div style="text-align:center; font-weight:bold; font-size:15px;">${escapeHtml(bizName)}</div>
        <div style="text-align:center; font-size:12px;">${escapeHtml(brName)} ${brPhone ? `• ${escapeHtml(brPhone)}` : ''}</div>
        <div style="border-top:1px dashed #000; margin:6px 0;"></div>
        <div>ဘောင်ချာ: <strong>${escapeHtml(voucher.voucherNo)}</strong></div>
        <div>ရက်စွဲ: ${escapeHtml(voucher.date)} ${escapeHtml(voucher.time || '')}</div>
        <div>ဝယ်သူ: ${escapeHtml(voucher.customerName)} (${escapeHtml(voucher.paymentMethod)})</div>
        ${voucher.note ? `<div>မှတ်ချက်: <strong>${escapeHtml(voucher.note)}</strong></div>` : ''}
        <div style="border-top:1px dashed #000; margin:6px 0;"></div>
        ${(voucher.items || []).map((it) => `
          <div style="margin-bottom:4px;">
            <div><strong>${escapeHtml(it.itemName)}</strong> (${escapeHtml(it.brandName)})</div>
            <div style="display:flex; justify-content:space-between;"><span>${formatKs(it.sellPrice)} × ${it.qty}</span><span>${formatKs(it.sellPrice * it.qty)}</span></div>
          </div>
        `).join('')}
        <div style="border-top:1px dashed #000; margin:6px 0;"></div>
        ${Number(voucher.discount || 0) > 0 ? `<div style="display:flex; justify-content:space-between;"><span>လျှော့ဈေး:</span><span>-${formatKs(voucher.discount)}</span></div>` : ''}
        <div style="display:flex; justify-content:space-between; font-size:14px; font-weight:bold;"><span>စုစုပေါင်း:</span><span>${formatKs(voucher.totalAmount)}</span></div>
        ${Number(voucher.receivedAmount || 0) > 0 ? `<div style="display:flex; justify-content:space-between;"><span>ပေးငွေ:</span><span>${formatKs(voucher.receivedAmount)}</span></div><div style="display:flex; justify-content:space-between;"><span>ပြန်အမ်းငွေ:</span><span>${formatKs(Math.max(0, Number(voucher.receivedAmount) - Number(voucher.totalAmount)))}</span></div>` : ''}
        <div style="border-top:1px dashed #000; margin:6px 0;"></div>
        <div style="text-align:center;">ဝယ်ယူအားပေးမှု ကျေးဇူးတင်ပါသည်</div>
      </div>
      <div style="display:grid; grid-template-columns:1fr; gap:8px; margin-top:12px;">
        <button id="btn-bt-print" class="btn btn-primary btn-block">🔵 Bluetooth Printer ဖြင့် တိုက်ရိုက်ထုတ်မည်</button>
        <button id="btn-sys-print" class="btn btn-gold btn-block">🖨️ Wi-Fi / USB / Android Printer ဖြင့် ထုတ်မည်</button>
        <button id="btn-share-rc" class="btn btn-outline btn-block">📲 Viber / Messenger သို့ ဘောင်ချာပို့မည်</button>
      </div>
      <div class="cam-hint">
        💡 Myanmar စာလုံး အတိအကျ လှပစွာ ထွက်စေရန် Printer Firmware တွင် မြန်မာ Font မပါပါက <strong>Wi-Fi / USB / Android Printer</strong> ခလုတ်ကို အသုံးပြုပါ။
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  document.getElementById('rc-close').onclick = () => modal.remove();
  document.getElementById('btn-bt-print').onclick = async () => {
    try { await printEscPosBluetooth(plainText); toast('Bluetooth Printer ဖြင့် ထုတ်ပြီးပါပြီ'); } catch (e) { toast(e.message); }
  };
  document.getElementById('btn-sys-print').onclick = () => window.print();
  document.getElementById('btn-share-rc').onclick = async () => {
    if (Capacitor.isNativePlatform()) {
      await Share.share({ title: voucher.voucherNo, text: plainText, dialogTitle: 'ဘောင်ချာ ပေးပို့ရန်' });
    } else if (navigator.share) {
      await navigator.share({ title: voucher.voucherNo, text: plainText });
    } else {
      await navigator.clipboard.writeText(plainText);
      toast('ဘောင်ချာစာသား Copy ကူးပြီးပါပြီ');
    }
  };
}

// ============================================================================
// Session & Root Render
// ============================================================================
async function startSession(p) {
  loginErrMsg = '';
  profile = p;
  uiRoleMode = (p.role === 'staff' || p.role === 'manager') ? 'cashier' : 'owner';
  if (p.role === 'founder') tenants = await fetchTenants();
  if (store) store.unsubs.forEach((u) => u());
  store = new GroceryStore(p, handleStoreUpdate);
  render();
}

function render() {
  applyDeviceLayoutMode();

  // 1. Login Screen
  if (!profile) {
    root.innerHTML = `
      <div class="login-wrap"><div class="login-card">
        <div class="brand-badge">🛒</div>
        <h1>Simple Grocery POS</h1>
        <p>မြန်မာကုန်စုံဆိုင်နှင့် မီနီမတ် Barcode POS စနစ်</p>
        ${loginErrMsg ? `<div style="background:#fee2e2; color:#991b1b; padding:10px; border-radius:10px; font-size:12px; margin-bottom:12px; text-align:left;"><strong>Google Login:</strong> ${escapeHtml(loginErrMsg)}</div>` : ''}
        <button id="btn-g" class="btn btn-primary btn-block" style="padding:13px;">🔐 Google Account ဖြင့် ဝင်ရောက်မည်</button>
        <div style="margin:13px 0; font-size:12px; color:#94a3b8;">— သို့မဟုတ် Email ဖြင့် တိုက်ရိုက်ဝင်ရန် —</div>
        <div style="display:flex; gap:7px; margin-bottom:14px;">
          <input id="off-email" type="email" value="${FOUNDER_EMAIL}" placeholder="example@gmail.com" style="flex:1; padding:10px; border:1.5px solid #e2e8f0; border-radius:10px; min-width:0;" />
          <button id="btn-off" class="btn btn-outline">ဝင်မည်</button>
        </div>
        <button id="btn-login-guide" class="btn btn-sm btn-outline btn-block">📞 ဆက်သွယ်ရန် / သက်တမ်းတိုး &amp; လမ်းညွှန်စာအုပ်</button>
      </div></div>`;
    document.getElementById('btn-login-guide').onclick = () => openQuickGuideModal(toast);
    document.getElementById('btn-g').onclick = async () => {
      try {
        if (!isFirebaseConfigured) {
          const u = { email: FOUNDER_EMAIL, displayName: 'Founder (Local Mode)' };
          localStorage.setItem(SESSION_KEY, JSON.stringify(u));
          return startSession(await resolveProfile(u));
        }
        let fbUser;
        if (Capacitor.isNativePlatform()) {
          initNativeGoogleAuth();
          const g = await GoogleAuth.signIn();
          const idToken = g?.authentication?.idToken;
          if (!idToken) throw new Error('Google ID Token မရရှိပါ');
          fbUser = (await signInWithCredential(auth, GoogleAuthProvider.credential(idToken))).user;
        } else {
          fbUser = (await signInWithPopup(auth, new GoogleAuthProvider())).user;
        }
        localStorage.setItem(SESSION_KEY, JSON.stringify({ email: fbUser.email, displayName: fbUser.displayName }));
        startSession(await resolveProfile(fbUser));
      } catch (e) {
        loginErrMsg = (e && (e.message || e.error || JSON.stringify(e))) || 'Error';
        render();
      }
    };
    document.getElementById('btn-off').onclick = async () => {
      const email = document.getElementById('off-email').value.trim().toLowerCase();
      if (!email) return toast('Email ထည့်ပါ');
      const u = { email, displayName: email.split('@')[0] };
      localStorage.setItem(SESSION_KEY, JSON.stringify(u));
      startSession(await resolveProfile(u));
    };
    return;
  }

  // 2. Founder Console (only visible to FOUNDER_EMAIL; never in User Guide)
  if (profile.role === 'founder' && !previewPOS) {
    root.innerHTML = `
      <div class="topbar">
        <div class="topbar-title"><h2>👑 Simple Grocery POS — Founder Panel</h2></div>
        <div class="topbar-actions">
          <button id="go-pos" class="btn btn-gold btn-sm">🛒 POS စနစ် ဖွင့်ကြည့်ရန်</button>
          <button id="out-btn" class="btn btn-outline btn-sm">ထွက်မည်</button>
        </div>
      </div>
      <div class="container">
        <div class="card">
          <div class="card-title">➕ ကုန်စုံဆိုင်ပိုင်ရှင်အကောင့် (Tenant) အသစ်ဖွင့်ပေးရန်</div>
          <div class="form-grid">
            <div class="field"><label>ကုန်စုံဆိုင်အမည်</label><input id="t-biz" placeholder="ရွှေစင် ကုန်စုံဆိုင်" /></div>
            <div class="field"><label>ဆိုင်ပိုင်ရှင် Gmail</label><input id="t-mail" type="email" placeholder="owner@gmail.com" /></div>
            <div class="field"><label>သက်တမ်း</label><select id="t-days"><option value="30">၃၀ ရက် (၁ လ Free)</option><option value="365">၃၆၅ ရက် (၁ နှစ်)</option></select></div>
            <div class="field" style="display:flex; align-items:flex-end;"><button id="t-add" class="btn btn-primary btn-block">အကောင့်ဖွင့်ပေးမည်</button></div>
          </div>
        </div>
        <div class="card">
          <div class="card-title">📋 ဆိုင်ပိုင်ရှင်များစာရင်း (${tenants.length} ဆိုင်)</div>
          <div class="table-wrap"><table>
            <thead><tr><th>ဆိုင်အမည်</th><th>Gmail</th><th>အခြေအနေ</th><th>သက်တမ်းကုန်ရက်</th><th>စီမံရန်</th></tr></thead>
            <tbody>
              ${tenants.map((t) => `<tr>
                <td><strong>${escapeHtml(t.businessName)}</strong></td><td>${escapeHtml(t.ownerEmail)}</td>
                <td><span class="badge ${t.planStatus === 'active' ? 'badge-active' : 'badge-expired'}">${escapeHtml(t.planStatus.toUpperCase())}</span></td>
                <td>${escapeHtml(t.expireDate)}</td>
                <td style="display:flex; gap:6px;">
                  <button class="btn btn-sm btn-outline" data-tog="${escapeHtml(t.tenantId)}" data-st="${escapeHtml(t.planStatus)}">${t.planStatus === 'active' ? 'ပိတ်မည်' : 'ပြန်ဖွင့်မည်'}</button>
                  <button class="btn btn-sm btn-primary" data-ext="${escapeHtml(t.tenantId)}" data-ex="${escapeHtml(t.expireDate)}">+၃၀ ရက်</button>
                </td>
              </tr>`).join('')}
            </tbody>
          </table></div>
        </div>
      </div>`;
    document.getElementById('go-pos').onclick = () => { previewPOS = true; render(); };
    document.getElementById('out-btn').onclick = async () => { localStorage.removeItem(SESSION_KEY); if (auth) await signOut(auth); profile = null; render(); };
    document.getElementById('t-add').onclick = () => {
      const b = document.getElementById('t-biz').value.trim(), m = document.getElementById('t-mail').value.trim().toLowerCase(), d = Number(document.getElementById('t-days').value);
      if (!b || !m) return toast('ဆိုင်အမည်နှင့် Gmail ဖြည့်ပါ');
      const tid = `tenant_${m.replace(/[^a-z0-9]/g, '_')}`;
      const exp = new Date(); exp.setDate(exp.getDate() + d);
      const tObj = { tenantId: tid, businessName: b, ownerEmail: m, planStatus: 'active', expireDate: exp.toISOString().slice(0, 10) };
      tenants = [tObj, ...tenants.filter((x) => x.tenantId !== tid)];
      localStorage.setItem(TENANTS_KEY, JSON.stringify(tenants));
      if (isFirebaseConfigured && db && navigator.onLine) {
        setDoc(doc(db, 'tenants', tid), tObj).catch(() => {});
        setDoc(doc(db, 'users', m), { email: m, role: 'owner', tenantId: tid, assignedBranchId: 'all_shops' }).catch(() => {});
      }
      toast('ဆိုင်ပိုင်ရှင်အကောင့် ဖွင့်ပြီးပါပြီ'); render();
    };
    root.querySelectorAll('[data-tog]').forEach((btn) => btn.onclick = () => {
      const next = btn.dataset.st === 'active' ? 'expired' : 'active';
      tenants = tenants.map((t) => t.tenantId === btn.dataset.tog ? { ...t, planStatus: next } : t);
      localStorage.setItem(TENANTS_KEY, JSON.stringify(tenants));
      if (isFirebaseConfigured && db && navigator.onLine) setDoc(doc(db, 'tenants', btn.dataset.tog), { planStatus: next }, { merge: true }).catch(() => {});
      render();
    });
    root.querySelectorAll('[data-ext]').forEach((btn) => btn.onclick = () => {
      const dt = new Date(btn.dataset.ex || todayISO()); dt.setDate(dt.getDate() + 30);
      const ne = dt.toISOString().slice(0, 10);
      tenants = tenants.map((t) => t.tenantId === btn.dataset.ext ? { ...t, planStatus: 'active', expireDate: ne } : t);
      localStorage.setItem(TENANTS_KEY, JSON.stringify(tenants));
      if (isFirebaseConfigured && db && navigator.onLine) setDoc(doc(db, 'tenants', btn.dataset.ext), { planStatus: 'active', expireDate: ne }, { merge: true }).catch(() => {});
      render();
    });
    return;
  }

  // 3. Expired Subscription Screen — shows Renewal Contact Card directly
  if (profile.tenant?.planStatus === 'expired') {
    root.innerHTML = `
      <div class="login-wrap">
        <div class="login-card" style="text-align:left; max-width:480px;">
          <h1 style="text-align:center;">⏳ သက်တမ်းကုန်ဆုံးပါပြီ</h1>
          <p style="text-align:center;">ဆက်လက်အသုံးပြုရန် အောက်ပါဖုန်း / Viber မှတစ်ဆင့် သက်တမ်းတိုးပေးပါရန်။</p>
          ${renderContactCardHTML('📞 သက်တမ်းတိုး ဆက်သွယ်ရန်')}
          <button id="exp-out" class="btn btn-primary btn-block">ထွက်မည်</button>
        </div>
      </div>`;
    bindGuideEvents(root, toast);
    document.getElementById('exp-out').onclick = () => { localStorage.removeItem(SESSION_KEY); profile = null; render(); };
    return;
  }

  // 4. Main POS App (Owner Mode & Cashier Mode)
  const isOwnerMode = uiRoleMode === 'owner';
  const branches = store.getBranches();
  if (store.activeBranch !== 'all_shops' && !branches.some((b) => b.branchId === store.activeBranch)) {
    store.activeBranch = branches[0]?.branchId || 'shop_1';
  }
  const activeB = store.activeBranch;
  const sum = store.getSummary(rStart, rEnd);
  const kpi = sum[activeB] || { sales: 0, netProfit: 0, stockQty: 0, receivables: 0 };
  const expCount = store.getExpiringCount(activeB);
  const pendingCount = store.getPendingQueue().length;

  root.innerHTML = `
    <div class="topbar">
      <div class="topbar-title">
        <h2>🛒 Simple Grocery POS</h2>
        <span class="sync-pill ${navigator.onLine ? '' : 'offline'}">${navigator.onLine ? (pendingCount > 0 ? `● Syncing (${pendingCount})` : '● Sync') : `● Offline${pendingCount > 0 ? ` (${pendingCount})` : ''}`}</span>
      </div>
      <div class="topbar-actions">
        <button id="btn-device-mode" class="btn btn-xs btn-outline">
          ${deviceLayoutMode === 'tablet' ? '📟 Tablet Mode' : '📱 Phone Mode'}
        </button>
        <button id="btn-role-switch" class="btn btn-xs ${isOwnerMode ? 'btn-gold' : 'btn-outline'}">
          ${isOwnerMode ? '👔 Owner Mode' : '🧑‍💻 Cashier Mode'}
        </button>
        ${isOwnerMode ? `<button id="btn-top-pass" class="btn btn-outline btn-xs">🔐 Password</button>` : ''}
        ${profile.role === 'founder' ? `<button id="bk-f" class="btn btn-gold btn-xs">👑 Founder</button>` : ''}
        ${isOwnerMode ? `<button id="ex-btn" class="btn btn-gold btn-xs">📊 Excel</button>` : ''}
        <button id="lo-btn" class="btn btn-outline btn-xs">ထွက်မည်</button>
      </div>
    </div>

    <div class="branch-bar">
      ${branches.map((b) => `<button class="branch-chip ${activeB === b.branchId ? 'active' : ''}" data-br="${escapeHtml(b.branchId)}">🏪 ${escapeHtml(b.name)}</button>`).join('')}
      ${isOwnerMode ? `<button class="branch-chip consolidated ${activeB === 'all_shops' ? 'active' : ''}" data-br="all_shops">📈 ပေါင်းချုပ် (${branches.length})</button>` : ''}
      ${isOwnerMode ? `<button id="btn-quick-add-branch" class="btn btn-xs btn-outline">➕ ဆိုင်ထပ်တိုးရန်</button>` : ''}
    </div>

    <div class="nav-tabs">
      <button class="nav-tab ${tab === 'pos' ? 'active' : ''}" data-tb="pos">🧾 POS အရောင်း</button>
      <button class="nav-tab ${tab === 'inv' ? 'active' : ''}" data-tb="inv">🛒 ကုန်ပစ္စည်း &amp; အဝင်</button>
      <button class="nav-tab ${tab === 'dmg' ? 'active' : ''}" data-tb="dmg">⚠️ ပျက်စီး / သက်တမ်းကုန်</button>
      <button class="nav-tab ${tab === 'trf' ? 'active' : ''}" data-tb="trf">🚚 ဆိုင်ခွဲလွှဲပြောင်း</button>
      <button class="nav-tab ${tab === 'fin' ? 'active' : ''}" data-tb="fin">💸 စရိတ် &amp; အကြွေး</button>
      ${isOwnerMode ? `<button class="nav-tab ${tab === 'rep' ? 'active' : ''}" data-tb="rep">📊 ပေါင်းချုပ် Report</button>` : ''}
      ${isOwnerMode ? `<button class="nav-tab ${tab === 'set' ? 'active' : ''}" data-tb="set">⚙️ ဆိုင်ခွဲ &amp; Password</button>` : ''}
      <button class="nav-tab ${tab === 'guide' ? 'active' : ''}" data-tb="guide">📖 လမ်းညွှန် &amp; ဆက်သွယ်</button>
    </div>

    <div class="container">
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">${escapeHtml(store.getBranchName(activeB))} ရောင်းရငွေ</div><div class="kpi-val">${formatKs(kpi.sales)}</div></div>
        ${isOwnerMode ? `<div class="kpi-card gold"><div class="kpi-label">အသားတင်အမြတ်</div><div class="kpi-val" style="color:#047857;">${formatKs(kpi.netProfit)}</div></div>` : ''}
        <div class="kpi-card"><div class="kpi-label">လက်ကျန်ပစ္စည်း</div><div class="kpi-val">${kpi.stockQty.toLocaleString()}</div></div>
        <div class="kpi-card danger"><div class="kpi-label">အကြွေးရရန်ကျန်</div><div class="kpi-val" style="color:#dc2626;">${formatKs(kpi.receivables)}</div></div>
        <div class="kpi-card blue" id="kpi-exp-card" style="cursor:pointer;" title="သက်တမ်းကုန်/နီး ပစ္စည်းများ ကြည့်ရန်"><div class="kpi-label">သက်တမ်းကုန်/နီး (≤၃၀ ရက်)</div><div class="kpi-val" style="color:${expCount > 0 ? '#c2410c' : '#0369a1'};">${expCount} မျိုး</div></div>
      </div>
      <div id="body-area"></div>
    </div>`;

  document.getElementById('kpi-exp-card').onclick = () => {
    invFilterMode = 'EXP';
    tab = 'inv';
    render();
  };

  document.getElementById('btn-device-mode').onclick = () => {
    deviceLayoutMode = deviceLayoutMode === 'tablet' ? 'phone' : 'tablet';
    applyDeviceLayoutMode();
    toast(deviceLayoutMode === 'tablet' ? '📟 Tablet Mode သို့ ပြောင်းပြီးပါပြီ' : '📱 Phone Mode သို့ ပြောင်းပြီးပါပြီ');
    render();
  };

  document.getElementById('btn-role-switch').onclick = () => {
    if (uiRoleMode === 'owner') {
      uiRoleMode = 'cashier';
      if (tab === 'rep' || tab === 'set') tab = 'pos';
      if (store.activeBranch === 'all_shops') store.activeBranch = branches[0]?.branchId || 'shop_1';
      toast('🧑‍💻 Cashier Mode သို့ ပြောင်းလိုက်ပါပြီ');
      render();
    } else {
      requireOwnerPassword('Owner Mode သို့ ပြန်ဝင်ခြင်း', () => {
        uiRoleMode = 'owner';
        toast('👔 Owner Mode ဖွင့်ပြီးပါပြီ');
        render();
      });
    }
  };

  if (document.getElementById('btn-top-pass')) document.getElementById('btn-top-pass').onclick = openChangePasswordModal;
  if (document.getElementById('btn-quick-add-branch')) document.getElementById('btn-quick-add-branch').onclick = () => { tab = 'set'; render(); };
  if (document.getElementById('bk-f')) document.getElementById('bk-f').onclick = () => { previewPOS = false; render(); };
  document.getElementById('lo-btn').onclick = async () => {
    await stopActiveCameraScanner();
    localStorage.removeItem(SESSION_KEY);
    if (auth) await signOut(auth);
    profile = null;
    render();
  };
  if (document.getElementById('ex-btn')) document.getElementById('ex-btn').onclick = async () => { await exportExcel(store, rStart, rEnd); toast('Excel ဖိုင် ထုတ်ပြီးပါပြီ'); };

  root.querySelectorAll('[data-br]').forEach((b) => b.onclick = async () => {
    await stopActiveCameraScanner();
    store.activeBranch = b.dataset.br;
    store.state.cart = [];
    if (b.dataset.br === 'all_shops' && (tab === 'pos' || tab === 'trf')) tab = isOwnerMode ? 'rep' : 'inv';
    render();
  });
  root.querySelectorAll('[data-tb]').forEach((b) => b.onclick = async () => {
    await stopActiveCameraScanner();
    tab = b.dataset.tb;
    render();
  });

  const area = document.getElementById('body-area');
  if (tab === 'pos') renderPOS(area);
  else if (tab === 'inv') renderInv(area);
  else if (tab === 'dmg') renderDamages(area);
  else if (tab === 'trf') renderTrf(area);
  else if (tab === 'fin') renderFin(area);
  else if (tab === 'rep') renderRep(area);
  else if (tab === 'set') renderSettings(area);
  else if (tab === 'guide') {
    area.innerHTML = renderGuideBookHTML('');
    bindGuideEvents(area, toast);
  }
}

// ============================================================================
// Tab 1: POS Counter Billing (Hardware + Camera Scan + Price Check + Zero Keyboard Bug)
// ============================================================================
function renderPOS(el) {
  if (store.activeBranch === 'all_shops') {
    el.innerHTML = `<div class="card">အရောင်းဖွင့်ရန် အပေါ်ဘားမှ ဆိုင်ခွဲတစ်ခုခုကို ရွေးချယ်ပါ။</div>`;
    return;
  }

  const speedLabel = { fast: 'Fast', auto: 'Auto', slow: 'Slow BT' }[loadScanPrefs().speedMode] || 'Auto';

  el.innerHTML = `
    <div class="grid-2">
      <div class="card">
        <div class="card-title">
          <span>🛒 ကုန်စုံပစ္စည်း ရွေးချယ်ရန်</span>
          ${store.state.heldOrders.length > 0 ? `<button id="btn-resume-hold" class="btn btn-xs btn-outline">⏸️ ဆိုင်းထားစာရင်း (${store.state.heldOrders.length})</button>` : ''}
        </div>

        <div class="scan-toolbar">
          <button id="btn-pos-cam" class="btn btn-xs btn-primary">📷 Scan</button>
          <button id="btn-price-check" class="btn btn-xs ${priceCheckMode ? 'pricecheck-on' : 'btn-outline'}">${priceCheckMode ? '💰 ဈေးစစ် Mode: ON' : '💰 ဈေးစစ် Mode'}</button>
          <button id="btn-scan-test" class="btn btn-xs btn-outline">⚙️ Scanner စမ်းသပ်</button>
          <span class="scan-status ${priceCheckMode ? 'warn' : ''}">${priceCheckMode ? '● Price Check ON' : `● Scanner Ready (${speedLabel})`}</span>
        </div>

        <div id="pos-cat-bar" class="cat-bar">
          <button class="cat-chip ${selectedCat === 'ALL' ? 'active' : ''}" data-cat="ALL">အားလုံး</button>
          ${GROCERY_CATEGORIES.map((c) => `<button class="cat-chip ${selectedCat === c ? 'active' : ''}" data-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join('')}
        </div>

        <div class="field" style="margin-bottom:10px;">
          <input id="q-prod" type="text" data-scan-search="1" autocomplete="off" placeholder="🔍 အမည်၊ တံဆိပ် သို့မဟုတ် Barcode ရိုက်ရှာ/Scan ဖတ်ပါ..." value="${escapeHtml(qProd)}" />
        </div>
        <div id="pos-prod-grid" class="prod-grid"></div>
      </div>
      <div class="card" id="pos-cart-panel"></div>
    </div>

    <div id="phone-float-cart" class="phone-float-bar" style="display:none;"></div>

    <div class="card">
      <div class="card-title">🕒 အရောင်းဘောင်ချာ မှတ်တမ်းများ</div>
      <div class="table-wrap"><table>
        <thead><tr><th>ဘောင်ချာ</th><th>ရက်စွဲ</th><th>ဝယ်သူ</th><th>ပေးချေမှု</th><th class="num">စုစုပေါင်း</th><th>လုပ်ဆောင်ချက်</th></tr></thead>
        <tbody>
          ${store.state.sales.filter((s) => s.branchId === store.activeBranch).slice(0, 20).map((s) => `
            <tr>
              <td><strong>${escapeHtml(s.voucherNo)}</strong></td>
              <td>${escapeHtml(s.date)}</td>
              <td>${escapeHtml(s.customerName)}</td>
              <td><span class="badge ${s.paymentMethod === 'Credit' ? 'badge-credit' : 'badge-active'}">${escapeHtml(s.paymentMethod)}</span></td>
              <td class="num"><strong>${formatKs(s.totalAmount)}</strong></td>
              <td style="display:flex; gap:5px;">
                <button class="btn btn-xs btn-primary" data-print-sale="${escapeHtml(s.id)}">🖨️ ဘောင်ချာ</button>
                <button class="btn btn-xs btn-danger" data-del-sale="${escapeHtml(s.id)}">ဖျက်မည်</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table></div>
    </div>
  `;

  function updateProductGridOnly() {
    const gridEl = document.getElementById('pos-prod-grid');
    if (!gridEl) return;
    const term = normalizeBarcode(qProd).toLowerCase();
    const rawTerm = qProd.trim().toLowerCase();
    const items = store.state.inventory.filter((i) => {
      if (i.branchId !== store.activeBranch) return false;
      if (selectedCat !== 'ALL' && (i.category || '') !== selectedCat) return false;
      const hay = `${i.itemName} ${i.brandName} ${i.category || ''} ${i.unit} ${i.barcode || ''}`.toLowerCase();
      return !rawTerm || hay.includes(rawTerm) || hay.includes(term);
    });

    gridEl.innerHTML = items.length === 0
      ? `<p style="color:#64748b; font-size:13px;">ရှာဖွေသော ကုန်ပစ္စည်း မတွေ့ပါ</p>`
      : items.map((i) => {
        const isSplittable = i.unit.includes('ဖာ') || i.unit.includes('ဒါဇင်') || i.unit.includes('ပိဿာ') || i.unit.includes('ကီလို') || i.unit.includes('စည်း');
        const expDays = daysUntil(i.expiryDate);
        const expClass = expDays !== null && expDays <= 30 ? 'exp-warn' : '';
        const lowClass = Number(i.qty) <= 5 ? 'low-stock' : '';
        return `
          <div class="prod-item ${lowClass} ${expClass}" data-add="${escapeHtml(i.id)}">
            <div>
              <span class="prod-brand">${escapeHtml(i.brandName)}</span>
              <div class="prod-name">${escapeHtml(i.itemName)}</div>
              ${i.barcode ? `<div class="prod-code">▌ ${escapeHtml(i.barcode)}</div>` : ''}
              ${expDays !== null && expDays <= 30 ? `<div class="prod-exp">${expDays <= 0 ? '⚠️ သက်တမ်းကုန်' : `⏳ ${expDays} ရက်ကျန်`}</div>` : ''}
              <div class="prod-meta">${escapeHtml(i.unit.split(' (')[0])} • ကျန်: <strong style="color:${Number(i.qty) <= 5 ? '#dc2626' : '#0f172a'};">${i.qty}</strong></div>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-top:7px; padding-top:5px; border-top:1px dashed #e2e8f0; gap:4px;">
              <span class="prod-price">${formatKs(i.sellPrice)}</span>
              ${isSplittable && Number(i.qty) > 0 ? `<button class="btn btn-xs btn-outline" data-split-pos="${escapeHtml(i.id)}">📦 ခွဲရောင်း</button>` : ''}
            </div>
          </div>
        `;
      }).join('');

    gridEl.querySelectorAll('[data-add]').forEach((card) => {
      card.onclick = (e) => {
        if (e.target.dataset.splitPos) return;
        const it = store.state.inventory.find((x) => x.id === card.dataset.add);
        if (!it) return;
        if (priceCheckMode) {
          openPriceCheckModal(it);
          return;
        }
        addItemToCart(it);
        playScanSound('ok');
      };
    });

    gridEl.querySelectorAll('[data-split-pos]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const it = store.state.inventory.find((x) => x.id === btn.dataset.splitPos);
        if (it) openPackSplitModal(it);
      };
    });
  }

  function updateCartPanelOnly() {
    const cartEl = document.getElementById('pos-cart-panel');
    const floatBar = document.getElementById('phone-float-cart');
    if (!cartEl) return;
    const subTotal = store.state.cart.reduce((s, c) => s + c.sellPrice * c.qty, 0);
    const totalCount = store.state.cart.reduce((s, c) => s + c.qty, 0);

    if (floatBar) {
      if (deviceLayoutMode === 'phone' && totalCount > 0) {
        floatBar.style.display = 'flex';
        floatBar.innerHTML = `<span>🛒 ခြင်းတောင်းကြည့်ရန် (${totalCount} ခု)</span><span>${formatKs(subTotal)} ▾</span>`;
        floatBar.onclick = () => cartEl.scrollIntoView({ behavior: 'smooth' });
      } else {
        floatBar.style.display = 'none';
      }
    }

    cartEl.innerHTML = `
      <div class="card-title">
        <span>🧾 အရောင်းဘောင်ချာ</span>
        <div style="display:flex; gap:5px;">
          ${store.state.cart.length > 0 ? `<button id="btn-hold-order" class="btn btn-xs btn-outline">⏸️ ခဏဆိုင်းမည်</button>` : ''}
          ${store.state.cart.length > 0 ? `<button id="btn-clear-cart" class="btn btn-xs btn-outline" style="color:#dc2626;">✕ ရှင်းမည်</button>` : ''}
        </div>
      </div>
      ${store.state.cart.length === 0 ? `<p style="color:#64748b; font-size:12px; padding:10px 0;">ဘယ်ဘက်မှ ကုန်ပစ္စည်းကို နှိပ်၍ (သို့မဟုတ် <strong>📷 Scan</strong> / အပြင် Scanner ဖြင့်) ထည့်ပါ။</p>` : ''}
      ${store.state.cart.map((c) => `
        <div class="cart-row">
          <div style="flex:1; min-width:0;">
            <strong>${escapeHtml(c.itemName)}</strong> <span style="font-size:11px; color:#64748b;">(${escapeHtml(c.brandName)})</span><br/>
            <span style="font-size:11px; color:#64748b;">${formatKs(c.sellPrice)} × ${c.qty} = <strong style="color:#0f172a;">${formatKs(c.sellPrice * c.qty)}</strong></span>
          </div>
          <div class="qty-ctrl">
            <button class="qty-btn" data-m="${escapeHtml(c.invId)}">-</button>
            <button class="qty-pill-num" data-edit-qty="${escapeHtml(c.invId)}">${c.qty}</button>
            <button class="qty-btn" data-p="${escapeHtml(c.invId)}">+</button>
          </div>
        </div>
      `).join('')}

      <div class="form-grid" style="margin-top:10px;">
        <div class="field"><label>ငွေပေးချေမှု</label><select id="p-pay"><option value="Cash">💵 လက်ငင်း (Cash)</option><option value="KBZPay">📱 KBZPay / Wave</option><option value="Credit">📒 အကြွေး (Credit)</option></select></div>
        <div class="field"><label>လျှော့ဈေး (Discount Ks)</label><input id="p-disc" type="number" value="0" /></div>
        <div class="field"><label>ဝယ်သူပေးငွေ (Ks)</label><input id="p-recv" type="number" placeholder="ပေးငွေရိုက်ပါ" /></div>
        <div class="field"><label>ဝယ်သူအမည်</label><input id="p-cust" placeholder="လက်ငင်းဝယ်သူ" /></div>
      </div>
      <div class="field" style="margin-top:8px;">
        <label>ဘောင်ချာမှတ်ချက် (ရှိလျှင်)</label>
        <input id="p-note" placeholder="ဥပမာ - အကြွေးဆပ်ရန်ရက် / ပို့ဆောင်ခပါ" />
      </div>

      <div style="display:flex; gap:5px; flex-wrap:wrap; margin-top:8px;">
        <button class="btn btn-xs btn-outline" data-qcash="1000">1,000</button>
        <button class="btn btn-xs btn-outline" data-qcash="5000">5,000</button>
        <button class="btn btn-xs btn-outline" data-qcash="10000">10,000</button>
        <button class="btn btn-xs btn-outline" data-qcash="20000">20,000</button>
        <button class="btn btn-xs btn-outline" data-qcash="50000">50,000</button>
      </div>

      <div style="background:#f8fafc; border:1px solid #e2e8f0; padding:10px; border-radius:10px; margin:10px 0; font-size:14px;">
        <div style="display:flex; justify-content:space-between; font-weight:800; font-size:17px;"><span>ကျသင့်ငွေ:</span><span id="lbl-grand-total" style="color:#047857;">${formatKs(subTotal)}</span></div>
        <div style="display:flex; justify-content:space-between; color:#d97706; font-weight:700; margin-top:4px;"><span>ပြန်အမ်းငွေ (Change):</span><span id="lbl-change">0 Ks</span></div>
      </div>
      <button id="p-save" class="btn btn-primary btn-block" style="padding:13px; font-size:14px;">✅ အရောင်းအတည်ပြုမည် &amp; ဘောင်ချာထုတ်မည်</button>
    `;

    const calcChange = () => {
      const disc = Number(document.getElementById('p-disc')?.value || 0);
      const recv = Number(document.getElementById('p-recv')?.value || 0);
      const grand = Math.max(0, subTotal - disc);
      document.getElementById('lbl-grand-total').textContent = formatKs(grand);
      document.getElementById('lbl-change').textContent = recv > 0 ? formatKs(Math.max(0, recv - grand)) : '0 Ks';
    };
    document.getElementById('p-disc').oninput = calcChange;
    document.getElementById('p-recv').oninput = calcChange;

    cartEl.querySelectorAll('[data-qcash]').forEach((btn) => btn.onclick = () => {
      document.getElementById('p-recv').value = btn.dataset.qcash;
      calcChange();
    });

    cartEl.querySelectorAll('[data-m]').forEach((b) => b.onclick = () => {
      const c = store.state.cart.find((x) => x.invId === b.dataset.m);
      if (c) { c.qty -= 1; if (c.qty <= 0) store.state.cart = store.state.cart.filter((x) => x.invId !== c.invId); }
      updateCartPanelOnly();
    });
    cartEl.querySelectorAll('[data-p]').forEach((b) => b.onclick = () => {
      const c = store.state.cart.find((x) => x.invId === b.dataset.p);
      if (c) c.qty += 1;
      updateCartPanelOnly();
    });
    cartEl.querySelectorAll('[data-edit-qty]').forEach((b) => b.onclick = () => {
      const c = store.state.cart.find((x) => x.invId === b.dataset.editQty);
      if (!c) return;
      const val = prompt(`${c.itemName} အရေအတွက် ရိုက်ထည့်ပါ:`, c.qty);
      if (val === null) return;
      const num = Number(val);
      if (num > 0) c.qty = num;
      else store.state.cart = store.state.cart.filter((x) => x.invId !== c.invId);
      updateCartPanelOnly();
    });

    if (document.getElementById('btn-clear-cart')) {
      document.getElementById('btn-clear-cart').onclick = () => {
        store.state.cart = [];
        updateCartPanelOnly();
      };
    }
    if (document.getElementById('btn-hold-order')) {
      document.getElementById('btn-hold-order').onclick = () => {
        store.state.heldOrders.push({ id: uid('hold'), time: new Date().toTimeString().slice(0, 5), items: [...store.state.cart] });
        store.state.cart = [];
        store.save();
        toast('အရောင်းစာရင်း ခဏဆိုင်းထားလိုက်ပါပြီ');
      };
    }

    // Instant 0ms Offline-Safe Sale Confirmation & Receipt Popup
    document.getElementById('p-save').onclick = () => {
      if (store.state.cart.length === 0) return toast('ကုန်ပစ္စည်း ရွေးပါ');
      const pay = document.getElementById('p-pay').value;
      const disc = Number(document.getElementById('p-disc').value || 0);
      const recv = Number(document.getElementById('p-recv').value || 0);
      const cust = document.getElementById('p-cust').value.trim() || (pay === 'Credit' ? 'အကြွေးဝယ်သူ' : 'လက်ငင်းဝယ်သူ');
      const note = document.getElementById('p-note').value.trim();
      const grandTotal = Math.max(0, subTotal - disc);
      const cost = store.state.cart.reduce((s, c) => s + c.costPrice * c.qty, 0);
      const soldItems = [...store.state.cart];

      for (const c of soldItems) {
        const inv = store.state.inventory.find((i) => i.id === c.invId);
        if (inv) store.put('inventory', inv.id, { ...inv, qty: Math.max(0, Number(inv.qty) - c.qty) });
      }
      const brIdx = store.getBranches().findIndex((b) => b.branchId === store.activeBranch) + 1;
      const vNo = voucherNoFor(brIdx || 1);
      const saleObj = {
        branchId: store.activeBranch, voucherNo: vNo, date: todayISO(), time: new Date().toTimeString().slice(0, 5),
        items: soldItems, subTotal, discount: disc, totalAmount: grandTotal, receivedAmount: recv,
        totalCost: cost, profit: grandTotal - cost, paymentMethod: pay, customerName: cust, note
      };
      store.put('sales', uid('sale'), saleObj);
      if (pay === 'Credit') {
        store.put('receivables', uid('recv'), { branchId: store.activeBranch, voucherNo: vNo, date: todayISO(), customerName: cust, totalCredit: grandTotal, balance: grandTotal });
      }
      store.state.cart = [];
      store.save();
      playScanSound('ok');
      openReceiptModal(saleObj);
    };
  }

  window.__updateGroceryCart = updateCartPanelOnly;

  // Barcode Toolbar Controls
  document.getElementById('btn-pos-cam').onclick = () => {
    openCameraScannerModal({
      title: priceCheckMode ? '💰 ဈေးစစ်ရန် Barcode Scan ဖတ်ပါ' : '📷 အရောင်းထည့်ရန် Barcode Scan ဖတ်ပါ',
      allowContinuous: !priceCheckMode,
      toast,
      onScan: (code, meta) => handlePosBarcodeScan(code, meta)
    });
  };
  document.getElementById('btn-price-check').onclick = () => {
    priceCheckMode = !priceCheckMode;
    toast(priceCheckMode ? '💰 ဈေးစစ် Mode ဖွင့်ပြီးပါပြီ — Scan ဖတ်လျှင် ဈေးနှုန်းသာ ပြပါမည်' : '🛒 ပုံမှန် အရောင်း Mode ပြန်ပြောင်းပြီးပါပြီ');
    renderPOS(el);
  };
  document.getElementById('btn-scan-test').onclick = () => {
    openScannerTestModal({ toast, onPrefsChanged: () => renderPOS(el) });
  };

  // Search box (Zero Keyboard Bug — never re-renders #q-prod)
  document.getElementById('q-prod').addEventListener('input', (e) => {
    qProd = e.target.value;
    updateProductGridOnly();
  });

  document.getElementById('pos-cat-bar').querySelectorAll('[data-cat]').forEach((btn) => {
    btn.onclick = () => {
      selectedCat = btn.dataset.cat;
      document.getElementById('pos-cat-bar').querySelectorAll('[data-cat]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      updateProductGridOnly();
    };
  });

  if (document.getElementById('btn-resume-hold')) {
    document.getElementById('btn-resume-hold').onclick = () => {
      const last = store.state.heldOrders.pop();
      if (last) { store.state.cart = last.items; store.save(); toast('ဆိုင်းထားသော စာရင်း ပြန်ဖွင့်ပြီးပါပြီ'); }
    };
  }

  el.querySelectorAll('[data-print-sale]').forEach((btn) => btn.onclick = () => {
    const s = store.state.sales.find((x) => x.id === btn.dataset.printSale);
    if (s) openReceiptModal(s);
  });

  el.querySelectorAll('[data-del-sale]').forEach((btn) => btn.onclick = () => {
    const s = store.state.sales.find((x) => x.id === btn.dataset.delSale);
    if (!s) return;
    requireOwnerPassword(`ဘောင်ချာ (${s.voucherNo}) ဖျက်သိမ်းခြင်း`, () => {
      for (const it of (s.items || [])) {
        const inv = store.state.inventory.find((x) => x.id === it.invId);
        if (inv) store.put('inventory', inv.id, { ...inv, qty: Number(inv.qty || 0) + Number(it.qty || 0) });
      }
      store.remove('sales', s.id);
      toast('ဘောင်ချာ ဖျက်ပြီး လက်ကျန်ပြန်ပေါင်းပေးပြီးပါပြီ');
    });
  });

  updateProductGridOnly();
  updateCartPanelOnly();
}

// ============================================================================
// Tab 2: Grocery Inventory, Barcode Input/Gen/Label Print, Expiry & Purchases
// ============================================================================
function renderInv(el) {
  const isOwnerMode = uiRoleMode === 'owner';
  const bId = store.activeBranch === 'all_shops' ? (store.getBranches()[0]?.branchId || 'shop_1') : store.activeBranch;
  const allBranchItems = store.state.inventory.filter((i) => store.activeBranch === 'all_shops' ? true : i.branchId === store.activeBranch);
  const purList = store.state.purchases.filter((p) => store.activeBranch === 'all_shops' ? true : p.branchId === store.activeBranch);

  el.innerHTML = `
    <div class="card">
      <div class="card-title">
        <span>🛒 ကုန်စုံပစ္စည်း အသစ်ထည့်ရန် (${escapeHtml(store.getBranchName(bId))})</span>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button id="btn-bulk-preset" class="btn btn-gold btn-sm">⚡ ကုန်စုံဆိုင်ပစ္စည်းအစုံ (၃၆ မျိုး) ၁-ချက်နှိပ်ထည့်မည်</button>
          <button id="btn-print-all-labels" class="btn btn-blue btn-sm">🏷️ စတစ်ကာထုတ်မည်</button>
        </div>
      </div>

      <div class="form-grid">
        <div class="field" style="grid-column: 1 / -1;">
          <label>Barcode (Scanner ဖြင့် ဖတ်ပါ / ကုဒ်ထုတ်ပါ / မထည့်လည်းရပါ)</label>
          <div class="input-with-btn">
            <input id="i-barcode" type="text" data-barcode-input="1" placeholder="ဥပမာ - 8850123456789 သို့မဟုတ် Scanner ဖြင့် တစ်ချက်ဖတ်ပါ" />
            <button type="button" id="btn-inv-cam" class="btn btn-xs btn-primary">📷 Scan</button>
            <button type="button" id="btn-gen-bc" class="btn btn-xs btn-gold">⚡ ကုဒ်ထုတ်</button>
          </div>
          <div id="bc-match-hint" style="font-size:11px; color:#047857; margin-top:3px;"></div>
        </div>

        <div class="field">
          <label>ကုန်ပစ္စည်းအုပ်စု</label>
          <select id="i-cat">${GROCERY_CATEGORIES.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}</select>
        </div>
        <div class="field">
          <label>ကုန်ပစ္စည်း အမည် *</label>
          <input id="i-name" placeholder="ဥပမာ - Premier ကော်ဖီ၊ MAMA ခေါက်ဆွဲ..." />
        </div>
        <div class="field">
          <label>တံဆိပ် (ရွေးရန်/အသစ်ရိုက်)</label>
          <input id="i-brand" list="groc-brand-list" placeholder="Premier / MAMA / Meizan..." />
          <datalist id="groc-brand-list">${store.state.customBrands.map((b) => `<option value="${escapeHtml(b)}">`).join('')}</datalist>
        </div>
        <div class="field"><label>ယူနစ်</label><select id="i-unit">${GROCERY_UNITS.map((u) => `<option value="${escapeHtml(u)}">${escapeHtml(u)}</option>`).join('')}</select></div>
        <div class="field"><label>အရင်းဈေး (Cost Ks)</label><input id="i-cost" type="number" placeholder="1800" /></div>
        <div class="field"><label>ရောင်းဈေး (Sell Ks)</label><input id="i-sell" type="number" placeholder="2200" /></div>
        <div class="field"><label>အဝင် / လက်ကျန် အရေအတွက်</label><input id="i-qty" type="number" value="20" /></div>
        <div class="field"><label>သက်တမ်းကုန်ရက် (ရှိလျှင်)</label><input id="i-exp" type="date" /></div>
      </div>
      <button id="i-add" class="btn btn-primary" style="margin-top:10px;">➕ ကုန်ပစ္စည်းနှင့် အဝင်စာရင်း သိမ်းဆည်းမည်</button>
    </div>

    <div class="card">
      <div class="card-title">
        <span>📋 လက်ကျန်ကုန်ပစ္စည်းစာရင်း (${allBranchItems.length} မျိုး)</span>
        <div style="display:flex; gap:5px; flex-wrap:wrap;">
          <button class="btn btn-xs ${invFilterMode === 'ALL' ? 'btn-primary' : 'btn-outline'}" data-invf="ALL">အားလုံး</button>
          <button class="btn btn-xs ${invFilterMode === 'LOW' ? 'btn-danger' : 'btn-outline'}" data-invf="LOW">လက်ကျန်နည်း (≤5)</button>
          <button class="btn btn-xs ${invFilterMode === 'EXP' ? 'btn-gold' : 'btn-outline'}" data-invf="EXP">သက်တမ်းကုန်/နီး</button>
          ${allBranchItems.length > 0 ? `<button id="i-clear-all" class="btn btn-xs btn-danger">🗑️ အားလုံးဖျက်</button>` : ''}
        </div>
      </div>
      <div class="field" style="margin-bottom:9px;">
        <input id="inv-search" type="text" data-scan-search="1" autocomplete="off" placeholder="🔍 စာရင်းရှာရန် (အမည် / တံဆိပ် / Barcode)..." value="${escapeHtml(qInv)}" />
      </div>
      <div class="table-wrap"><table>
        <thead><tr><th>ဆိုင်</th><th>Barcode</th><th>ကုန်ပစ္စည်းအမည်</th><th>တံဆိပ်</th><th>ယူနစ်</th>${isOwnerMode ? `<th class="num">အရင်း</th>` : ''}<th class="num">ရောင်းဈေး</th><th class="num">လက်ကျန်</th><th>သက်တမ်းကုန်</th><th>လုပ်ဆောင်ချက်</th></tr></thead>
        <tbody id="inv-table-body"></tbody>
      </table></div>
    </div>

    <div class="card">
      <div class="card-title">📥 အဝင်စာရင်း မှတ်တမ်းများ (ပြင်/ဖျက်ရန် Owner Password လိုသည်)</div>
      <div class="table-wrap"><table>
        <thead><tr><th>ရက်စွဲ</th><th>ဆိုင်</th><th>Barcode</th><th>ကုန်ပစ္စည်းအမည်</th><th>တံဆိပ်</th><th>ယူနစ်</th><th class="num">အရေအတွက်</th>${isOwnerMode ? `<th class="num">အရင်းတန်ဖိုး</th>` : ''}<th>လုပ်ဆောင်ချက်</th></tr></thead>
        <tbody>
          ${purList.slice(0, 60).map((p) => `<tr>
            <td>${escapeHtml(p.date)}</td>
            <td>${escapeHtml(store.getBranchName(p.branchId))}</td>
            <td><code>${escapeHtml(p.barcode || '-')}</code></td>
            <td><strong>${escapeHtml(p.itemName)}</strong></td>
            <td>${escapeHtml(p.brandName)}</td>
            <td>${escapeHtml(p.unit.split(' (')[0])}</td>
            <td class="num"><strong>${p.qty}</strong></td>
            ${isOwnerMode ? `<td class="num">${formatKs(p.totalCost)}</td>` : ''}
            <td style="display:flex; gap:5px;">
              <button class="btn btn-xs btn-outline" data-edit-pur="${escapeHtml(p.id)}">ပြင်မည်</button>
              <button class="btn btn-xs btn-danger" data-del-pur="${escapeHtml(p.id)}">ဖျက်မည်</button>
            </td>
          </tr>`).join('')}
        </tbody>
      </table></div>
    </div>
  `;

  function updateInvTableOnly() {
    const tb = document.getElementById('inv-table-body');
    if (!tb) return;
    const raw = qInv.trim().toLowerCase();
    const norm = normalizeBarcode(qInv).toLowerCase();
    const rows = allBranchItems.filter((i) => {
      if (invFilterMode === 'LOW' && Number(i.qty) > 5) return false;
      if (invFilterMode === 'EXP') {
        const d = daysUntil(i.expiryDate);
        if (d === null || d > 30) return false;
      }
      if (!raw) return true;
      const hay = `${i.itemName} ${i.brandName} ${i.category || ''} ${i.unit} ${i.barcode || ''}`.toLowerCase();
      return hay.includes(raw) || hay.includes(norm);
    });

    tb.innerHTML = rows.length === 0
      ? `<tr><td colspan="${isOwnerMode ? 10 : 9}" style="color:#64748b; text-align:center;">ရှာဖွေသော ပစ္စည်း မတွေ့ပါ</td></tr>`
      : rows.map((i) => {
        const isSplittable = i.unit.includes('ဖာ') || i.unit.includes('ဒါဇင်') || i.unit.includes('ပိဿာ') || i.unit.includes('ကီလို') || i.unit.includes('စည်း');
        const expDays = daysUntil(i.expiryDate);
        const expBadge = !i.expiryDate
          ? '-'
          : expDays <= 0
            ? `<span class="badge badge-expired">${escapeHtml(i.expiryDate)}</span>`
            : expDays <= 30
              ? `<span class="badge badge-warn">${escapeHtml(i.expiryDate)}</span>`
              : `<span class="badge badge-active">${escapeHtml(i.expiryDate)}</span>`;
        return `<tr>
          <td>${escapeHtml(store.getBranchName(i.branchId))}</td>
          <td><code style="font-size:11px;">${escapeHtml(i.barcode || '-')}</code></td>
          <td><strong>${escapeHtml(i.itemName)}</strong></td>
          <td><span class="prod-brand">${escapeHtml(i.brandName)}</span></td>
          <td>${escapeHtml(i.unit.split(' (')[0])}</td>
          ${isOwnerMode ? `<td class="num">${formatKs(i.costPrice)}</td>` : ''}
          <td class="num"><strong>${formatKs(i.sellPrice)}</strong></td>
          <td class="num"><strong style="color:${Number(i.qty) <= 5 ? '#dc2626' : '#047857'};">${i.qty}</strong></td>
          <td>${expBadge}</td>
          <td style="display:flex; gap:4px;">
            ${i.barcode ? `<button class="btn btn-xs btn-blue" data-lbl-inv="${escapeHtml(i.id)}" title="Barcode စတစ်ကာထုတ်ရန်">🏷️</button>` : ''}
            ${isSplittable && Number(i.qty) > 0 ? `<button class="btn btn-xs btn-gold" data-split-inv="${escapeHtml(i.id)}">📦 ခွဲရောင်း</button>` : ''}
            <button class="btn btn-xs btn-outline" data-edit-inv="${escapeHtml(i.id)}">ပြင်မည်</button>
            <button class="btn btn-xs btn-danger" data-del-inv="${escapeHtml(i.id)}">ဖျက်မည်</button>
          </td>
        </tr>`;
      }).join('');

    tb.querySelectorAll('[data-lbl-inv]').forEach((btn) => btn.onclick = () => {
      const it = store.state.inventory.find((x) => x.id === btn.dataset.lblInv);
      if (it) openLabelPrintModal({ items: [it], businessName: store.profile?.tenant?.businessName || 'Simple Grocery POS', toast });
    });

    tb.querySelectorAll('[data-split-inv]').forEach((btn) => btn.onclick = () => {
      const it = store.state.inventory.find((x) => x.id === btn.dataset.splitInv);
      if (it) openPackSplitModal(it);
    });

    tb.querySelectorAll('[data-edit-inv]').forEach((btn) => btn.onclick = () => {
      const it = store.state.inventory.find((x) => x.id === btn.dataset.editInv);
      if (!it) return;
      requireOwnerPassword(`(${it.itemName}) ပြင်ဆင်ခြင်း`, () => openEditItemModal(it));
    });

    tb.querySelectorAll('[data-del-inv]').forEach((btn) => btn.onclick = () => {
      const it = store.state.inventory.find((x) => x.id === btn.dataset.delInv);
      if (!it) return;
      requireOwnerPassword(`(${it.itemName}) ဖျက်သိမ်းခြင်း`, () => {
        store.remove('inventory', it.id);
        toast('ဖျက်ပြီးပါပြီ');
      });
    });
  }

  function openEditItemModal(it) {
    const modal = document.createElement('div');
    modal.className = 'modal-backdrop';
    modal.innerHTML = `
      <div class="modal-box">
        <div class="card-title">
          <span>✏️ ကုန်ပစ္စည်း ပြင်ဆင်ရန်</span>
          <button id="ei-close" class="btn btn-xs btn-outline">✕ ပိတ်မည်</button>
        </div>
        <div class="form-grid" style="margin-bottom:10px;">
          <div class="field" style="grid-column:1 / -1;">
            <label>Barcode</label>
            <div class="input-with-btn">
              <input id="ei-bc" type="text" data-barcode-input="1" value="${escapeHtml(it.barcode || '')}" placeholder="Barcode ဖတ်ရန်/ရိုက်ရန်" />
              <button type="button" id="ei-gen" class="btn btn-xs btn-gold">⚡ ကုဒ်ထုတ်</button>
            </div>
          </div>
          <div class="field"><label>အမည်</label><input id="ei-name" value="${escapeHtml(it.itemName)}" /></div>
          <div class="field"><label>တံဆိပ်</label><input id="ei-brand" value="${escapeHtml(it.brandName)}" /></div>
          <div class="field"><label>အရင်းဈေး (Ks)</label><input id="ei-cost" type="number" value="${it.costPrice}" /></div>
          <div class="field"><label>ရောင်းဈေး (Ks)</label><input id="ei-sell" type="number" value="${it.sellPrice}" /></div>
          <div class="field"><label>လက်ကျန်</label><input id="ei-qty" type="number" value="${it.qty}" /></div>
          <div class="field"><label>သက်တမ်းကုန်ရက်</label><input id="ei-exp" type="date" value="${escapeHtml(it.expiryDate || '')}" /></div>
        </div>
        <button id="ei-save" class="btn btn-primary btn-block">✅ ပြင်ဆင်ချက် သိမ်းမည်</button>
      </div>
    `;
    document.body.appendChild(modal);
    modal.querySelector('#ei-close').onclick = () => modal.remove();
    modal.querySelector('#ei-gen').onclick = () => {
      modal.querySelector('#ei-bc').value = generateInternalBarcode(store.state.inventory);
    };
    modal.querySelector('#ei-save').onclick = () => {
      const bc = normalizeBarcode(modal.querySelector('#ei-bc').value);
      const dup = bc ? findItemByBarcode(store.state.inventory.filter((x) => x.id !== it.id), it.branchId, bc) : null;
      if (dup) {
        playScanSound('error');
        return toast(`⚠️ ဤ Barcode သည် "${dup.itemName}" တွင် သုံးထားပြီးဖြစ်ပါသည်`);
      }
      store.put('inventory', it.id, {
        ...it,
        barcode: bc,
        itemName: modal.querySelector('#ei-name').value.trim() || it.itemName,
        brandName: modal.querySelector('#ei-brand').value.trim() || it.brandName,
        costPrice: Number(modal.querySelector('#ei-cost').value || 0),
        sellPrice: Number(modal.querySelector('#ei-sell').value || 0),
        qty: Number(modal.querySelector('#ei-qty').value || 0),
        expiryDate: modal.querySelector('#ei-exp').value || ''
      });
      modal.remove();
      toast('✅ ပြင်ဆင်သိမ်းဆည်းပြီးပါပြီ');
    };
  }

  // Barcode input UX (hardware Enter or manual check)
  const bcInp = document.getElementById('i-barcode');
  const bcHint = document.getElementById('bc-match-hint');
  const checkBcHint = () => {
    const clean = normalizeBarcode(bcInp.value);
    if (!clean) { bcHint.textContent = ''; return; }
    const fmt = detectBarcodeFormat(clean);
    const match = findItemByBarcode(store.state.inventory, bId, clean);
    if (match) {
      bcHint.style.color = '#d97706';
      bcHint.innerHTML = `⚠️ ရှိပြီးသား: <strong>${escapeHtml(match.itemName)}</strong> (ကျန်: ${match.qty}) — သိမ်းလိုက်လျှင် အရေအတွက် ပေါင်းထည့်မည်`;
    } else {
      bcHint.style.color = '#047857';
      bcHint.textContent = `✅ Barcode အသစ် (${fmt.format})`;
    }
  };
  bcInp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      bcInp.value = normalizeBarcode(bcInp.value);
      playScanSound('ok');
      checkBcHint();
      const match = findItemByBarcode(store.state.inventory, bId, bcInp.value);
      if (match) openQuickStockInModal(match);
      else document.getElementById('i-name').focus();
    }
  });
  bcInp.addEventListener('input', checkBcHint);

  document.getElementById('btn-inv-cam').onclick = () => {
    openCameraScannerModal({
      title: '📷 အဝင်စာရင်း Barcode Scan ဖတ်ရန်',
      allowContinuous: false,
      toast,
      onScan: (code) => {
        handleInventoryBarcodeScan(code);
        checkBcHint();
      }
    });
  };
  document.getElementById('btn-gen-bc').onclick = () => {
    bcInp.value = generateInternalBarcode(store.state.inventory);
    playScanSound('ok');
    checkBcHint();
    toast(`⚡ ကိုယ်ပိုင် Barcode ထုတ်ပြီး: ${bcInp.value}`);
  };
  document.getElementById('btn-print-all-labels').onclick = () => {
    openLabelPrintModal({
      items: allBranchItems.filter((i) => i.barcode),
      businessName: store.profile?.tenant?.businessName || 'Simple Grocery POS',
      toast
    });
  };

  document.getElementById('btn-bulk-preset').onclick = () => {
    let added = 0;
    for (let i = 0; i < FULL_GROCERY_PRESET.length; i++) {
      const id = `${store.tenantId}_${bId}_gpreset_${i}`;
      const existing = store.state.inventory.find((x) => x.id === id);
      if (existing) {
        // Keep user-edited barcode, price & qty intact
        store.put('inventory', id, { ...existing, barcode: existing.barcode || FULL_GROCERY_PRESET[i].barcode });
      } else {
        store.put('inventory', id, { branchId: bId, ...FULL_GROCERY_PRESET[i], expiryDate: '' });
        added += 1;
      }
    }
    toast(`ကုန်စုံဆိုင်ပစ္စည်းအစုံ (${added > 0 ? `${added} မျိုးအသစ်` : '၃၆ မျိုး'} Barcode နှင့်တကွ) ထည့်ပြီးပါပြီ`);
  };

  document.getElementById('i-add').onclick = () => {
    const bc = normalizeBarcode(bcInp.value);
    const cat = document.getElementById('i-cat').value;
    const rn = document.getElementById('i-name').value.trim();
    const bn = document.getElementById('i-brand').value.trim() || 'ရိုးရိုးတံဆိပ်';
    const unit = document.getElementById('i-unit').value;
    const cost = Number(document.getElementById('i-cost').value || 0);
    const sell = Number(document.getElementById('i-sell').value || 0);
    const qty = Number(document.getElementById('i-qty').value || 0);
    const exp = document.getElementById('i-exp').value || '';

    const matchByBc = bc ? findItemByBarcode(store.state.inventory, bId, bc) : null;
    if (matchByBc && !rn) {
      openQuickStockInModal(matchByBc);
      return;
    }
    if (!rn) return toast('ကုန်ပစ္စည်း အမည် ထည့်ပါ');

    if (matchByBc && matchByBc.itemName !== rn) {
      playScanSound('error');
      return toast(`⚠️ Barcode (${bc}) သည် "${matchByBc.itemName}" တွင် သုံးထားပြီးဖြစ်ပါသည်`);
    }

    if (!store.state.customBrands.includes(bn)) store.state.customBrands.unshift(bn);

    const existing = matchByBc || store.state.inventory.find((x) => x.branchId === bId && x.itemName === rn && x.brandName === bn && x.unit === unit);
    if (existing) {
      store.put('inventory', existing.id, {
        ...existing,
        barcode: bc || existing.barcode || '',
        category: cat,
        costPrice: cost || existing.costPrice,
        sellPrice: sell || existing.sellPrice,
        expiryDate: exp || existing.expiryDate || '',
        qty: Number(existing.qty || 0) + qty
      });
    } else {
      store.put('inventory', uid('prod'), { branchId: bId, barcode: bc, category: cat, itemName: rn, brandName: bn, unit, costPrice: cost, sellPrice: sell, expiryDate: exp, qty });
    }
    if (qty > 0) {
      store.put('purchases', uid('pur'), { branchId: bId, barcode: bc, date: todayISO(), itemName: rn, brandName: bn, unit, qty, costPrice: cost, totalCost: qty * cost });
    }
    toast('ကုန်ပစ္စည်းနှင့် အဝင်စာရင်း သိမ်းပြီးပါပြီ');
  };

  if (document.getElementById('i-clear-all')) {
    document.getElementById('i-clear-all').onclick = () => {
      requireOwnerPassword('လက်ကျန်ကုန်ပစ္စည်းစာရင်းအားလုံး ဖျက်သိမ်းခြင်း', () => {
        for (const item of [...allBranchItems]) store.remove('inventory', item.id);
        toast('စာရင်းအားလုံး ဖျက်ပြီးပါပြီ');
      });
    };
  }

  el.querySelectorAll('[data-invf]').forEach((btn) => btn.onclick = () => {
    invFilterMode = btn.dataset.invf;
    renderInv(el);
  });

  document.getElementById('inv-search').addEventListener('input', (e) => {
    qInv = e.target.value;
    updateInvTableOnly();
  });

  el.querySelectorAll('[data-edit-pur]').forEach((btn) => btn.onclick = () => {
    const p = store.state.purchases.find((x) => x.id === btn.dataset.editPur);
    if (!p) return;
    requireOwnerPassword(`အဝင်စာရင်း (${p.itemName}) ပြင်ဆင်ခြင်း`, () => {
      const val = prompt(`အဝင်အရေအတွက် အသစ် (${p.itemName}):`, p.qty);
      if (val === null) return;
      const newQty = Number(val);
      const diff = newQty - Number(p.qty || 0);
      const inv = store.state.inventory.find((x) => x.branchId === p.branchId && x.itemName === p.itemName && x.brandName === p.brandName && x.unit === p.unit);
      if (inv) store.put('inventory', inv.id, { ...inv, qty: Math.max(0, Number(inv.qty || 0) + diff) });
      store.put('purchases', p.id, { ...p, qty: newQty, totalCost: newQty * Number(p.costPrice || 0) });
      toast('အဝင်စာရင်း ပြင်ဆင်ပြီးပါပြီ');
    });
  });

  el.querySelectorAll('[data-del-pur]').forEach((btn) => btn.onclick = () => {
    const p = store.state.purchases.find((x) => x.id === btn.dataset.delPur);
    if (!p) return;
    requireOwnerPassword(`အဝင်စာရင်း (${p.itemName}) ဖျက်သိမ်းခြင်း`, () => {
      const inv = store.state.inventory.find((x) => x.branchId === p.branchId && x.itemName === p.itemName && x.brandName === p.brandName && x.unit === p.unit);
      if (inv) store.put('inventory', inv.id, { ...inv, qty: Math.max(0, Number(inv.qty || 0) - Number(p.qty || 0)) });
      store.remove('purchases', p.id);
      toast('အဝင်စာရင်း ဖျက်ပြီး လက်ကျန်နုတ်ပြီးပါပြီ');
    });
  });

  updateInvTableOnly();
}

// ============================================================================
// Tab 3: Damaged & Expired Loss Log (ပျက်စီး / သက်တမ်းကုန် စာရင်း)
// ============================================================================
function renderDamages(el) {
  const bId = store.activeBranch === 'all_shops' ? (store.getBranches()[0]?.branchId || 'shop_1') : store.activeBranch;
  const invItems = store.state.inventory.filter((i) => i.branchId === bId && Number(i.qty) > 0);
  const dmgList = (store.state.damages || []).filter((d) => store.activeBranch === 'all_shops' ? true : d.branchId === store.activeBranch);

  el.innerHTML = `
    <div class="card">
      <div class="card-title">⚠️ ပျက်စီး / သက်တမ်းကုန် စာရင်းသွင်းရန် (${escapeHtml(store.getBranchName(bId))})</div>
      <p style="font-size:12px; color:#64748b; margin-bottom:10px;">
        သက်တမ်းကုန်လွန်သွားသော ပစ္စည်းများ၊ ပုလင်းကွဲ/အထုပ်ပေါက် ပျက်စီးမှုများကို ဤနေရာတွင် မှတ်တမ်းတင်ပါ။ လက်ကျန်စာရင်းမှ အလိုအလျောက် နုတ်ပေးပြီး အသားတင်အမြတ်ထဲတွင် ထည့်တွက်ပေးပါမည်။
      </p>
      <div class="form-grid">
        <div class="field">
          <label>ကုန်ပစ္စည်း ရွေးပါ</label>
          <select id="dm-item">${invItems.map((i) => `<option value="${escapeHtml(i.id)}">${escapeHtml(i.itemName)} (${escapeHtml(i.brandName)}) - ကျန်: ${i.qty}</option>`).join('')}</select>
        </div>
        <div class="field">
          <label>အကြောင်းအရင်း</label>
          <select id="dm-reason">
            <option value="သက်တမ်းကုန်လွန် (Expired)">⏳ သက်တမ်းကုန်လွန် (Expired)</option>
            <option value="ပျက်စီး / ကွဲအက် (Damaged)">💥 ပျက်စီး / ကွဲအက် (Damaged)</option>
            <option value="ပျောက်ဆုံး / စာရင်းကွာ (Missing)">❓ ပျောက်ဆုံး / စာရင်းကွာ</option>
          </select>
        </div>
        <div class="field"><label>အရေအတွက်</label><input id="dm-qty" type="number" value="1" min="1" /></div>
      </div>
      <button id="dm-add" class="btn btn-danger" style="margin-top:10px;">📝 ပျက်စီး / သက်တမ်းကုန် စာရင်းသွင်းမည်</button>
    </div>

    <div class="card">
      <div class="card-title">📋 ပျက်စီး / သက်တမ်းကုန် မှတ်တမ်းများ (${dmgList.length})</div>
      <div class="table-wrap"><table>
        <thead><tr><th>ရက်စွဲ</th><th>ဆိုင်</th><th>ကုန်ပစ္စည်း</th><th>အကြောင်းအရင်း</th><th class="num">အရေအတွက်</th><th class="num">ဆုံးရှုံးတန်ဖိုး</th><th>လုပ်ဆောင်ချက်</th></tr></thead>
        <tbody>
          ${dmgList.map((d) => `<tr>
            <td>${escapeHtml(d.date)}</td><td>${escapeHtml(store.getBranchName(d.branchId))}</td>
            <td><strong>${escapeHtml(d.itemName)}</strong></td><td>${escapeHtml(d.reason)}</td>
            <td class="num"><strong>${d.qty}</strong></td><td class="num" style="color:#dc2626;">${formatKs(d.totalLoss)}</td>
            <td><button class="btn btn-xs btn-danger" data-del-dmg="${escapeHtml(d.id)}">ဖျက်မည်</button></td>
          </tr>`).join('')}
        </tbody>
      </table></div>
    </div>
  `;

  document.getElementById('dm-add').onclick = () => {
    const invId = document.getElementById('dm-item').value;
    const inv = store.state.inventory.find((x) => x.id === invId);
    const qty = Number(document.getElementById('dm-qty').value || 0);
    const reason = document.getElementById('dm-reason').value;
    if (!inv || qty <= 0 || qty > Number(inv.qty)) return toast('အရေအတွက် မှန်ကန်စွာ ထည့်ပါ');

    requireOwnerPassword(`ပျက်စီး/သက်တမ်းကုန် (${inv.itemName} - ${qty}) သွင်းခြင်း`, () => {
      store.put('inventory', inv.id, { ...inv, qty: Number(inv.qty) - qty });
      store.put('damages', uid('dmg'), {
        branchId: inv.branchId, invId: inv.id, date: todayISO(), itemName: inv.itemName,
        brandName: inv.brandName, reason, qty, totalLoss: qty * Number(inv.costPrice || 0)
      });
      toast('ပျက်စီး/သက်တမ်းကုန် စာရင်းသွင်းပြီး လက်ကျန်နုတ်ပြီးပါပြီ');
    });
  };

  el.querySelectorAll('[data-del-dmg]').forEach((btn) => btn.onclick = () => {
    const d = (store.state.damages || []).find((x) => x.id === btn.dataset.delDmg);
    if (!d) return;
    requireOwnerPassword('ပျက်စီး/သက်တမ်းကုန် မှတ်တမ်း ဖျက်သိမ်းခြင်း', () => {
      const inv = store.state.inventory.find((x) => x.id === d.invId);
      if (inv) store.put('inventory', inv.id, { ...inv, qty: Number(inv.qty || 0) + Number(d.qty || 0) });
      store.remove('damages', d.id);
      toast('မှတ်တမ်းဖျက်ပြီး လက်ကျန်ပြန်ပေါင်းပေးပြီးပါပြီ');
    });
  });
}

// ============================================================================
// Tab 4: Branch Stock Transfers
// ============================================================================
function renderTrf(el) {
  const branches = store.getBranches();
  const map = new Map();
  store.state.inventory.forEach((i) => map.set(`${i.itemName}|${i.brandName}|${i.unit}`, `${i.itemName} (${i.brandName}) - ${i.unit.split(' (')[0]}`));
  el.innerHTML = `
    <div class="card">
      <div class="card-title">🚚 ဆိုင်ခွဲအချင်းချင်း ကုန်ပစ္စည်း လွှဲပြောင်းခြင်း</div>
      <div class="form-grid">
        <div class="field"><label>ပေးပို့ဆိုင်</label><select id="tf-from">${branches.map((b) => `<option value="${escapeHtml(b.branchId)}">${escapeHtml(b.name)}</option>`).join('')}</select></div>
        <div class="field"><label>လက်ခံဆိုင်</label><select id="tf-to">${branches.slice().reverse().map((b) => `<option value="${escapeHtml(b.branchId)}">${escapeHtml(b.name)}</option>`).join('')}</select></div>
        <div class="field"><label>ကုန်ပစ္စည်း</label><select id="tf-prod">${Array.from(map.entries()).map(([k, v]) => `<option value="${escapeHtml(k)}">${escapeHtml(v)}</option>`).join('')}</select></div>
        <div class="field"><label>အရေအတွက်</label><input id="tf-qty" type="number" value="5" /></div>
      </div>
      <button id="tf-go" class="btn btn-primary" style="margin-top:10px;">လွှဲပြောင်းမည်</button>
    </div>
    <div class="card">
      <div class="card-title">📜 လွှဲပြောင်းမှု မှတ်တမ်းများ</div>
      <div class="table-wrap"><table>
        <thead><tr><th>ရက်စွဲ</th><th>ပေးပို့ဆိုင်</th><th>လက်ခံဆိုင်</th><th>ကုန်ပစ္စည်း</th><th class="num">အရေအတွက်</th><th>လုပ်ဆောင်ချက်</th></tr></thead>
        <tbody>
          ${store.state.transfers.map((t) => `<tr>
            <td>${escapeHtml(t.date)}</td><td>${escapeHtml(store.getBranchName(t.fromBranchId))}</td><td>${escapeHtml(store.getBranchName(t.toBranchId))}</td>
            <td><strong>${escapeHtml(t.itemName)}</strong> (${escapeHtml(t.brandName)})</td><td class="num"><strong>${t.qty}</strong></td>
            <td><button class="btn btn-xs btn-danger" data-del-trf="${escapeHtml(t.id)}">ဖျက်မည်</button></td>
          </tr>`).join('')}
        </tbody>
      </table></div>
    </div>`;
  document.getElementById('tf-go').onclick = () => {
    const f = document.getElementById('tf-from').value, t = document.getElementById('tf-to').value, k = document.getElementById('tf-prod').value, q = Number(document.getElementById('tf-qty').value || 0);
    if (f === t || q <= 0) return toast('ဆိုင်ခွဲနှင့် အရေအတွက် မှန်ကန်စွာရွေးပါ');
    const src = store.state.inventory.find((i) => i.branchId === f && `${i.itemName}|${i.brandName}|${i.unit}` === k);
    if (!src || Number(src.qty) < q) return toast('ပေးပို့မည့်ဆိုင်တွင် လက်ကျန်မလောက်ပါ');
    store.put('inventory', src.id, { ...src, qty: Number(src.qty) - q });
    const dst = store.state.inventory.find((i) => i.branchId === t && `${i.itemName}|${i.brandName}|${i.unit}` === k);
    if (dst) store.put('inventory', dst.id, { ...dst, barcode: dst.barcode || src.barcode || '', qty: Number(dst.qty) + q });
    else store.put('inventory', uid('prod'), { branchId: t, barcode: src.barcode || '', category: src.category || 'မုန့်နှင့် အချိုရည်', itemName: src.itemName, brandName: src.brandName, unit: src.unit, costPrice: src.costPrice, sellPrice: src.sellPrice, expiryDate: src.expiryDate || '', qty: q });
    store.put('transfers', uid('trf'), { fromBranchId: f, toBranchId: t, itemName: src.itemName, brandName: src.brandName, unit: src.unit, qty: q, date: todayISO() });
    toast('ဆိုင်ခွဲ Stock လွှဲပြောင်းပြီးပါပြီ');
  };
  el.querySelectorAll('[data-del-trf]').forEach((btn) => btn.onclick = () => {
    requireOwnerPassword('လွှဲပြောင်းမှုမှတ်တမ်း ဖျက်သိမ်းခြင်း', () => {
      store.remove('transfers', btn.dataset.delTrf);
      toast('မှတ်တမ်း ဖျက်ပြီးပါပြီ');
    });
  });
}

// ============================================================================
// Tab 5: Expenses & Receivables
// ============================================================================
function renderFin(el) {
  const bId = store.activeBranch === 'all_shops' ? (store.getBranches()[0]?.branchId || 'shop_1') : store.activeBranch;
  const recvs = store.state.receivables.filter((r) => (store.activeBranch === 'all_shops' ? true : r.branchId === store.activeBranch) && Number(r.balance) > 0);
  const exps = store.state.expenses.filter((e) => store.activeBranch === 'all_shops' ? true : e.branchId === store.activeBranch);
  el.innerHTML = `
    <div class="grid-2">
      <div class="card">
        <div class="card-title">💸 အထွေထွေအသုံးစရိတ် (${escapeHtml(store.getBranchName(bId))})</div>
        <div class="form-grid">
          <div class="field"><label>ခေါင်းစဉ်</label><select id="e-cat">${EXPENSE_CATEGORIES.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}</select></div>
          <div class="field"><label>ပမာဏ (Ks)</label><input id="e-amt" type="number" placeholder="10000" /></div>
        </div>
        <button id="e-add" class="btn btn-primary" style="margin-top:10px;">သိမ်းမည်</button>
        <div class="table-wrap" style="margin-top:14px;"><table>
          <thead><tr><th>ရက်စွဲ</th><th>ခေါင်းစဉ်</th><th class="num">ပမာဏ</th><th>ပြင်/ဖျက်</th></tr></thead>
          <tbody>
            ${exps.slice(0, 15).map((e) => `<tr>
              <td>${escapeHtml(e.date)}</td><td>${escapeHtml(e.category)}</td><td class="num"><strong>${formatKs(e.amount)}</strong></td>
              <td style="display:flex; gap:5px;">
                <button class="btn btn-xs btn-outline" data-edit-exp="${escapeHtml(e.id)}">ပြင်မည်</button>
                <button class="btn btn-xs btn-danger" data-del-exp="${escapeHtml(e.id)}">ဖျက်မည်</button>
              </td>
            </tr>`).join('')}
          </tbody>
        </table></div>
      </div>
      <div class="card">
        <div class="card-title">📒 အကြွေးရရန်ကျန် စာရင်း</div>
        <div class="table-wrap"><table>
          <thead><tr><th>ဝယ်သူ</th><th class="num">ကျန်ငွေ</th><th>အကြွေးဆပ်ရန်</th></tr></thead>
          <tbody>
            ${recvs.map((r) => `<tr>
              <td><strong>${escapeHtml(r.customerName)}</strong></td><td class="num" style="color:#dc2626;"><strong>${formatKs(r.balance)}</strong></td>
              <td style="display:flex; gap:5px;">
                <button class="btn btn-xs btn-outline" data-part-pay="${escapeHtml(r.id)}">ခွဲဆပ်မည်</button>
                <button class="btn btn-xs btn-primary" data-pay="${escapeHtml(r.id)}">အပြေဆပ်မည်</button>
              </td>
            </tr>`).join('')}
          </tbody>
        </table></div>
      </div>
    </div>`;
  document.getElementById('e-add').onclick = () => {
    const a = Number(document.getElementById('e-amt').value || 0); if (a <= 0) return toast('ပမာဏ ထည့်ပါ');
    store.put('expenses', uid('exp'), { branchId: bId, date: todayISO(), category: document.getElementById('e-cat').value, amount: a });
    toast('အသုံးစရိတ် သိမ်းပြီးပါပြီ');
  };
  el.querySelectorAll('[data-edit-exp]').forEach((btn) => btn.onclick = () => {
    const ex = store.state.expenses.find((x) => x.id === btn.dataset.editExp);
    if (!ex) return;
    requireOwnerPassword('အသုံးစရိတ် ပြင်ဆင်ခြင်း', () => {
      const val = prompt('ပမာဏ အသစ် (Ks):', ex.amount);
      if (val !== null) { store.put('expenses', ex.id, { ...ex, amount: Number(val) }); toast('ပြင်ဆင်ပြီးပါပြီ'); }
    });
  });
  el.querySelectorAll('[data-del-exp]').forEach((btn) => btn.onclick = () => {
    requireOwnerPassword('အသုံးစရိတ် ဖျက်သိမ်းခြင်း', () => {
      store.remove('expenses', btn.dataset.delExp);
      toast('ဖျက်ပြီးပါပြီ');
    });
  });
  el.querySelectorAll('[data-part-pay]').forEach((b) => b.onclick = () => {
    const r = store.state.receivables.find((x) => x.id === b.dataset.partPay);
    if (!r) return;
    const payVal = Number(prompt(`ယခုဆပ်မည့် ငွေပမာဏ (${r.balance} Ks):`, r.balance) || 0);
    if (payVal > 0) { store.put('receivables', r.id, { ...r, balance: Math.max(0, Number(r.balance) - payVal) }); toast('လက်ခံသိမ်းဆည်းပြီးပါပြီ'); }
  });
  el.querySelectorAll('[data-pay]').forEach((b) => b.onclick = () => {
    const r = store.state.receivables.find((x) => x.id === b.dataset.pay);
    if (r) { store.put('receivables', r.id, { ...r, balance: 0 }); toast('အကြွေးအပြေဆပ်ပြီးပါပြီ'); }
  });
}

// ============================================================================
// Tab 6: Consolidated Profit Report (Owner Only)
// ============================================================================
function renderRep(el) {
  const branches = store.getBranches();
  const s = store.getSummary(rStart, rEnd);
  el.innerHTML = `
    <div class="card">
      <div class="card-title"><span>📊 ဆိုင်ခွဲများ အားလုံး ပေါင်းချုပ်စာရင်း (${branches.length} ဆိုင်)</span><button id="r-ex" class="btn btn-gold btn-sm">📥 Excel ထုတ်မည်</button></div>
      <div class="form-grid" style="margin-bottom:12px;">
        <div class="field"><label>စတင်ရက်</label><input id="rs" type="date" value="${escapeHtml(rStart)}" /></div>
        <div class="field"><label>ပြီးဆုံးရက်</label><input id="re" type="date" value="${escapeHtml(rEnd)}" /></div>
        <div class="field" style="display:flex; align-items:flex-end;"><button id="rf" class="btn btn-primary btn-block">စာရင်းစစ်မည်</button></div>
      </div>
      <div class="table-wrap"><table>
        <thead><tr><th>စာရင်းခေါင်းစဉ်</th>${branches.map((b) => `<th class="num">${escapeHtml(b.name)}</th>`).join('')}<th class="num" style="background:#fffbeb;">ပေါင်းချုပ်</th></tr></thead>
        <tbody>
          <tr><td><strong>ရောင်းရငွေ (Sales)</strong></td>${branches.map((b) => `<td class="num">${formatKs(s[b.branchId]?.sales)}</td>`).join('')}<td class="num" style="background:#fffbeb;"><strong>${formatKs(s.all_shops.sales)}</strong></td></tr>
          <tr><td><strong>အရင်း (COGS)</strong></td>${branches.map((b) => `<td class="num">${formatKs(s[b.branchId]?.cogs)}</td>`).join('')}<td class="num" style="background:#fffbeb;">${formatKs(s.all_shops.cogs)}</td></tr>
          <tr><td><strong>အသုံးစရိတ် (Expenses)</strong></td>${branches.map((b) => `<td class="num">${formatKs(s[b.branchId]?.expenses)}</td>`).join('')}<td class="num" style="background:#fffbeb;">${formatKs(s.all_shops.expenses)}</td></tr>
          <tr><td><strong>ပျက်စီး/သက်တမ်းကုန် (Damage)</strong></td>${branches.map((b) => `<td class="num">${formatKs(s[b.branchId]?.damageCost)}</td>`).join('')}<td class="num" style="background:#fffbeb;">${formatKs(s.all_shops.damageCost)}</td></tr>
          <tr><td><strong>အကြွေးကျန် (Receivables)</strong></td>${branches.map((b) => `<td class="num">${formatKs(s[b.branchId]?.receivables)}</td>`).join('')}<td class="num" style="background:#fffbeb; color:#dc2626;"><strong>${formatKs(s.all_shops.receivables)}</strong></td></tr>
          <tr><td><strong>လက်ကျန် (Stock Qty)</strong></td>${branches.map((b) => `<td class="num">${s[b.branchId]?.stockQty || 0}</td>`).join('')}<td class="num" style="background:#fffbeb;"><strong>${s.all_shops.stockQty}</strong></td></tr>
          <tr style="background:#ecfdf5;"><td><strong style="color:#047857;">အသားတင်အမြတ်</strong></td>${branches.map((b) => `<td class="num" style="color:#047857;"><strong>${formatKs(s[b.branchId]?.netProfit)}</strong></td>`).join('')}<td class="num" style="background:#fef3c7; color:#047857;"><strong>${formatKs(s.all_shops.netProfit)}</strong></td></tr>
        </tbody>
      </table></div>
    </div>`;
  document.getElementById('rf').onclick = () => { rStart = document.getElementById('rs').value; rEnd = document.getElementById('re').value; renderRep(el); };
  document.getElementById('r-ex').onclick = async () => { await exportExcel(store, rStart, rEnd); toast('Excel ဖိုင် ထုတ်ပြီးပါပြီ'); };
}

// ============================================================================
// Tab 7: Branches, Password, Scanner Settings & Renewal Contact (Owner Only)
// ============================================================================
function renderSettings(el) {
  const branches = store.getBranches();
  el.innerHTML = `
    ${renderContactCardHTML('📞 သက်တမ်းတိုးရန်နှင့် အကူအညီ ဆက်သွယ်ရန်')}
    <div class="grid-2">
      <div class="card">
        <div class="card-title">🏪 ဆိုင်အရေအတွက် Manual တိုး/ပြင်/ဖျက်ရန် (လက်ရှိ ${branches.length} ဆိုင်)</div>
        <div class="form-grid" style="margin-bottom:10px;">
          <div class="field"><label>ဆိုင်ခွဲအသစ် အမည်</label><input id="new-br-name" placeholder="ဥပမာ - ဆိုင်(၄) သို့မဟုတ် မီနီမတ်(၂)" /></div>
          <div class="field"><label>လိပ်စာ / ဖုန်း</label><input id="new-br-addr" placeholder="လိပ်စာနှင့် ဖုန်းနံပါတ်" /></div>
        </div>
        <button id="btn-add-branch" class="btn btn-primary">➕ ဆိုင်ခွဲအသစ် ထည့်သွင်းမည်</button>
        <div class="table-wrap" style="margin-top:12px;"><table>
          <thead><tr><th>ဆိုင်အမည်</th><th>လိပ်စာ/ဖုန်း</th><th>ပြင်/ဖျက်</th></tr></thead>
          <tbody>
            ${branches.map((b) => `<tr>
              <td><strong>${escapeHtml(b.name)}</strong></td><td>${escapeHtml(b.address || '')} ${escapeHtml(b.phone || '')}</td>
              <td style="display:flex; gap:5px;">
                <button class="btn btn-xs btn-outline" data-rename-br="${escapeHtml(b.branchId)}">အမည်ပြင်</button>
                ${branches.length > 1 ? `<button class="btn btn-xs btn-danger" data-del-br="${escapeHtml(b.branchId)}">ဖျက်မည်</button>` : ''}
              </td>
            </tr>`).join('')}
          </tbody>
        </table></div>
      </div>

      <div class="card">
        <div class="card-title">🔐 Owner Password &amp; Barcode Scanner</div>
        <p style="font-size:12.5px; color:#64748b; margin-bottom:10px;">
          အဝင်အထွက်စာရင်းများ ပြင်/ဖျက်ခြင်း၊ Owner Mode ပြန်ဝင်ခြင်းနှင့် Barcode Scanner ဆက်တင်များကို ဤနေရာမှ စီမံနိုင်ပါသည်။
        </p>
        <button id="btn-open-pw-modal" class="btn btn-gold btn-block" style="padding:12px; margin-bottom:8px;">🔐 Owner စကားဝှက် (Password) ပြောင်းလဲမည်</button>
        <button id="btn-set-scanner" class="btn btn-blue btn-block" style="padding:12px; margin-bottom:8px;">⚙️ Barcode Scanner စမ်းသပ် &amp; ပြင်ဆင်မည်</button>
        <button id="btn-set-guide" class="btn btn-outline btn-block" style="padding:11px;">📖 အသုံးပြုနည်း လမ်းညွှန်စာအုပ် ဖွင့်မည်</button>
      </div>
    </div>`;

  bindGuideEvents(el, toast);
  document.getElementById('btn-open-pw-modal').onclick = openChangePasswordModal;
  document.getElementById('btn-set-scanner').onclick = () => openScannerTestModal({ toast });
  document.getElementById('btn-set-guide').onclick = () => { tab = 'guide'; render(); };

  document.getElementById('btn-add-branch').onclick = () => {
    const name = document.getElementById('new-br-name').value.trim();
    if (!name) return toast('ဆိုင်အမည် ထည့်ပါ');
    const bId = `shop_${Date.now().toString().slice(-5)}`;
    store.put('branches', `${store.tenantId}_${bId}`, { branchId: bId, order: branches.length + 1, name, address: document.getElementById('new-br-addr').value.trim(), phone: '' });
    toast(`"${name}" ဆိုင်ခွဲအသစ် ထည့်သွင်းပြီးပါပြီ`);
  };

  el.querySelectorAll('[data-rename-br]').forEach((btn) => btn.onclick = () => {
    const b = branches.find((x) => x.branchId === btn.dataset.renameBr);
    if (!b) return;
    const newName = prompt('ဆိုင်အမည် အသစ်ရိုက်ပါ:', b.name);
    if (!newName) return;
    const newAddr = prompt('လိပ်စာ / ဖုန်းနံပါတ်:', b.address || '');
    store.put('branches', b.id || `${store.tenantId}_${b.branchId}`, { ...b, name: newName.trim(), address: (newAddr || '').trim() });
    toast('ဆိုင်အချက်အလက် ပြင်ဆင်ပြီးပါပြီ');
  });

  el.querySelectorAll('[data-del-br]').forEach((btn) => btn.onclick = () => {
    const b = branches.find((x) => x.branchId === btn.dataset.delBr);
    if (!b) return;
    requireOwnerPassword(`"${b.name}" ဆိုင်ခွဲ ဖျက်သိမ်းခြင်း`, () => {
      store.remove('branches', b.id || `${store.tenantId}_${b.branchId}`);
      toast(`"${b.name}" ကို ဖျက်ပြီးပါပြီ`);
    });
  });
}

(async () => {
  const saved = localStorage.getItem(SESSION_KEY);
  if (saved) {
    try {
      await startSession(await resolveProfile(JSON.parse(saved)));
    } catch (e) {
      render();
    }
  } else if (auth) {
    onAuthStateChanged(auth, async (u) => {
      if (u && !profile) await startSession(await resolveProfile(u));
      else if (!u) render();
    });
  } else {
    render();
  }
})();
