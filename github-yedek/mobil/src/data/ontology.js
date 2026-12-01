// Kavram sözlüğü (web/index.html'deki NEURO_ONTOLOGY). Emoji ikonlar yerine SVG ikon adları kullanılır (src/ui/Icon.js).
export const NN = 'https://neurosciencenews.com/';
export const NEURO_ONTOLOGY = {
  hubs: {
    "Bellek": { color:"#8b7cf6", icon:"brain", keywords:["memory","memories","recall","forgetting","amnesia","episodic"], desc:"Kodlama, pekiştirme ve hatırlama sistemleri." },
    "Nöroplastisite": { color:"#f472b6", icon:"zap", keywords:["plasticity","rewire","synapse","synaptic","learning","myelin","development"], desc:"Beynin deneyimle ve gelişimle kendini yeniden düzenleme kapasitesi." },
    "Bilişsel Süreçler": { color:"#60a5fa", icon:"target", keywords:["cognition","cognitive","attention","decision","perception","language","speech","conscious","vision","hearing"], desc:"Dikkat, algı, dil, karar ve sosyal biliş." },
    "Duygu ve Stres": { color:"#fb7185", icon:"pulse", keywords:["stress","anxiety","depression","trauma","fear","emotion","panic","mental health","addiction","bipolar","mood","psychiatric"], desc:"Limbik tepkiler, stres ekseni, bağımlılık ve ruh sağlığı." },
    "Uyku ve Ritim": { color:"#b197fc", icon:"moon", keywords:["sleep","circadian","insomnia","dream","rem","nap"], desc:"Uyku mimarisi ve biyolojik ritimler." },
    "Hesaplamalı Sinirbilim": { color:"#2dd4bf", icon:"cpu", keywords:[" ai ","artificial intelligence","neural network","computational","spiking","machine learning","chatbot","algorithm","model"], desc:"Beynin matematiksel modelleri, haritalama ve yapay zeka ile kesişimi." },
    "Nörodejenerasyon": { color:"#fb923c", icon:"hourglass", keywords:["alzheimer","dementia","parkinson","neurodegenerat","aging","ageing"], desc:"Alzheimer, Parkinson ve yaşlanmayla ilişkili nöron kaybı." },
    "Genetik ve Metabolizma": { color:"#7ed957", icon:"dna", keywords:["gene","genetic","dna","mutation","metabolic","bmi","obesity","insulin","hormone"], desc:"Genlerin, hormonların ve vücut metabolizmasının beyne etkisi." },
    "Klinik Nöroloji": { color:"#e879f9", icon:"hospital", keywords:["stroke","epilepsy","seizure","migraine","glaucoma","covid","clinical trial"], desc:"İnme, epilepsi, migren ve diğer nörolojik tablolar." }
  },
  children: {
    "Hipokampus": { parent:"Bellek", color:"#34d399", keywords:["hippocamp"], desc:"Epizodik bellek ve uzamsal navigasyon merkezi." },
    "Çalışma Belleği": { parent:"Bellek", color:"#fbbf24", keywords:["working memory","short-term memor"], desc:"Bilgiyi kısa süre aklımızda tutup kullanma sistemi." },
    "Prefrontal Korteks": { parent:"Bilişsel Süreçler", color:"#34d399", keywords:["prefrontal","frontal cortex","executive"], desc:"Planlama, dürtü kontrolü ve yürütücü işlevler." },
    "Motor Korteks": { parent:"Bilişsel Süreçler", color:"#34d399", keywords:["motor cortex","movement"], desc:"Hareketi planlayan ve yöneten kortikal bölge." },
    "Karar Verme": { parent:"Bilişsel Süreçler", color:"#fbbf24", keywords:["decision","risk","choice"], desc:"Seçenekleri tartma ve risk alma süreçleri." },
    "Sosyal Biliş": { parent:"Bilişsel Süreçler", color:"#fbbf24", keywords:["social","empathy","forgive","cooperat"], desc:"Empati, sosyal yargı ve başkalarının zihnini anlama." },
    "Bilinç": { parent:"Bilişsel Süreçler", color:"#fbbf24", keywords:["conscious"], desc:"Öznel deneyim ve farkındalık." },
    "Görme & Algı": { parent:"Bilişsel Süreçler", color:"#34d399", keywords:["vision","visual","illusion","retina","eye"], desc:"Görsel bilginin işlenmesi, retina ve yanılsamalar." },
    "İşitme & Ses": { parent:"Bilişsel Süreçler", color:"#34d399", keywords:["hearing","auditory","sound","pitch"], desc:"İşitsel sistem ve ses algısı." },
    "Dil": { parent:"Bilişsel Süreçler", color:"#fbbf24", keywords:["language","speech","voice","reading"], desc:"Konuşma, okuma ve dil işleme." },
    "Dikkat & DEHB": { parent:"Bilişsel Süreçler", color:"#fbbf24", keywords:["adhd","attention"], desc:"Dikkat düzenlemesi ve DEHB." },
    "Amigdala & Hipotalamus": { parent:"Duygu ve Stres", color:"#34d399", keywords:["amygdala","hypothalam"], desc:"Tehdit algısı ve stres yanıtı merkezleri." },
    "Depresyon & Kaygı": { parent:"Duygu ve Stres", color:"#fbbf24", keywords:["depression","anxiety","loneliness"], desc:"Duygudurum ve kaygı süreçleri." },
    "Travma & TSSB": { parent:"Duygu ve Stres", color:"#fbbf24", keywords:["trauma","ptsd"], desc:"Travmatik deneyimler ve travma sonrası stres." },
    "Madde Kullanımı": { parent:"Duygu ve Stres", color:"#fbbf24", keywords:["cannabis","thc","addict","alcohol","cocaine","nicotine","drug"], desc:"Bağımlılık ve madde etkileri." },
    "Bipolar Bozukluk": { parent:"Duygu ve Stres", secondaryParent:"Uyku ve Ritim", color:"#fbbf24", keywords:["bipolar"," mania"," manic","hypomani","lithium","mood stabiliz","mood swing","mood episode"], desc:"Mani ve depresyon dönemleri arasında gidip gelen duygudurum bozukluğu; lityum, uyku ritmi ve genetikle yakından ilişkili." },
    "Şizofreni & Psikoz": { parent:"Duygu ve Stres", color:"#fbbf24", keywords:["schizophren","psychosis","psychotic","delusion","hallucinat"], desc:"Sanrı ve varsanılarla gerçeklik algısını etkileyen psikotik bozukluklar." },
    "Beden İmajı": { parent:"Duygu ve Stres", color:"#fbbf24", keywords:["body image"], desc:"Bedenin algılanışı ve değerlendirilmesi." },
    "Dopamin Sistemi": { parent:"Duygu ve Stres", secondaryParent:"Nörodejenerasyon", color:"#34d399", keywords:["dopamin","reward"], desc:"Ödül, motivasyon ve hareketle ilişkili nörotransmitter sistemi." },
    "Beyin Bağlantısı": { parent:"Nöroplastisite", secondaryParent:"Nörodejenerasyon", color:"#34d399", keywords:["connectivity","wiring","connectome"], desc:"Beyin bölgeleri arasındaki işlevsel bağlantı ağı." },
    "Sinaptik Plastisite": { parent:"Nöroplastisite", color:"#fbbf24", keywords:["synaptic","ltp","learning rule"], desc:"Sinapsların deneyimle güçlenmesi veya zayıflaması." },
    "Miyelin & Glia": { parent:"Nöroplastisite", secondaryParent:"Nörodejenerasyon", color:"#34d399", keywords:["myelin","oligodendro","astrocyt","glia"], desc:"Sinir liflerini saran miyelin ve destek hücreleri." },
    "Beyin Gelişimi": { parent:"Nöroplastisite", color:"#fbbf24", keywords:["development","fetal","neurodevelopment","folding"], desc:"Beynin doğum öncesinden ergenliğe gelişimi." },
    "Alzheimer & Demans": { parent:"Nörodejenerasyon", secondaryParent:"Bellek", color:"#fbbf24", keywords:["alzheimer","dementia","apoe"], desc:"İlerleyici bellek kaybı ve sinaptik yıkım." },
    "Parkinson": { parent:"Nörodejenerasyon", color:"#fbbf24", keywords:["parkinson"], desc:"Dopamin nöronlarının kaybıyla seyreden hareket bozukluğu." },
    "Mikroglia & İnflamasyon": { parent:"Nörodejenerasyon", color:"#fbbf24", keywords:["microglia","inflammation","neuroinflamm","immune"], desc:"Beynin bağışıklık hücreleri ve iltihabi süreçler." },
    "Sirkadiyen & Uyku Döngüsü": { parent:"Uyku ve Ritim", color:"#fbbf24", keywords:["sleep","circadian","rem","insomnia","nap"], desc:"Uyku evreleri ve günlük biyolojik saat." },
    "EEG & Beyin Dalgaları": { parent:"Uyku ve Ritim", color:"#fbbf24", keywords:["eeg","gamma","alpha","beta wave","oscillation","rhythm"], desc:"Beynin ritmik elektriksel etkinliği." },
    "Spiking Sinir Ağları": { parent:"Hesaplamalı Sinirbilim", color:"#fbbf24", keywords:["spiking","prediction","neural noise","chaos"], desc:"Ateşleme zamanlamasıyla çalışan nöral modeller." },
    "Yapay Zeka & Toplum": { parent:"Hesaplamalı Sinirbilim", color:"#fbbf24", keywords:["chatbot"," ai ","artificial intelligence","chatgpt","llm"], desc:"Yapay zekanın insan algısı ve toplumla etkileşimi." },
    "Beyin Haritalama": { parent:"Hesaplamalı Sinirbilim", color:"#34d399", keywords:["atlas","brain map","connectome"], desc:"Beynin bölge, hücre ve bağlantı haritaları." },
    "Yöntem & Teknoloji": { parent:"Hesaplamalı Sinirbilim", color:"#fbbf24", keywords:["optogenetic","stimulation","interface","nanoparticle","biomarker"], desc:"Beyni ölçen ve etkileyen yeni araçlar." },
    "Gen Varyantları": { parent:"Genetik ve Metabolizma", color:"#fbbf24", keywords:["mutation","variant","gene"], desc:"Hastalık riskini değiştiren genetik farklılıklar." },
    "Hormonlar & Gebelik": { parent:"Genetik ve Metabolizma", color:"#fbbf24", keywords:["pregnan","menopause","pcos","maternal","prenatal"], desc:"Gebelik, menopoz ve hormonların beyinle ilişkisi." },
    "Beden-Beyin Etkileşimi": { parent:"Genetik ve Metabolizma", color:"#fbbf24", keywords:["insulin","fat","metabolism","glucose","arthritis"], desc:"Bağışıklık, yağ dokusu ve metabolizmanın beyinle iletişimi." },
    "Epilepsi": { parent:"Klinik Nöroloji", color:"#fbbf24", keywords:["epilep","seizure"], desc:"Tekrarlayan nöbetlerle seyreden nörolojik durum." },
    "İnme & Migren": { parent:"Klinik Nöroloji", color:"#fbbf24", keywords:["stroke","migraine","aphasia"], desc:"Beyin damar sağlığı, inme ve baş ağrısı bozuklukları." }
  }
};

export const PRIORITY_KIDS = new Set(['Bipolar Bozukluk', 'Şizofreni & Psikoz']);   // otomatik etiketlemede önce gelen kavramlar
