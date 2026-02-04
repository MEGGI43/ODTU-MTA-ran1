import React, { useState, useEffect } from 'react';

export default function App() {
  // --- AYARLAR ---
  const [reservationType, setReservationType] = useState('atolye');
  const [selectedDate, setSelectedDate] = useState(null);
  
  // Saat ve Slotlar
  const [startHour, setStartHour] = useState(''); 
  const [endHour, setEndHour] = useState('');     
  const [meetingSlot, setMeetingSlot] = useState(null);

  const [userType, setUserType] = useState('bireysel'); 
  const [dates, setDates] = useState([]);
  const [isNightOwl, setIsNightOwl] = useState(false);
  
  // Kurallar kabul edildi mi?
  const [rulesAccepted, setRulesAccepted] = useState(false);

  // Form Verileri
  const [formData, setFormData] = useState({
    name: '', email: '', phone: '',
    role: 'standart', teamName: '', pax: 1, note: ''
  });

  // --- 1. SİHİRLİ HAFIZA (LOCALSTORAGE) ---
  useEffect(() => {
    const kayitliVeri = localStorage.getItem('kullaniciBilgileri');
    if (kayitliVeri) {
      setFormData(JSON.parse(kayitliVeri)); 
    }

    const bugun = new Date();
    const gunler = [];
    for (let i = 0; i < 10; i++) {
      const yeniGun = new Date(bugun);
      yeniGun.setDate(bugun.getDate() + i);
      gunler.push(yeniGun);
    }
    setDates(gunler);
    setSelectedDate(gunler[0]);
  }, []);

  const handleInputChange = (field, value) => {
    const yeniVeri = { ...formData, [field]: value };
    setFormData(yeniVeri);
    if (['name', 'email', 'phone', 'role', 'note'].includes(field)) {
      localStorage.setItem('kullaniciBilgileri', JSON.stringify(yeniVeri));
    }
  };

  // --- SAAT LİSTELERİ ---
  const workshopHours = [];
  for (let i = 9; i <= 23; i++) {
    workshopHours.push(i < 10 ? `0${i}:00` : `${i}:00`);
  }

  const meetingRoomSlots = [
    "09:00 - 11:00", "11:00 - 13:00", "13:00 - 15:00",
    "15:00 - 17:00", "17:00 - 19:00", "18:00 - 20:00"
  ];

  // --- 2. GOOGLE TAKVİM LİNKİ OLUŞTURUCU ---
  const takvimLinkiOlustur = () => {
    const baslik = reservationType === 'atolye' ? 'Atölye Rezervasyonu' : 'Toplantı Odası';
    const detay = `Kişi: ${formData.name}, Tip: ${userType}`;
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(baslik)}&details=${encodeURIComponent(detay)}`;
  };

  // --- 3. REZERVASYONU TAMAMLA VE GÖNDER (GOOGLE SHEETS) ---
  const rezervasyonuTamamla = (e) => {
    e.preventDefault();

    // Verileri paketle
    const veriPaketi = {
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      userType: userType, 
      date: selectedDate ? selectedDate.toLocaleDateString('tr-TR') : '',
      time: reservationType === 'atolye' ? `${startHour} - ${endHour}` : meetingSlot,
      note: formData.note,
      isNightOwl: isNightOwl
    };

    const onay = window.confirm("Bilgiler doğru mu? Rezervasyonu onaylıyor musunuz?");
    if (!onay) return;

    // **********************************************************
    // DİKKAT: AŞAĞIDAKİ YERE KENDİ APPS SCRIPT LINKINI YAPIŞTIR
    // **********************************************************
    const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwyalA56c2-pcMSuCo1UufbMmc0jCWQfs2MCWPWWRH9DucYitaNzlKvxljD587Y3PQBNw/exec"; 
    
    // Veriyi Google'a fırlat
    fetch(GOOGLE_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors", 
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(veriPaketi),
    })
    .then(() => {
      alert("✅ BAŞVURUNUZ ALINDI!\nYönetici onayından sonra size mail gelecektir.");
      
      const calLink = takvimLinkiOlustur();
      if(window.confirm("Takviminize eklemek ister misiniz?")) {
        window.open(calLink, '_blank');
      }
    })
    .catch((error) => {
      console.error("Hata:", error);
      alert("Bir sorun oluştu. Lütfen tekrar deneyin.");
    });
  };

  // Geçerlilik Kontrolü
  let isValidTime = false;
  if (reservationType === 'atolye') {
    isValidTime = startHour && endHour && (parseInt(endHour) > parseInt(startHour));
  } else {
    isValidTime = meetingSlot !== null;
  }
  
  const isFormValid = formData.name && formData.email && formData.phone && isValidTime && rulesAccepted;

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto', padding: '20px', fontFamily: 'sans-serif', color: '#333' }}>
      
      <div style={{ textAlign: 'center', marginBottom: '20px' }}>
        <h1 style={{ fontSize: '24px', marginBottom: '5px' }}>Rezervasyon Sistemi</h1>
        <p style={{ color: '#666' }}>Bilgileriniz tarayıcınızda otomatik hatırlanır.</p>
      </div>

      <form onSubmit={rezervasyonuTamamla}>

        {/* TERCİH */}
        <div style={{ display: 'flex', background: '#e0e0e0', padding: '5px', borderRadius: '10px', marginBottom: '20px' }}>
          <button type="button" onClick={() => { setReservationType('atolye'); setMeetingSlot(null); }} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 'bold', backgroundColor: reservationType === 'atolye' ? '#fff' : 'transparent', color: reservationType === 'atolye' ? '#000' : '#666' }}>🛠️ Atölye</button>
          <button type="button" onClick={() => { setReservationType('toplanti'); setStartHour(''); setEndHour(''); setIsNightOwl(false); }} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 'bold', backgroundColor: reservationType === 'toplanti' ? '#fff' : 'transparent', color: reservationType === 'toplanti' ? '#000' : '#666' }}>🤝 Toplantı Odası</button>
        </div>
        
        {/* KİŞİSEL BİLGİLER */}
        <div style={{ background: '#f8f9fa', padding: '20px', borderRadius: '12px', marginBottom: '20px', border: '1px solid #e9ecef' }}>
          <label style={{ display: 'block', marginBottom: '10px', fontWeight: 'bold' }}>1. Kimlik Bilgileri</label>
          
          <div style={{ display: 'flex', gap: '5px', marginBottom: '15px' }}>
            {['bireysel', 'takim', 'girisim'].map((tip) => (
              <button key={tip} type="button" onClick={() => setUserType(tip)} style={{ flex: 1, padding: '8px', borderRadius: '6px', border: '1px solid', cursor: 'pointer', borderColor: userType === tip ? '#000' : '#ddd', backgroundColor: userType === tip ? '#000' : '#fff', color: userType === tip ? '#fff' : '#666', fontSize: '14px' }}>
                {tip === 'takim' ? 'Takım' : tip === 'girisim' ? 'Girişim' : 'Bireysel'}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <input type="text" placeholder="Ad Soyad" value={formData.name} required onChange={e => handleInputChange('name', e.target.value)} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ccc' }} />
            
            <div style={{ display: 'flex', gap: '10px' }}>
              <input type="email" placeholder="E-posta" value={formData.email} required onChange={e => handleInputChange('email', e.target.value)} style={{ flex: 1, padding: '10px', borderRadius: '6px', border: '1px solid #ccc' }} />
              <input type="tel" placeholder="Telefon" value={formData.phone} required onChange={e => handleInputChange('phone', e.target.value)} style={{ flex: 1, padding: '10px', borderRadius: '6px', border: '1px solid #ccc' }} />
            </div>

            {userType === 'bireysel' && (
               <select value={formData.role} onChange={e => handleInputChange('role', e.target.value)} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ccc', backgroundColor: '#fff' }}>
                 <option value="standart">👤 Sivil / Standart Kullanıcı</option>
                 <option value="akademik">🎓 Öğrenci / Akademisyen</option>
               </select>
            )}

            {(userType === 'takim' || userType === 'girisim') && (
              <div style={{ display: 'flex', gap: '10px', marginTop: '5px' }}>
                <input type="text" placeholder={userType === 'girisim' ? "Girişim Adı" : "Takım Adı"} onChange={e => handleInputChange('teamName', e.target.value)} style={{ flex: 2, padding: '10px', borderRadius: '6px', border: '1px solid #ccc' }} />
                <input type="number" placeholder="Kişi Sayısı" min="2" onChange={e => handleInputChange('pax', e.target.value)} style={{ flex: 1, padding: '10px', borderRadius: '6px', border: '1px solid #ccc' }} />
              </div>
            )}
          </div>
        </div>

        {/* TARİH VE SAAT */}
        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', marginBottom: '10px', fontWeight: 'bold' }}>2. Tarih ve Saat</label>
          <div style={{ display: 'flex', overflowX: 'auto', gap: '8px', paddingBottom: '10px', marginBottom: '15px' }}>
            {dates.map((date, index) => (
              <button key={index} type="button" onClick={() => setSelectedDate(date)} style={{ minWidth: '60px', padding: '8px 4px', borderRadius: '8px', border: '1px solid', cursor: 'pointer', backgroundColor: selectedDate === date ? '#e3f2fd' : '#fff', borderColor: selectedDate === date ? '#2196f3' : '#ddd', textAlign: 'center' }}>
                <div style={{ fontSize: '11px', color: '#666' }}>{date.toLocaleDateString('tr-TR', { weekday: 'short' })}</div>
                <div style={{ fontSize: '16px', fontWeight: 'bold' }}>{date.getDate()}</div>
              </button>
            ))}
          </div>

          <div style={{ padding: '15px', backgroundColor: reservationType === 'atolye' ? '#e8f5e9' : '#fff3e0', borderRadius: '8px', border: '1px solid #ddd' }}>
            {reservationType === 'atolye' ? (
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <select value={startHour} onChange={(e) => setStartHour(e.target.value)} style={{ flex: 1, padding: '8px', borderRadius: '4px' }}>
                  <option value="">Başlangıç</option>
                  {workshopHours.map(h => <option key={h} value={h}>{h}</option>)}
                </select>
                <span>➝</span>
                <select value={endHour} onChange={(e) => setEndHour(e.target.value)} style={{ flex: 1, padding: '8px', borderRadius: '4px' }}>
                  <option value="">Bitiş</option>
                  {workshopHours.map(h => <option key={h} value={h} disabled={startHour && parseInt(h) <= parseInt(startHour)}>{h}</option>)}
                </select>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                {meetingRoomSlots.map((slot) => (
                  <button key={slot} type="button" onClick={() => setMeetingSlot(slot)} style={{ padding: '8px', borderRadius: '4px', border: '1px solid', backgroundColor: meetingSlot === slot ? '#ff9800' : '#fff', color: meetingSlot === slot ? '#fff' : '#e65100', cursor: 'pointer' }}>{slot}</button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* NOTLAR */}
        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>3. Notlar</label>
          <textarea 
            placeholder="Varsa özel istekleriniz..." 
            value={formData.note}
            onChange={e => handleInputChange('note', e.target.value)}
            style={{ width: '100%', height: '60px', padding: '10px', borderRadius: '6px', border: '1px solid #ccc', fontFamily: 'sans-serif' }}
          />
        </div>

        {/* GECE ÇALIŞMASI */}
        {reservationType === 'atolye' && (
          <div style={{ marginBottom: '20px', padding: '10px', border: '1px dashed #6f42c1', borderRadius: '8px', backgroundColor: '#f3f0ff' }}>
            <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', gap: '10px' }}>
              <input type="checkbox" checked={isNightOwl} onChange={(e) => setIsNightOwl(e.target.checked)} />
              <span style={{ fontWeight: 'bold', color: '#6f42c1', fontSize: '14px' }}>🌙 Gece Çalışması Talep Et</span>
            </label>
          </div>
        )}

        {/* KURALLAR VE ONAY */}
        <div style={{ marginBottom: '20px', display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
          <input 
            type="checkbox" 
            id="rules" 
            checked={rulesAccepted} 
            onChange={e => setRulesAccepted(e.target.checked)}
            style={{ marginTop: '4px', width: '18px', height: '18px' }}
          />
          <label htmlFor="rules" style={{ fontSize: '13px', color: '#555', cursor: 'pointer' }}>
            Atölye kullanım kurallarını okudum. Çalışma alanımı temiz bırakacağımı ve ekipmanlara zarar vermeyeceğimi taahhüt ediyorum.
          </label>
        </div>

        {/* GÖNDER BUTONU */}
        <button type="submit" disabled={!isFormValid} style={{ width: '100%', padding: '15px', backgroundColor: '#000', color: '#fff', fontSize: '16px', fontWeight: 'bold', border: 'none', borderRadius: '8px', cursor: 'pointer', opacity: isFormValid ? 1 : 0.5 }}>
          {isFormValid ? 'Rezervasyonu Tamamla' : 'Lütfen Formu ve Onayı Tamamlayın'}
        </button>

      </form>
    </div>
  );
}