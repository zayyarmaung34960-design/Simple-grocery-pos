// ============================================================================
// Simple Grocery POS v2.0 — Owner & Cashier User Guide Book + Renewal Contact
// ============================================================================

export const SUPPORT_INFO = {
  brand: 'Simple Grocery POS',
  phoneDisplay: '09 453735198',
  phoneRaw: '09453735198',
  telUrl: 'tel:09453735198',
  viberUrl: 'viber://chat?number=%2B959453735198',
  telegramUrl: 'https://t.me/simolepos',
  telegramLabel: 'https://t.me/simolepos',
  renewalNote: 'သက်တမ်းတိုးလိုပါက (သို့မဟုတ်) အကူအညီ လိုအပ်ပါက ဆိုင်အမည်နှင့် အသုံးပြုထားသော Gmail ကို ဖုန်း / Viber မှတစ်ဆင့် ပို့ပေးပါခင်ဗျာ။'
};

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderContactCardHTML(extraTitle = '📞 သက်တမ်းတိုးရန်နှင့် အကူအညီ ဆက်သွယ်ရန်') {
  return `
    <div class="contact-card">
      <div style="font-size:14.5px; font-weight:800; color:#065f46; margin-bottom:6px;">${esc(extraTitle)}</div>
      <div class="contact-row">
        <span>☎️ ဖုန်း / Viber</span>
        <strong style="font-size:14.5px; color:#0f172a;">${esc(SUPPORT_INFO.phoneDisplay)}</strong>
      </div>
      <div class="contact-row">
        <span>✈️ Telegram Channel</span>
        <strong style="font-size:12.5px; color:#0369a1; word-break:break-all;">${esc(SUPPORT_INFO.telegramLabel)}</strong>
      </div>
      <div style="font-size:12px; color:#475569; margin-top:8px; line-height:1.6;">
        ${esc(SUPPORT_INFO.renewalNote)}
      </div>
      <div class="contact-actions">
        <a href="${SUPPORT_INFO.telUrl}" class="btn btn-sm btn-primary" style="text-decoration:none;">📞 ဖုန်းခေါ်မည်</a>
        <a href="${SUPPORT_INFO.viberUrl}" class="btn btn-sm btn-blue" style="text-decoration:none;">💬 Viber ပို့မည်</a>
        <a href="${SUPPORT_INFO.telegramUrl}" target="_blank" rel="noopener" class="btn btn-sm btn-gold" style="text-decoration:none;">✈️ Telegram</a>
        <button type="button" class="btn btn-sm btn-outline" data-copy-phone="${esc(SUPPORT_INFO.phoneRaw)}">📋 နံပါတ် Copy ကူး</button>
      </div>
    </div>
  `;
}

const GUIDE_CHAPTERS = [
  {
    id: 'ch1',
    title: '၁။ စတင်အသုံးပြုနည်း (Login, Owner/Cashier & Phone/Tablet Mode)',
    keywords: 'login google owner cashier phone tablet mode password',
    steps: [
      'App ကို ဖွင့်ပြီး <b>Google Account ဖြင့် ဝင်ရောက်မည်</b> ခလုတ်ကို နှိပ်၍ ဆိုင်ပိုင်ရှင် Gmail ဖြင့် ဝင်ရောက်ပါ။ (လိုင်းမရှိချိန် Email ဖြင့် ဝင်ပြီး Offline ဆက်သုံးနိုင်ပါသည်)',
      '<b>Owner Mode</b> တွင် အရင်းဈေး၊ အသားတင်အမြတ်၊ ဆိုင်ခွဲပေါင်းချုပ်၊ Excel ထုတ်ခြင်းနှင့် Password ပြောင်းခြင်း အားလုံးကို မြင်တွေ့ စီမံနိုင်ပါသည်။',
      '<b>Cashier Mode</b> သို့ ပြောင်းလိုက်ပါက အရင်းဈေးနှင့် အမြတ်များကို ဖျောက်ထားပေးပြီး စာရင်းပြင်/ဖျက်တိုင်း Owner Password ထည့်မှသာ ခွင့်ပြုပါသည်။',
      'အပေါ်ဘားရှိ <b>📱 Phone Mode / 📟 Tablet Mode</b> ခလုတ်ဖြင့် ဖုန်း (သို့မဟုတ်) Tablet မျက်နှာပြင်နှင့် အဆင်ပြေဆုံး ပုံစံကို တစ်ချက်နှိပ် ပြောင်းနိုင်ပါသည်။'
    ],
    tip: 'မူလ Owner Password မှာ <b>1234</b> ဖြစ်ပါသည်။ ဆိုင်စသုံးချိန်တွင် <b>⚙️ ဆိုင်ခွဲ &amp; Password</b> Tab မှ မိမိစိတ်ကြိုက် စကားဝှက်အသစ် (အနည်းဆုံး ၄ လုံး) သို့ ချက်ချင်း ပြောင်းထားပါ။'
  },
  {
    id: 'ch2',
    title: '၂။ POS အရောင်းဖွင့်နည်း (Hold Order၊ လျှော့ဈေးနှင့် ပြန်အမ်းငွေ)',
    keywords: 'pos sale cart discount cash credit kbzpay hold order',
    steps: [
      '<b>🧾 POS အရောင်း</b> Tab တွင် ကုန်ပစ္စည်းအကွက်လေးကို နှိပ်၍ (သို့မဟုတ် Barcode Scan ဖတ်၍) ခြင်းတောင်းထဲ ထည့်ပါ။',
      'အရေအတွက်များများ ရောင်းလိုပါက <b>+</b> ခလုတ်ကို အကြိမ်များစွာ နှိပ်စရာမလိုဘဲ အလယ်ရှိ <b>ဂဏန်းခလုတ်</b> ကို နှိပ်၍ တိုက်ရိုက် ရိုက်ထည့်နိုင်ပါသည်။',
      'ငွေပေးချေမှု (Cash / KBZPay / Credit) နှင့် လျှော့ဈေး (Discount)၊ ဝယ်သူပေးငွေ ရိုက်ထည့်ပါက <b>ပြန်အမ်းငွေ</b> ကို အလိုအလျောက် တွက်ပေးပါမည်။',
      'ဝယ်သူ နောက်ထပ်ပစ္စည်း ပြန်သွားယူနေချိန်တွင် <b>⏸️ ခဏဆိုင်းမည်</b> နှိပ်ထားပြီး နောက်ဝယ်သူကို အရင်ရောင်းနိုင်ပါသည်။',
      '<b>✅ အရောင်းအတည်ပြုမည် &amp; ဘောင်ချာထုတ်မည်</b> ကို နှိပ်သည်နှင့် အင်တာနက်မရှိလည်း ချက်ချင်း စာရင်းသွင်းပြီး ဘောင်ချာပွင့်လာပါမည်။'
    ],
    tip: '<b>Credit (အကြွေး)</b> ဖြင့် ရောင်းချလိုက်ပါက <b>ဝယ်သူအမည်</b> ကို တိတိကျကျ ရိုက်ထည့်ပေးပါ။ အကြွေးစာရင်းထဲ အလိုအလျောက် ဝင်သွားပါမည်။'
  },
  {
    id: 'ch3',
    title: '၃။ ပြင်ပ Barcode Scanner ချိတ်ဆက်နည်း (USB / 2.4GHz / Bluetooth)',
    keywords: 'barcode scanner bluetooth usb otg 2.4ghz xprinter sunmi zebra honeywell netum syble keyboard',
    steps: [
      '<b>Wired USB Scanner:</b> ဖုန်း/Tablet တွင် OTG ကြိုး/ခေါင်းခံ ချိတ်ပြီး Scanner USB ကို ထိုးလိုက်ရုံဖြင့် တန်းသုံးနိုင်ပါသည်။',
      '<b>2.4GHz Wireless Scanner:</b> Scanner ပါလာသော USB Dongle လေးကို OTG မှတစ်ဆင့် ဖုန်း/Tablet တွင် ထိုးပါ။',
      '<b>Bluetooth Scanner:</b> ဖုန်း <b>Settings → Bluetooth</b> တွင် Scanner ကို Pair ချိတ်ဆက်ပါ (Scanner အများစုတွင် <b>HID Mode</b> ဖြစ်ရပါမည်)။',
      'ချိတ်ဆက်ပြီးပါက <b>POS အရောင်း</b> စာမျက်နှာပေါ်တွင် Search Box ကို နှိပ်ထားစရာမလိုဘဲ ပစ္စည်း Barcode ကို တိုက်ရိုက် <b>"တီ"</b> ခနဲ ဖတ်ရုံဖြင့် ခြင်းတောင်းထဲ တန်းဝင်ပါမည်။',
      'Scanner စမ်းသပ်လိုပါက <b>⚙️ Scanner စမ်းသပ်</b> ခလုတ်ကို နှိပ်၍ အမြန်နှုန်း (Auto / Fast / Slow BT) နှင့် အသံ/တုန်ခါမှု စိတ်ကြိုက်ချိန်ညှိနိုင်ပါသည်။'
    ],
    tip: 'Scanner ချိတ်ထားချိန် <b>ဖုန်း Keyboard ပျောက်သွားပါက:</b> ဖုန်း <b>Settings → System / Languages &amp; Input → Physical Keyboard → Show on-screen keyboard</b> ကို <b>ON</b> ဖွင့်ပါ။ ထို့အပြင် Physical Keyboard ဘာသာစကားကို <b>English (US)</b> ထားပါ။'
  },
  {
    id: 'ch4',
    title: '၄။ ဖုန်း / Tablet ကင်မရာဖြင့် Barcode Scan ဖတ်နည်း',
    keywords: 'camera scan flashlight torch gallery photo continuous mode',
    steps: [
      '<b>POS အရောင်း</b> (သို့မဟုတ်) <b>ကုန်ပစ္စည်း &amp; အဝင်</b> Tab ရှိ <b>📷 Scan</b> ခလုတ်ကို နှိပ်ပါ။',
      'ပထမဆုံးအကြိမ် ဖွင့်ချိန်တွင် <b>Camera Permission → Allow</b> ကို နှိပ်ပေးပါ။',
      '<b>🔁 ဆက်တိုက် Scan: ON</b> ထားပါက ကင်မရာ မပိတ်ဘဲ ပစ္စည်း ၅ မျိုး၊ ၁၀ မျိုး ဆက်တိုက် ခြင်းတောင်းထဲ ထည့်နိုင်ပါသည်။',
      '<b>1️⃣ တစ်ခုချင်း Scan</b> ပြောင်းထားပါက ၁ ခုဖတ်ပြီးသည်နှင့် ကင်မရာ အလိုအလျောက် ပိတ်ပေးပါမည်။',
      'မှောင်နေပါက <b>🔦 မီးဖွင့်</b> ခလုတ်ကို သုံးနိုင်ပြီး Barcode ပုံဟောင်း/Viber ပုံမှ ဖတ်လိုပါက <b>🖼️ ပုံမှ Scan ဖတ်</b> ခလုတ်ကို နှိပ်နိုင်ပါသည်။'
    ],
    tip: 'UPC-A (ဂဏန်း ၁၂ လုံး) နှင့် EAN-13 (ရှေ့သုညပါ ၁၃ လုံး) တို့ကို စနစ်က အလိုအလျောက် ကိုက်ညီစစ်ဆေးပေးသောကြောင့် နိုင်ငံခြားတင်သွင်းပစ္စည်းများလည်း အဆင်ပြေစွာ ဖတ်နိုင်ပါသည်။'
  },
  {
    id: 'ch5',
    title: '၅။ ကိုယ်ပိုင် Barcode စတစ်ကာ ထုတ်နည်း &amp; Price Check Mode',
    keywords: 'label sticker print ean13 code128 generate price check ဈေးနှုန်းစစ်',
    steps: [
      'မူရင်း Barcode မပါသော ပစ္စည်းများ (ဥပမာ - စားဆီ ၁၀ ကျပ်သား၊ ကြက်ဥ၊ အထုပ်ခွဲ) အတွက် <b>ကုန်ပစ္စည်း &amp; အဝင်</b> တွင် <b>⚡ ကုဒ်ထုတ်</b> ခလုတ်ကို နှိပ်ပါက ဂဏန်း ၁၃ လုံးပါ ကိုယ်ပိုင် Barcode (200...) အလိုအလျောက် ဖန်တီးပေးပါမည်။',
      'လက်ကျန်ဇယားရှိ <b>🏷️</b> ခလုတ် (သို့မဟုတ် အားလုံးစုထုတ်ရန် <b>🏷️ စတစ်ကာထုတ်မည်</b>) ကို နှိပ်ပြီး ထုတ်မည့် အရေအတွက် (Copies) ရွေးကာ Print ထုတ်ကပ်နိုင်ပါသည်။',
      '<b>POS အရောင်း</b> အပေါ်ဘားရှိ <b>💰 ဈေးစစ် Mode</b> ကို ဖွင့်ထားပြီး Barcode Scan ဖတ်ပါက ခြင်းတောင်းထဲ မထည့်ဘဲ <b>ရောင်းဈေး၊ လက်ကျန်နှင့် သက်တမ်းကုန်ရက်</b> ကိုသာ ဖန်သားပြင်ကြီးကြီးဖြင့် ပြသပေးပါသည်။'
    ],
    tip: 'စတစ်ကာ ၁ မျိုးတည်း ထုတ်ချိန်တွင် <b>⬇️ SVG သိမ်းမည်</b> ဖြင့် ဖုန်းထဲ သိမ်းပြီး ပြင်ပ Label Printer App များဖြင့်လည်း ထုတ်နိုင်ပါသည်။'
  },
  {
    id: 'ch6',
    title: '၆။ အဝင်စာရင်း၊ ဖာ/ဒါဇင်/ပိဿာ ခွဲရောင်း၊ သက်တမ်းကုန်ရက် &amp; ပျက်စီးစာရင်း',
    keywords: 'inventory stock purchase split carton dozen viss expiry damage',
    steps: [
      '<b>🛒 ကုန်ပစ္စည်း &amp; အဝင်</b> Tab ရှိ <b>⚡ ကုန်စုံဆိုင်ပစ္စည်းအစုံ (၃၆ မျိုး) ၁-ချက်နှိပ်ထည့်မည်</b> ဖြင့် အခြေခံပစ္စည်းများကို ချက်ချင်း ထည့်နိုင်ပါသည်။',
      'ပစ္စည်းအသစ် ထည့်ချိန်တွင် <b>Barcode</b> အကွက်ကို နှိပ်ပြီး Scanner ဖြင့် တစ်ချက်ဖတ်ထားပါက နောင်ရောင်းချိန် အလွယ်တကူ Scan ရောင်းနိုင်ပါသည်။',
      '<b>📦 ခွဲရောင်း:</b> ၁ ဖာ (သို့) ၁ ပိဿာ (သို့) ၁ ဒါဇင် အဝင်သွင်းထားပြီး <b>📦 ခွဲရောင်း</b> နှိပ်၍ ၁ ထုပ် / ၁၀ ကျပ်သားသို့ အရင်းဈေးအချိုးကျ ခွဲထုတ်နိုင်ပါသည်။',
      '<b>သက်တမ်းကုန်ရက် (Expiry):</b> ရက် ၃၀ အတွင်း သက်တမ်းကုန်မည့် ပစ္စည်းများကို POS ကတ်နှင့် KPI အကွက်တွင် အလိုအလျောက် သတိပေးပါသည်။',
      '<b>⚠️ ပျက်စီး / သက်တမ်းကုန်</b> Tab တွင် ပျက်စီးမှု/သက်တမ်းလွန်များ မှတ်တမ်းတင်ပါက လက်ကျန်မှ အလိုအလျောက် နုတ်ပြီး အမြတ်တွက်ချက်မှုထဲ တိတိကျကျ ထည့်တွက်ပေးပါသည်။'
    ],
    tip: 'အဝင်စာရင်း၊ ရောင်းဈေးနှင့် ဘောင်ချာများကို ပြင်/ဖျက်လိုပါက <b>Owner Password</b> ဖြင့်သာ ပြင်ဆင်ခွင့်ရှိပါသည်။'
  },
  {
    id: 'ch7',
    title: '၇။ ဘောင်ချာထုတ်နည်း (Bluetooth / Wi-Fi / USB Printer &amp; Viber)',
    keywords: 'receipt print printer bluetooth wifi usb viber',
    steps: [
      'အရောင်းအတည်ပြုပြီးသည်နှင့် ဘောင်ချာပုံစံ ပွင့်လာပါမည်။ (ဘောင်ချာဟောင်းများကိုလည်း အောက်ခြေမှတ်တမ်းဇယားမှ <b>🖨️ ဘောင်ချာ</b> နှိပ်၍ ပြန်ထုတ်နိုင်ပါသည်)',
      '<b>🔵 Bluetooth Printer ဖြင့် တိုက်ရိုက်ထုတ်မည်:</b> Thermal 58mm / 80mm Bluetooth Printer အား ဖုန်း Bluetooth တွင် အရင် Pair လုပ်ထားပြီး နှိပ်ထုတ်ပါ။',
      '<b>🖨️ Wi-Fi / USB / Android Printer:</b> စက်ပစ္စည်း၏ System Print မှတစ်ဆင့် Wi-Fi / USB / A4 Printer များဖြင့် ထုတ်နိုင်ပါသည်။',
      '<b>📲 Viber / Messenger သို့ ပို့မည်:</b> စာရွက်မလိုဘဲ Customer ဖုန်းထဲသို့ ဘောင်ချာစာသား တိုက်ရိုက်ပို့ပေးနိုင်ပါသည်။'
    ],
    tip: 'Bluetooth Printer ချိတ်ဆက်မှု အခက်အခဲရှိပါက Printer စက်တွင် စက္ကူအလုံအလောက် ရှိ/မရှိနှင့် ဖုန်း Bluetooth / Location ခွင့်ပြုချက် ဖွင့်ထား/မထား စစ်ဆေးပါ။'
  },
  {
    id: 'ch8',
    title: '၈။ ဆိုင်ခွဲစီမံခြင်း၊ Stock လွှဲပြောင်း၊ စရိတ်၊ အကြွေးနှင့် Excel ထုတ်နည်း',
    keywords: 'branch transfer expense credit receivable excel report backup',
    steps: [
      '<b>⚙️ ဆိုင်ခွဲ &amp; Password</b> Tab တွင် ဆိုင်ခွဲအရေအတွက်ကို မိမိစိတ်ကြိုက် ထပ်တိုး / အမည်ပြင် / ဖျက်နိုင်ပါသည်။',
      '<b>🚚 ဆိုင်ခွဲလွှဲပြောင်း</b> Tab ဖြင့် ဆိုင်(၁) မှ ဆိုင်(၂) သို့ ပစ္စည်းလွှဲပါက နှစ်ဆိုင်လုံး၏ လက်ကျန် အလိုအလျောက် တိုး/လျော့ ပေးပါသည်။',
      '<b>💸 စရိတ် &amp; အကြွေး</b> Tab တွင် မီတာခ/ကားခ စရိတ်များနှင့် Customer အကြွေး <b>ခွဲဆပ် / အပြေဆပ်</b> မှတ်တမ်းများ သိမ်းဆည်းနိုင်ပါသည်။',
      '<b>📊 Excel ထုတ်မည်:</b> အပေါ်ဘား (သို့) ပေါင်းချုပ် Report မှ နှိပ်လိုက်ပါက <b>Barcode ကော်လံအပါအဝင်</b> ဆိုင်တစ်ဆိုင်ချင်းစီနှင့် ပေါင်းချုပ်စာရင်း Excel (`.xlsx`) ဖိုင် ထွက်လာပါမည်။'
    ],
    tip: 'လကုန်တိုင်း Excel ဖိုင်တစ်ကြိမ် ထုတ်သိမ်းထားခြင်းဖြင့် မိမိစာရင်းများကို ဖုန်း/Google Drive ထဲတွင် အပိုအရန် (Backup) အဖြစ် အမြဲသိမ်းဆည်းနိုင်ပါသည်။'
  },
  {
    id: 'ch9',
    title: '၉။ Internet ပိတ်ထားချိန် Offline သုံးနည်းနှင့် Cloud Sync',
    keywords: 'offline online sync internet backup',
    steps: [
      'မီးပျက်ခြင်း၊ အင်တာနက်လိုင်း ပြတ်ခြင်း ဖြစ်ပေါ်ပါက အပေါ်ဘားတွင် <b>● Offline</b> ဟု ပြသနေပါမည်။',
      'ထိုအချိန်တွင်ပင် <b>Barcode Scan၊ အရောင်းအဝယ်၊ အဝင်အထွက်၊ ပျက်စီးစာရင်းနှင့် ဘောင်ချာထုတ်ခြင်း</b> အားလုံးကို ပုံမှန်အတိုင်း ချက်ချင်း ဆက်လုပ်နိုင်ပါသည်။',
      'Internet ပြန်ဖွင့်လိုက်သည်နှင့် ဖုန်းထဲတွင် သိမ်းထားသမျှ စာရင်းအားလုံးကို Cloud ထဲသို့ အလိုအလျောက် <b>Sync</b> ပြန်တင်ပေးပါသည်။'
    ],
    tip: 'Offline ရောင်းချထားစဉ် အပေါ်ဘားတွင် <b>Offline (3)</b> ကဲ့သို့ နံပါတ်ပြနေပါက Sync တင်ရန်ကျန်သော စာရင်းအရေအတွက် ဖြစ်ပါသည်။ <b>Internet ပြန်ဖွင့်ပြီး ခဏစောင့်ပါက ● Sync</b> ဖြစ်သွားပါမည် — Sync မပြီးမီ App Data ကို Clear မလုပ်ပါနှင့်။'
  }
];

const FAQ_ITEMS = [
  {
    q: 'Q: Barcode Scanner ချိတ်ထားပြီးနောက် ဖုန်းပေါ်က Keyboard ပျောက်သွားပါတယ်။ ဘယ်လိုပြန်ဖော်ရမလဲ?',
    a: 'ဖုန်း Settings → System (သို့) General Management → Languages & Input → Physical Keyboard → Show on-screen keyboard (Use on-screen keyboard) ကို ON ဖွင့်ပေးပါ။'
  },
  {
    q: 'Q: Scanner ဖတ်လိုက်တဲ့အခါ ၈၈၅၀... အစား မြန်မာဂဏန်း ၈၈၅၀... ဝင်နေပြီး ရှာမတွေ့ဖြစ်နေပါတယ်။',
    a: 'ဤ App က မြန်မာဂဏန်း ၀–၉ ကို 0–9 အဖြစ် အလိုအလျောက် ပြောင်းဖတ်ပေးပါသည်။ သို့သော် အကောင်းဆုံးရလဒ်အတွက် ဖုန်း Physical Keyboard ဘာသာစကားကို English (US) ပြောင်းထားပါ။'
  },
  {
    q: 'Q: Bluetooth Scanner နဲ့ Scan ဖတ်လိုက်ရင် စာလုံးအကုန်မဝင်ဘဲ ပြတ်နေပါတယ်။',
    a: 'POS အရောင်းရှိ ⚙️ Scanner ခလုတ်ကို နှိပ်ပြီး Speed Mode ကို Auto မှ <b>Slow (175ms)</b> သို့ ပြောင်း၍ သိမ်းဆည်းပါ။'
  },
  {
    q: 'Q: ဖုန်းကင်မရာ Scan နှိပ်ရင် မပွင့်ဘဲ Error ပြနေပါတယ်။',
    a: 'ဖုန်း Settings → Apps → Simple Grocery POS → Permissions → Camera → <b>Allow only while using the app</b> ရွေးချယ်ပြီး App ကို ပြန်ဖွင့်ပါ။'
  },
  {
    q: 'Q: Barcode Scan ဖတ်လိုက်ရင် ခြင်းတောင်းထဲ ၂ ခုဆင့်တိုးသွားပါတယ်။',
    a: 'Scanner စက်အချို့သည် ခလုတ်တစ်ချက်နှိပ်လျှင် Suffix နှစ်ခါ ပို့တတ်ပါသည်။ ဤ App တွင် 260ms Double-Scan Guard ထည့်ထားပြီးဖြစ်သော်လည်း ဆက်ဖြစ်နေပါက Scanner စက်၏ User Manual မှ "Reset Factory Defaults" QR ကုဒ်ကို ဖတ်ပေးပါ။'
  },
  {
    q: 'Q: ရှာဖွေသည့်အကွက် (Search Box) တွင် စာရိုက်နေစဉ် Keyboard ပျောက်သွားပါသလား?',
    a: 'မပျောက်ပါ။ Search Input တွင် စာရိုက်ချိန် ပစ္စည်းကတ်ပြားများကိုသာ ပြန်ဆွဲပေးသည့် စနစ်ဖြင့် တည်ဆောက်ထားပါသည်။'
  }
];

export function renderGuideBookHTML(searchQuery = '') {
  const q = String(searchQuery || '').trim().toLowerCase();
  const chapters = GUIDE_CHAPTERS.filter((ch) => {
    if (!q) return true;
    const blob = `${ch.title} ${ch.keywords} ${ch.steps.join(' ')} ${ch.tip}`.toLowerCase();
    return blob.includes(q);
  });
  const faqs = FAQ_ITEMS.filter((f) => {
    if (!q) return true;
    return `${f.q} ${f.a}`.toLowerCase().includes(q);
  });

  return `
    ${renderContactCardHTML('📞 သက်တမ်းတိုးရန်နှင့် အကူအညီ ဆက်သွယ်ရန်')}

    <div class="card">
      <div class="card-title">
        <span>📖 Simple Grocery POS အသုံးပြုနည်း လမ်းညွှန်စာအုပ်</span>
        <span class="badge badge-active">Owner &amp; Cashier Guide</span>
      </div>
      <div class="field" style="margin-bottom:10px;">
        <input id="guide-search-inp" type="text" placeholder="🔍 လမ်းညွှန် ရှာဖွေရန် (ဥပမာ - Barcode, Printer, Offline, Password)..." value="${esc(searchQuery)}" />
      </div>

      <div id="guide-list-area">
        ${chapters.length === 0 && faqs.length === 0
          ? `<p style="font-size:12.5px; color:#64748b;">ရှာဖွေသော ခေါင်းစဉ် မတွေ့ပါ</p>`
          : chapters.map((ch, idx) => `
            <details class="guide-card" ${idx === 0 || q ? 'open' : ''}>
              <summary><span>${ch.title}</span><span>▾</span></summary>
              <div class="guide-body">
                ${ch.steps.map((st, sIdx) => `<div class="guide-step"><b>${sIdx + 1}.</b> ${st}</div>`).join('')}
                ${ch.tip ? `<div class="guide-tip">💡 <b>အကြံပြုချက်:</b> ${ch.tip}</div>` : ''}
              </div>
            </details>
          `).join('')}

        ${faqs.length > 0 ? `
          <details class="guide-card" ${q ? 'open' : ''}>
            <summary><span>❓ အမေးများသော ပြဿနာများနှင့် ဖြေရှင်းနည်း (FAQ)</span><span>▾</span></summary>
            <div class="guide-body">
              ${faqs.map((f) => `
                <div class="faq-item">
                  <div style="font-weight:800; color:#0f172a;">${f.q}</div>
                  <div style="color:#334155; margin-top:2px;">${f.a}</div>
                </div>
              `).join('')}
            </div>
          </details>
        ` : ''}
      </div>
    </div>
  `;
}

export function bindGuideEvents(container, toastFn) {
  if (!container) return;
  container.querySelectorAll('[data-copy-phone]').forEach((btn) => {
    btn.onclick = async () => {
      const phone = btn.dataset.copyPhone;
      try {
        await navigator.clipboard.writeText(phone);
        if (toastFn) toast(`📋 ဖုန်းနံပါတ် (${phone}) Copy ကူးပြီးပါပြီ`);
      } catch (e) {
        if (toastFn) toast(`☎️ ${phone}`);
      }
    };
  });

  const inp = container.querySelector('#guide-search-inp');
  if (inp) {
    inp.addEventListener('input', (e) => {
      const q = e.target.value;
      const listEl = container.querySelector('#guide-list-area');
      if (!listEl) return;
      const ql = q.trim().toLowerCase();
      const chapters = GUIDE_CHAPTERS.filter((ch) => !ql || `${ch.title} ${ch.keywords} ${ch.steps.join(' ')} ${ch.tip}`.toLowerCase().includes(ql));
      const faqs = FAQ_ITEMS.filter((f) => !ql || `${f.q} ${f.a}`.toLowerCase().includes(ql));
      listEl.innerHTML = (chapters.length === 0 && faqs.length === 0)
        ? `<p style="font-size:12.5px; color:#64748b;">ရှာဖွေသော ခေါင်းစဉ် မတွေ့ပါ</p>`
        : `
          ${chapters.map((ch, idx) => `
            <details class="guide-card" ${idx === 0 || ql ? 'open' : ''}>
              <summary><span>${ch.title}</span><span>▾</span></summary>
              <div class="guide-body">
                ${ch.steps.map((st, sIdx) => `<div class="guide-step"><b>${sIdx + 1}.</b> ${st}</div>`).join('')}
                ${ch.tip ? `<div class="guide-tip">💡 <b>အကြံပြုချက်:</b> ${ch.tip}</div>` : ''}
              </div>
            </details>
          `).join('')}
          ${faqs.length > 0 ? `
            <details class="guide-card" ${ql ? 'open' : ''}>
              <summary><span>❓ အမေးများသော ပြဿနာများနှင့် ဖြေရှင်းနည်း (FAQ)</span><span>▾</span></summary>
              <div class="guide-body">
                ${faqs.map((f) => `
                  <div class="faq-item">
                    <div style="font-weight:800; color:#0f172a;">${f.q}</div>
                    <div style="color:#334155; margin-top:2px;">${f.a}</div>
                  </div>
                `).join('')}
              </div>
            </details>
          ` : ''}
        `;
    });
  }
}

export function openQuickGuideModal(toastFn) {
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-box wide">
      <div class="card-title">
        <span>📖 အသုံးပြုနည်း လမ်းညွှန် &amp; ဆက်သွယ်ရန်</span>
        <button id="qg-close" class="btn btn-xs btn-outline">✕ ပိတ်မည်</button>
      </div>
      <div id="qg-body">${renderGuideBookHTML('')}</div>
    </div>
  `;
  document.body.appendChild(modal);
  bindGuideEvents(modal.querySelector('#qg-body'), toastFn);
  modal.querySelector('#qg-close').onclick = () => modal.remove();
  modal.onclick = (e) => {
    if (e.target === modal) modal.remove();
  };
}

// END OF src/guide.js
