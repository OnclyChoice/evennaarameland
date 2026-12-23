/* Beschikbaarheidskalender Even naar Ameland.
   Bezette periodes staan in beschikbaarheid.json:
   {"bezet":[{"aankomst":"2027-07-10","vertrek":"2027-07-17"}]}
   De nachten van aankomst tot de vertrekdag zijn bezet; op de vertrekdag kan een nieuwe gast aankomen. */
(function(){
  var MONTHS=['januari','februari','maart','april','mei','juni','juli','augustus','september','oktober','november','december'];
  var DOW=['ma','di','wo','do','vr','za','zo'];
  var DOWLONG=['zondag','maandag','dinsdag','woensdag','donderdag','vrijdag','zaterdag'];
  var PHONE='31621675776', MAIL='elske.doff@gmail.com';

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
    wa.hidden=false; ml.hidden=false; box.hidden=false;
  }
  document.getElementById('pick-clear').addEventListener('click',function(){ arrive=null; depart=null; render(); updatePick(); });

  renderYears(); render();
  fetch('beschikbaarheid.json',{cache:'no-cache'}).then(function(r){ return r.json(); }).then(function(data){
    (data.bezet||[]).forEach(function(p){
      if(!p.aankomst||!p.vertrek) return;
      for(var d=parse(p.aankomst); d<parse(p.vertrek); d=addDays(d,1)) booked.add(key(d));
    });
    render();
  }).catch(function(){});
})();
