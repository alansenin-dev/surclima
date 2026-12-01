'use strict';

const TOWNS = {
  sanrafael: { name: 'San Rafael', short: 'SAN RAFAEL', lat: -34.6177, lon: -68.3301 },
  alvear: { name: 'General Alvear', short: 'GENERAL ALVEAR', lat: -34.9760, lon: -67.6920 },
  malargue: { name: 'Malargüe', short: 'MALARGÜE', lat: -35.4750, lon: -69.5840 }
};
const WEATHER = {
  0:['Despejado','☀️'],1:['Mayormente despejado','🌤️'],2:['Parcialmente nublado','⛅'],3:['Nublado','☁️'],
  45:['Niebla','🌫️'],48:['Niebla con escarcha','🌫️'],51:['Llovizna débil','🌦️'],53:['Llovizna moderada','🌦️'],55:['Llovizna intensa','🌧️'],
  56:['Llovizna helada débil','🌧️'],57:['Llovizna helada intensa','🌧️'],61:['Lluvia débil','🌦️'],63:['Lluvia moderada','🌧️'],65:['Lluvia intensa','🌧️'],
  66:['Lluvia helada débil','🌧️'],67:['Lluvia helada intensa','🌧️'],71:['Nevada débil','🌨️'],73:['Nevada moderada','🌨️'],75:['Nevada intensa','❄️'],
  77:['Nieve en granos','🌨️'],80:['Chaparrones débiles','🌦️'],81:['Chaparrones moderados','🌧️'],82:['Chaparrones fuertes','⛈️'],85:['Nieve débil','🌨️'],86:['Nieve fuerte','❄️'],
  95:['Tormenta','⛈️'],96:['Tormenta con granizo posible','⛈️'],99:['Tormenta fuerte con granizo posible','⛈️']
};
const API_BASE = 'https://api.open-meteo.com/v1/forecast';
const forecastData = {};
let map, radarLayer, radarFrames = [], radarIndex = 0, radarTimer;
const $ = id => document.getElementById(id);
const weatherInfo = code => WEATHER[code] || ['Condiciones variables','🌡️'];
const fmt = (value, suffix='') => value == null || Number.isNaN(Number(value)) ? '—' : `${Math.round(Number(value))}${suffix}`;
const dayName = date => new Intl.DateTimeFormat('es-AR',{weekday:'short',day:'2-digit',month:'short',timeZone:'America/Argentina/Mendoza'}).format(new Date(`${date}T12:00:00`)).replace('.','');
const safe = (v, fallback=0) => Number.isFinite(Number(v)) ? Number(v) : fallback;

function updateClock(){
  $('clock').textContent = new Intl.DateTimeFormat('es-AR',{hour:'2-digit',minute:'2-digit',timeZone:'America/Argentina/Mendoza'}).format(new Date());
}
function makeApiUrl(town){
  const params = new URLSearchParams({
    latitude:town.lat,longitude:town.lon,timezone:'America/Argentina/Mendoza',forecast_days:'7',
    current:'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m,pressure_msl',
    hourly:'precipitation_probability,precipitation,weather_code,wind_speed_10m,thunderstorm_probability,cloud_cover',
    daily:'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max'
  });
  return `${API_BASE}?${params}`;
}
async function loadTown(key){
  const town=TOWNS[key];
  const response=await fetch(makeApiUrl(town),{cache:'no-store'});
  if(!response.ok) throw new Error(`No se pudo consultar ${town.name}`);
  const data=await response.json();
  forecastData[key]=data;
  return data;
}
function renderTownCards(){
  $('townCards').innerHTML=Object.entries(TOWNS).map(([key,town])=>{
    const d=forecastData[key]; if(!d) return '';
    const c=d.current, info=weatherInfo(c.weather_code);
    return `<article class="town-card"><div class="town-top"><span class="town-name">${town.short}</span><span class="weather-symbol">${info[1]}</span></div><div class="town-main"><strong class="temperature">${fmt(c.temperature_2m,'°')}</strong><span class="town-description">${info[0]}</span></div><div class="town-meta"><span>Humedad <b>${fmt(c.relative_humidity_2m,'%')}</b></span><span>Viento <b>${fmt(c.wind_speed_10m,' km/h')}</b></span><span>Lluvia <b>${fmt(c.precipitation,' mm')}</b></span></div></article>`;
  }).join('');
}
function nextHoursRisk(data){
  const h=data.hourly; const now=new Date();
  let start=h.time.findIndex(t=>new Date(t).getTime()>=now.getTime()-60*60*1000); if(start<0)start=0;
  const end=Math.min(start+6,h.time.length);
  const maxProb=Math.max(0,...(h.precipitation_probability||[]).slice(start,end).map(safe));
  const maxStorm=Math.max(0,...(h.thunderstorm_probability||[]).slice(start,end).map(safe));
  const maxRain=Math.max(0,...(h.precipitation||[]).slice(start,end).map(safe));
  const maxWind=Math.max(0,...(h.wind_speed_10m||[]).slice(start,end).map(safe));
  return {maxProb,maxStorm,maxRain,maxWind};
}
function renderAlerts(){
  const risks=Object.entries(forecastData).map(([key,d])=>({key,town:TOWNS[key],...nextHoursRisk(d)}));
  const maxStorm=Math.max(...risks.map(x=>x.maxStorm));
  const maxProb=Math.max(...risks.map(x=>x.maxProb));
  const heavy=risks.filter(x=>x.maxStorm>=40 || (x.maxProb>=70 && x.maxRain>=3));
  const moderate=risks.filter(x=>x.maxStorm>=20 || x.maxProb>=50 || x.maxWind>=45);
  const items=[];
  if(heavy.length) items.push({type:'red',icon:'⚠',title:'Señal elevada de tormenta o precipitación',text:`En las próximas horas, revisar especialmente ${heavy.map(x=>x.town.name).join(', ')}. Probabilidad de tormenta estimada hasta ${Math.round(Math.max(...heavy.map(x=>x.maxStorm)))}%.`});
  else if(moderate.length) items.push({type:'',icon:'◈',title:'Condiciones para seguir de cerca',text:`Hay variables que merecen seguimiento en ${moderate.map(x=>x.town.name).join(', ')}. Consultá el detalle horario y los avisos oficiales.`});
  else items.push({type:'green',icon:'✓',title:'Sin señales elevadas en el pronóstico consultado',text:'Los modelos consultados no muestran por ahora umbrales altos de tormenta en las próximas horas. Esto no descarta cambios rápidos ni granizo.'});
  items.push({type:'',icon:'⌁',title:'Granizo: consultar advertencias oficiales',text:'El pronóstico público no permite confirmar ni descartar granizo con certeza. Revisá las alertas vigentes del Servicio Meteorológico Nacional.'});
  $('alertPanel').innerHTML=items.map(x=>`<div class="alert-item ${x.type}"><div class="alert-symbol">${x.icon}</div><div><strong>${x.title}</strong><p>${x.text}</p></div></div>`).join('');
}
function renderForecast(key){
  const d=forecastData[key]; if(!d)return;
  const daily=d.daily;
  const header='<div class="forecast-row header"><span>DÍA</span><span>ESTADO</span><span>CONDICIÓN</span><span>LLUVIA</span><span>MÁX.</span><span>MÍN.</span></div>';
  const rows=daily.time.map((date,i)=>{
    const info=weatherInfo(daily.weather_code[i]);
    return `<div class="forecast-row"><span class="forecast-day">${i===0?'Hoy':dayName(date)}</span><span class="forecast-icon">${info[1]}</span><span class="forecast-condition">${info[0]}</span><span class="forecast-rain">${fmt(daily.precipitation_probability_max[i],'%')}</span><span class="forecast-temp">${fmt(daily.temperature_2m_max[i],'°')} <span>↑</span></span><span class="forecast-temp">${fmt(daily.temperature_2m_min[i],'°')} <span>↓</span></span></div>`;
  }).join('');
  $('forecastTable').innerHTML=header+rows;
}
function renderTracking(){
  $('trackingGrid').innerHTML=Object.entries(forecastData).map(([key,d])=>{
    const r=nextHoursRisk(d); const max=Math.max(r.maxStorm,r.maxProb*.65); const level=max>=60?'high':max>=35?'medium':''; const label=max>=60?'ATENCIÓN':max>=35?'SEGUIMIENTO':'BAJO';
    return `<article class="tracking-card"><div class="tracking-head"><strong>${TOWNS[key].name}</strong><span class="risk-badge ${level}">${label}</span></div><div class="metric"><div class="metric-line"><span>Prob. precipitación · 6 h</span><b>${Math.round(r.maxProb)}%</b></div><div class="meter"><span style="width:${Math.min(100,r.maxProb)}%"></span></div></div><div class="metric"><div class="metric-line"><span>Prob. tormenta · 6 h</span><b>${Math.round(r.maxStorm)}%</b></div><div class="meter"><span style="width:${Math.min(100,r.maxStorm)}%"></span></div></div><div class="metric"><div class="metric-line"><span>Viento máximo · 6 h</span><b>${Math.round(r.maxWind)} km/h</b></div><div class="meter"><span style="width:${Math.min(100,r.maxWind/100*100)}%"></span></div></div></article>`;
  }).join('');
}
function initMap(){
  if(!window.L){$('radarTime').textContent='No se pudo cargar el mapa';return;}
  map=L.map('radarMap',{scrollWheelZoom:false}).setView([-35.02,-68.55],7);
  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',{attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> © <a href="https://carto.com/attributions">CARTO</a>',subdomains:'abcd',maxZoom:19}).addTo(map);
  Object.values(TOWNS).forEach(t=>L.circleMarker([t.lat,t.lon],{radius:6,color:'#57d5e8',weight:2,fillColor:'#0c1b2c',fillOpacity:1}).addTo(map).bindTooltip(t.name,{direction:'top'}));
  setTimeout(()=>map.invalidateSize(),300);
}
async function loadRadar(){
  try{
    const res=await fetch('https://api.rainviewer.com/public/weather-maps.json',{cache:'no-store'});
    if(!res.ok)throw new Error('Radar no disponible');
    const json=await res.json(); radarFrames=(json.radar?.past||[]).slice(-12);
    if(!radarFrames.length)throw new Error('No hay imágenes recientes');
    radarIndex=0; showRadarFrame();
    clearInterval(radarTimer); radarTimer=setInterval(()=>{radarIndex=(radarIndex+1)%radarFrames.length;showRadarFrame();},850);
    const last=radarFrames[radarFrames.length-1]; $('radarTime').textContent=`Último cuadro: ${new Date(last.time*1000).toLocaleTimeString('es-AR',{hour:'2-digit',minute:'2-digit'})}`;
  }catch(err){$('radarTime').textContent='Radar no disponible temporalmente';console.warn(err);}
}
function showRadarFrame(){
  if(!map||!radarFrames.length)return;
  const frame=radarFrames[radarIndex]; const url=`https://tilecache.rainviewer.com${frame.path}/256/{z}/{x}/{y}/2/1_1.png`;
  if(radarLayer)map.removeLayer(radarLayer);
  radarLayer=L.tileLayer(url,{opacity:.68,zIndex:500,tileSize:256,attribution:'Radar © <a href="https://www.rainviewer.com/">RainViewer</a>',maxZoom:7}).addTo(map);
}
async function refreshAll(){
  $('connectionStatus').textContent='ACTUALIZANDO'; $('refreshBtn').disabled=true;
  try{
    const results=await Promise.allSettled(Object.keys(TOWNS).map(loadTown));
    const failed=results.filter(x=>x.status==='rejected');
    if(Object.keys(forecastData).length){renderTownCards();renderAlerts();renderTracking();renderForecast($('forecastTown').value);$('connectionStatus').textContent=failed.length?'DATOS PARCIALES':'DATOS CONECTADOS';$('updatedAt').textContent=new Date().toLocaleTimeString('es-AR',{hour:'2-digit',minute:'2-digit'});}
    else throw new Error('No fue posible obtener datos meteorológicos. Revisá tu conexión.');
    if(failed.length)showToast('Algunos datos no pudieron actualizarse.');
  }catch(err){$('connectionStatus').textContent='SIN CONEXIÓN';showToast(err.message);}
  finally{$('refreshBtn').disabled=false;}
}
function showToast(message){const t=$('toast');t.textContent=message;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),3200);}
$('forecastTown').addEventListener('change',e=>renderForecast(e.target.value));
$('refreshBtn').addEventListener('click',async()=>{await refreshAll();await loadRadar();});
updateClock();setInterval(updateClock,30000);initMap();refreshAll();loadRadar();setInterval(refreshAll,15*60*1000);setInterval(loadRadar,10*60*1000);
