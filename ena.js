(function(){
  var d=document.getElementById('lb'), i=document.getElementById('lb-img'), c=document.getElementById('lb-cap');
  if(!d) return;
  document.querySelectorAll('.shot').forEach(function(b){
    b.addEventListener('click',function(){
      var im=b.querySelector('img'); i.src=im.src; i.alt=im.alt; c.textContent=b.dataset.cap||'';
      if(d.showModal){d.showModal();}
    });
  });
  document.getElementById('lb-close').addEventListener('click',function(){d.close();});
  d.addEventListener('click',function(e){ if(e.target===d) d.close(); });
})();

/* Beschikbaarheidskalender Even naar Ameland.
   Bezette periodes staan in beschikbaarheid.json:
   {"bezet":[{"aankomst":"2027-07-10","vertrek":"2027-07-17"}]}
   De nachten van aankomst tot de vertrekdag zijn bezet; op de vertrekdag kan een nieuwe gast aankomen. */
(function(){
  if(!document.getElementById('cal')) return;
  var MONTHS=['januari','februari','maart','april','mei','juni','juli','augustus','september','oktober','november','december'];
  var DOW=['ma','di','wo','do','vr','za','zo'];
  var DOWLONG=['zondag','maandag','dinsdag','woensdag','donderdag','vrijdag','zaterdag'];
  var PHONE='31621675776', MAIL='elske@evennaarameland.nl';

  var booked=new Set();
  var today=new Date(); today.setHours(0,0,0,0);
  var baseYear=today.getMonth()>=10 ? today.getFullYear()+1 : today.getFullYear();
  var years=[baseYear, baseYear+1], year=years[0];
  var arrive=null, depart=null;
  var cal=document.getElementById('cal'), yearsEl=document.querySelector('.years');

  function key(d){ return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
  function parse(k){ var p=k.split('-'); return new Date(+p[0],+p[1]-1,+p[2]); }
  function addDays(d,n){ var x=new Date(d); x.setDate(x.getDate()+n); return x; }
  function nice(d){ return DOWLONG[d.getDay()]+' '+d.getDate()+' '+MONTHS[d.getMonth()]+' '+d.getFullYear(); }
  function inSeason(d){ return d.getMonth()>=3 && d.getMonth()<=9; }

  function renderYears(){
    yearsEl.innerHTML='';
    years.forEach(function(y){
      var b=document.createElement('button');
      b.type='button'; b.setAttribute('role','tab'); b.textContent='Seizoen '+y;
      b.setAttribute('aria-selected', y===year ? 'true':'false');
      b.addEventListener('click',function(){ year=y; renderYears(); render(); });
      yearsEl.appendChild(b);
    });
  }

  function render(){
    cal.innerHTML='';
    for(var m=3;m<=9;m++){
      var box=document.createElement('div'); box.className='month';
      var h=document.createElement('h3'); h.textContent=MONTHS[m]+' '+year; box.appendChild(h);
      var g=document.createElement('div'); g.className='grid7';
      DOW.forEach(function(d){ var e=document.createElement('div'); e.className='dow'; e.textContent=d; g.appendChild(e); });
      var off=(new Date(year,m,1).getDay()+6)%7;
      for(var i=0;i<off;i++) g.appendChild(document.createElement('span'));
      var days=new Date(year,m+1,0).getDate();
      for(var n=1;n<=days;n++){
        var d=new Date(year,m,n), k=key(d);
        var b=document.createElement('button'); b.type='button'; b.className='day'; b.textContent=n; b.dataset.k=k;
        var past=d<today, isB=booked.has(k);
        b.classList.add(isB?'booked':past?'past':'free');
        if(arrive){
          if(depart){ if(d>=arrive && d<depart) b.classList.add('pick'); if(+d===+depart) b.classList.add('pick-end'); }
          else if(+d===+arrive) b.classList.add('pick');
        }
        b.setAttribute('aria-label', nice(d)+(isB?', bezet':past?', voorbij':', vrij'));
        g.appendChild(b);
      }
      box.appendChild(g); cal.appendChild(box);
    }
  }

  function nightsFree(a,b){ for(var d=new Date(a); d<b; d=addDays(d,1)){ if(booked.has(key(d))||!inSeason(d)) return false; } return true; }
  cal.addEventListener('click',function(e){
    var b=e.target.closest('.day'); if(!b) return;
    var d=parse(b.dataset.k);
    if(d<today) return;
    if(!arrive || depart || d<=arrive){
      if(booked.has(key(d))) return;
      arrive=d; depart=null;
    } else {
      if(!nightsFree(arrive,d)){ showMsg('Niet alle nachten in deze periode zijn vrij. Kies een andere vertrekdag of aankomstdag.'); render(); return; }
      depart=d;
    }
    render(); updatePick();
  });

  function showMsg(msg){
    document.getElementById('pick').hidden=false;
    document.getElementById('pick-text').textContent=msg;
    document.getElementById('pick-wa').hidden=true; document.getElementById('pick-mail').hidden=true;
  }
  function updatePick(){
    var box=document.getElementById('pick');
    if(!arrive){ box.hidden=true; return; }
    if(!depart){ showMsg('Aankomst '+nice(arrive)+'. Klik nu op je vertrekdag.'); return; }
    var n=Math.round((depart-arrive)/864e5);
    document.getElementById('pick-text').textContent='Aankomst '+nice(arrive)+', vertrek '+nice(depart)+' ('+n+(n===1?' nacht':' nachten')+')';
    var msg='Hoi Elske, ik heb interesse in het chalet op Camping Duinoord. Is het vrij van '+nice(arrive)+' tot '+nice(depart)+' ('+n+' nachten)? Wat is de prijs voor deze periode?';
    var wa=document.getElementById('pick-wa'), ml=document.getElementById('pick-mail');
    wa.href='https://wa.me/'+PHONE+'?text='+encodeURIComponent(msg);
    ml.href='mailto:'+MAIL+'?subject='+encodeURIComponent('Aanvraag chalet Ameland')+'&body='+encodeURIComponent(msg);
    box.hidden=true;
    if(window.enaOpenForm) window.enaOpenForm({aankomst:key(arrive), vertrek:key(depart), tekst:'Aankomst '+nice(arrive)+', vertrek '+nice(depart)+' ('+n+(n===1?' nacht':' nachten')+')', wa:wa.href});
    else { wa.hidden=false; ml.hidden=false; box.hidden=false; }
  }
  document.getElementById('pick-clear').addEventListener('click',function(){ arrive=null; depart=null; render(); updatePick(); });

  renderYears(); render();
  function addRange(a,v){ for(var d=new Date(a); d<v; d=addDays(d,1)) booked.add(key(d)); }
  function loadBooked(){
  // 1) Bezette periodes uit een gewone tekstregel in WordPress: "Bezet: 1-4-2027 t/m 14-4-2027, 12-6-2027 t/m 26-6-2027"
  var src=document.querySelector('.ena-bezet');
  document.querySelectorAll('p, li, div').forEach(function(el){
    if(src || el.closest('.ena')) return;
    var t=(el.textContent||'').trim();
    if(/^bezet\s*:/i.test(t) && el.children.length<=3) src=el;
  });
  if(src){
    var txt=src.textContent.replace(/^\s*bezet\s*:/i,'');
    var re=/(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})\s*(?:t\/m|tm|tot en met|-|–|tot)\s*(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})/gi, m;
    function y(v){ v=+v; return v<100?2000+v:v; }
    while((m=re.exec(txt))){
      var a=new Date(y(m[3]),+m[2]-1,+m[1]), b=new Date(y(m[6]),+m[5]-1,+m[4]);
      if(b<a){ var t2=a; a=b; b=t2; }
      addRange(a, addDays(b,1));
    }
    src.style.display='none';
    render();
  } else {
    // 2) Anders: de lijst die Claude bijhoudt
    fetch('https://raw.githubusercontent.com/OnclyChoice/evennaarameland/main/beschikbaarheid.json?t='+Date.now()).then(function(r){ return r.json(); }).then(function(data){
      (data.bezet||[]).forEach(function(p){ if(p.aankomst&&p.vertrek) addRange(parse(p.aankomst), parse(p.vertrek)); });
      render();
    }).catch(function(){});
  }
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',loadBooked); else loadBooked();
})();

/* Foto-slider */
(function(){
  document.querySelectorAll('.ena .slider').forEach(function(sl){
    var track=sl.querySelector('.slides'), n=track.children.length, cnt=sl.querySelector('.sl-count');
    function idx(){ return Math.round(track.scrollLeft/track.clientWidth); }
    function go(i){ i=(i+n)%n; track.scrollTo({left:i*track.clientWidth,behavior:'smooth'}); }
    sl.querySelector('.sl-prev').addEventListener('click',function(){ go(idx()-1); });
    sl.querySelector('.sl-next').addEventListener('click',function(){ go(idx()+1); });
    track.addEventListener('scroll',function(){ if(cnt) cnt.textContent=(idx()+1)+' / '+n; },{passive:true});
    if(cnt) cnt.textContent='1 / '+n;
  });
})();

/* Contactformulier als pop-up */
(function(){
  var d=document.getElementById('aanvraag'); if(!d) return;
  function open(e){ if(e) e.preventDefault(); if(d.showModal) d.showModal(); else d.setAttribute('open',''); }
  window.enaOpenForm=function(o){
    var f=d.querySelector('[name="aankomst"]'), t=d.querySelector('[name="vertrek"]');
    if(f) f.value=o.aankomst; if(t) t.value=o.vertrek;
    var box=d.querySelector('.fm-dates');
    if(box){ box.hidden=false; box.querySelector('.fm-dates-text').textContent=o.tekst; var w=box.querySelector('a'); if(w) w.href=o.wa; }
    open();
  };
  function close(){ if(d.close) d.close(); else d.removeAttribute('open'); }
  document.querySelectorAll('[data-open-form]').forEach(function(b){ b.addEventListener('click',open); });
  d.querySelectorAll('[data-close-form]').forEach(function(b){ b.addEventListener('click',close); });
  d.addEventListener('click',function(e){ if(e.target===d) close(); });
  if(location.hash==='#aanvraag') open();
})();

/* Gestructureerde gegevens voor zoekmachines */
(function(){
  var U='https://evennaarameland.nl/wp-content/uploads/2026/12/';
  var data={
    "@context":"https://schema.org",
    "@type":"VacationRental",
    "name":"Even naar Ameland – knus chalet op Camping Duinoord",
    "description":"Knus chalet voor 2 personen (plus logé op de slaapbank) op Camping Duinoord in Nes, Ameland. Achter de duinen aan de Noordzeekant, 100 meter van het strand. Te huur per weekend, midweek of week van 1 april t/m 31 oktober.",
    "url":"https://evennaarameland.nl/",
    "image":[U+"chalet-huren-ameland-camping-duinoord.jpg",U+"chalet-ameland-woonkamer.jpg",U+"zonsondergang-strand-nes-ameland.jpg"],
    "address":{"@type":"PostalAddress","addressLocality":"Nes","addressRegion":"Ameland, Friesland","addressCountry":"NL"},
    "telephone":"+31621675776",
    "email":"elske@evennaarameland.nl",
    "containsPlace":{"@type":"Accommodation","additionalType":"https://schema.org/House","numberOfBedrooms":1,"numberOfBathroomsTotal":1,
      "amenityFeature":[
        {"@type":"LocationFeatureSpecification","name":"Wifi","value":true},
        {"@type":"LocationFeatureSpecification","name":"Smart-tv","value":true},
        {"@type":"LocationFeatureSpecification","name":"Eigen keuken","value":true},
        {"@type":"LocationFeatureSpecification","name":"Eigen douche en toilet","value":true},
        {"@type":"LocationFeatureSpecification","name":"Terras","value":true}]},
    "priceRange":"Vanaf € 450 per week"
  };
  var s=document.createElement('script'); s.type='application/ld+json'; s.text=JSON.stringify(data); document.head.appendChild(s);
})();

/* Teksten van het reviewformulier */
(function(){
  var f=document.querySelector('.ena-reviews .comment-form'); if(!f) return;
  var t=document.getElementById('reply-title'); if(t && t.firstChild) t.firstChild.nodeValue='Schrijf een review ';
  var l=f.querySelector('label[for="comment"]'); if(l) l.textContent='Je ervaring';
  var ta=f.querySelector('#comment'); if(ta) ta.placeholder='Hoe was je verblijf in het chalet?';
  var s=f.querySelector('input[type="submit"]'); if(s) s.value='Plaats je review';
  var n=f.querySelector('.comment-notes'); if(n) n.textContent='Je e-mailadres wordt niet getoond. Je review verschijnt na goedkeuring.';
})();

/* Reviewformulier inklappen achter een knop */
(function(){
  var r=document.querySelector('.ena-reviews .comment-respond'); if(!r) return;
  if(location.hash.indexOf('comment')===1 || location.hash==='#respond') return;
  r.classList.add('is-dicht');
  var b=document.createElement('button'); b.type='button'; b.className='btn review-open'; b.textContent='Schrijf een review →';
  r.parentNode.insertBefore(b,r);
  b.addEventListener('click',function(){ r.classList.remove('is-dicht'); b.remove(); var t=r.querySelector('#comment'); if(t) t.focus(); });
})();
