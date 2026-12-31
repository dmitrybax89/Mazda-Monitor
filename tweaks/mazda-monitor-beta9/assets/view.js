/* 800 x 480. ES5 + Canvas 2D for Mazda Connect. */
(function(){
'use strict';
var canvas=document.getElementById('screen'), c=canvas.getContext('2d'), api=window.MzdGuiModule;
var white='#f3f8fc',ink='#091018',muted='#a5b5c5',teal='#52ead1',line='#283747',orange='#ffba76',red='#ff6758';
var language=1, languages=['ru','en','uk'];
function tr(ru,en,uk){return language===2?uk:language===1?en:ru;}
function toggleLanguage(){
    language=(language+1)%languages.length;
    saveOption('language',language);
    document.documentElement.lang=languages[language];
    draw();
}
var tabs=[['Обзор','Динамика','Системы','Сервис','SMDB'],
          ['Overview','Dynamics','Systems','Service','SMDB'],
          ['Огляд','Динаміка','Системи','Сервіс','SMDB']];
var groups=['current','pid','trip','history','summary','lamps','service','odr'];
var titles=[['Показания','PID','Поездка','История','Сводка','Индикаторы','Интервалы ТО','ODR'],
            ['Readings','PID','Trip','History','Summary','Indicators','Service intervals','ODR'],
            ['Показники','PID','Поїздка','Історія','Зведення','Індикатори','Інтервали ТО','ODR']];
var names=['vdm_vdt_current_data','vdm_vdt_pid_data','vdm','vdm_vdt_history_data','vdm_history_data','vdm_vdt_warninglamp_data','vwm','vdm_vdt_odr_data'];
var tab=0,level=0,group=0,row=0,mode=1,metric=true,extra=false,paused=false,pending=false,timer,epoch=0;
var values={},status='',latency=0,keys=[],hits=[];
function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
function text(v,x,y,size,color,align,bold,max){
    c.fillStyle=color||white;c.font=(bold?'bold ':'')+size+'px Arial, "Liberation Sans", sans-serif';
    c.textBaseline='middle';c.textAlign=align||'left';
    c.fillText(String(v),x,y,max||800);
}
function path(points,color,width){
    c.beginPath();c.moveTo(points[0],points[1]);
    for(var i=2;i<points.length;i+=2){c.lineTo(points[i],points[i+1]);}
    c.strokeStyle=color;c.lineWidth=width||2;c.stroke();
}
function hit(x,y,w,h,fn){hits.push([x,y,w,h,fn]);}
function val(k){return values[k]?values[k][2]:null;}
function num(k,lo,hi){
    var t=val(k),v=Number(t);
    return t!==null && values[k][0]==='int' && /^-?[0-9]+$/.test(t) && v>=lo && v<=hi?v:null;
}
var optionPrefix='mazda-monitor-beta9.';
function saveOption(key,value){
    try{window.localStorage.setItem(optionPrefix+key,String(value));}catch(ignore){}
}
try{
    var langValue=window.localStorage.getItem(optionPrefix+'language');
    var unitValue=window.localStorage.getItem(optionPrefix+'units');
    if(/^[012]$/.test(langValue))language=Number(langValue);
    if(/^[0123]$/.test(unitValue))mode=Number(unitValue);
    metric=mode===1||mode===2;
}catch(ignore){}
document.documentElement.lang=languages[language];
function units(){saveOption('units',(mode+1)%4);mode=(mode+1)%4;metric=mode===1||mode===2;draw();}
function temp(k){
    var n=num(k,1,254);
    return n===null?'—':mode>=2?Math.round((n-40)*1.8+32)+' °F':(n-40)+' °C';
}
function statusText(){
    if(status==='missing'){return tr('НЕТ ДАННЫХ','NO DATA','НЕМАЄ ДАНИХ');}
    if(status==='offline'){return tr('НЕТ SDK','NO SDK','НЕМАЄ SDK');}
    if(status==='groups'){return tr('8 РАЗДЕЛОВ','8 GROUPS','8 РОЗДІЛІВ');}
    if(status==='loading'){return tr('ЧТЕНИЕ…','READING…','ЧИТАННЯ…');}
    return status==='ready'?'SMDB   /   '+latency+tr(' мс',' ms',' мс'):'';
}
function header(){
    rect(0,0,800,480,ink);
    if(overlay==='settings'){
        rect(0,0,800,480,'#080809');
    }else if(tab||overlay){
    var grad=c.createLinearGradient(0,0,0,420);
    grad.addColorStop(0,'#152331');grad.addColorStop(1,'#080f18');rect(0,0,800,416,grad);
    }
    rect(0,0,800,54,overlay==='settings'?'#050505':'#0a111b');rect(0,54,800,1,overlay==='settings'?'#941528':line);
    path([34,17,23,27,34,37],white,3);hit(0,0,56,54,back);
    if(!tab){if(overlay){overviewHeader();}return;}
    for(var j=0;j<3;j++){var x=64+j*9;path([x,36,x+8,17],[teal,'#39b5ac','#267878'][j],5);}
    text('MAZDA',103,28,20,white,'left',true,78);text('MONITOR beta9',186,28,15,muted,'left',true,105);
    rect(302,6,66,42,line);
    text(['EN','УКР','RU'][language],335,28,19,teal,'center',true);
    hit(296,0,78,54,toggleLanguage);
    var missing=status==='missing';
    var label=statusText();
    text(label,590,28,16,missing?orange:teal,'right',true,210);
    rect(612,11,1,32,line);text((metric?tr('км/ч','km/h','км/год'):'mph')+'   ·   '+(mode>=2?'°F':'°C'),706,28,19,white,'center',true);
    hit(612,0,188,54,units);
}
var track='',lastLabel='',knownTrack=null;
function cleanTag(v){
    return typeof v==='string'?v.replace(/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').replace(/^ | $/g,''):'';
}
function clearTrack(){
    lastLabel='';track='';knownTrack=null;
}
function showTrack(item){
    var title=cleanTag(item&&item.title),artist=cleanTag(item&&item.artist);
    if(!title){clearTrack();return;}
    var label=title+(artist?' · '+artist:'');
    if(label===lastLabel&&track){return;}
    clearTrack();lastLabel=label;
    c.font='bold 15px Arial, "Liberation Sans", sans-serif';
    var cut=label.length>55;
    label=label.slice(0,55).replace(/[\ud800-\udbff]$/,'');
    while(label.length&&c.measureText(label+'…').width>307){
        label=label.slice(0,-1).replace(/[\ud800-\udbff]$/,'');cut=true;
    }
    track=label+(cut?'…':'');
}
function foot(){
    var left=!tab&&track?350:0,w=(800-left)/5;
    if(left){
        rect(0,448,left,32,'#0b1c24');
        text('♫',18,465,19,teal,'center');
        text(track,34,465,15,white,'left',true,307);
    }
    for(var i=0;i<5;i++){
        var x=left+w*i,y=tab?416:448,h=480-y;
        rect(x,y,w-1,h,i===tab?'#173539':'#111c28');rect(x,y,w,i===tab?4:1,i===tab?teal:line);
        text(tabs[language][i],x+w/2,y+h/2+1,tab?21:15,i===tab?teal:muted,'center',i===tab,w-6);
        hit(x,y,w,h,goTab(i));
    }
}
function goTab(i){return function(){if(tab===i&&i>0&&i<4){extra=!extra;}else{extra=false;}tab=i;showTabs=false;level=0;reload();};}
var themeIndex=0,rear=true,showTabs=false,style=0,animated=true,overlay='',focus=0,images={},frame,disposed=false;
// Optional module preference. Some CMU WebViews disable local storage.
var introDuration=6000;
var introTimer,introStart=null,motionKey='mazda-monitor-beta9.motion';
try{animated=window.localStorage.getItem(motionKey)!=='off';}catch(ignore){}
var renderer=window.MazdaThemeRenderer,themes=renderer.designs;
var themeKey='mazda-monitor-beta9.theme';
try{
    var savedTheme=window.localStorage.getItem(themeKey);
    themes.forEach(function(theme,index){if(theme.id===savedTheme)themeIndex=index;});
}catch(ignore){}
function chooseTheme(index){
    themeIndex=index;
    try{window.localStorage.setItem(themeKey,themes[index].id);}catch(ignore){}
}
function quickTheme(){
    chooseTheme(themeIndex===0?2:0);
    draw();
    renderer.fadeTheme(canvas,animated);
}
function stopIntro(){
    clearTimeout(introTimer);introStart=null;
}
function introFrame(){if(introStart!==null&&!paused&&!disposed)draw();}
function updateIntro(data,now,speed){
    if(introStart===null)return;
    var elapsed=now-introStart;
    if(elapsed<0||elapsed>=introDuration||!animated||tab||overlay||themeIndex===1||
        (status!=='loading'&&(status!=='ready'||speed!==0||data.gear!=='P'||!data.rpm))||
        data.brake||data.wiper||data.cool>=105){
        stopIntro();return;
    }
    data.intro=elapsed/introDuration;
    clearTimeout(introTimer);
    introTimer=setTimeout(introFrame,Math.min(introDuration-elapsed,Math.max(60,paint)));
}
var lastFrame=0,phase=0,previousSample=null,distance=0,measured=false;
var notices=renderer.createNotices(function(){
    if(!paused&&!disposed&&!tab&&themeIndex!==1&&!overlay)draw();
});
function releaseImages(){
    Object.keys(images).forEach(function(k){images[k].onload=images[k].onerror=null;});
    images={};
}
function loadImages(t){
    var keys=t.layout!=='xray'?[rear?'base':'front34','wheel']:[(rear?'cutback':'ghost')+style];
    if(images[keys[0]]){return;}
    releaseImages();
    keys.forEach(function(key){
        var img=images[key]=new Image();
        img.onload=img.onerror=function(){
            img.onload=img.onerror=null;
            if(!paused&&!disposed&&images[key]===img&&!tab){draw();}
        };
        img.src='art/'+key+'.png';
    });
}
var historyFuel=[],fuelEstimate=null,needle=null,lastReply=0,cycle=0,paint=0;
var frames=0,windowStart=0,fps=0,profile=1,stats,snapshot=0,ageTimer,expiry;
function profileName(){
    return [tr('Обычный','Standard','Звичайний'),tr('Быстрый','Fast','Швидкий'),tr('Эксперимент','Experimental','Експеримент')][profile];
}
var failures=0,lastVisual=null;
function resetStats(){
    failures=0;lastVisual=null;
    stats={intervals:0,elapsed:0,count:0,total:0,max:0,errors:0,timeouts:0,lua:null};
    snapshot=0;
}
function nextDelay(elapsed){
    if(profile===1){return Math.max(35,125-elapsed);}
    return Math.max(profile===0?100:75,(profile===0?250:150)-elapsed);
}
var previousGear=null,gearFlash=false,viewFlash=false,gearTimer,viewTimer;
function endGearFlash(){gearFlash=false;if(!tab&&!overlay)draw();}
function endViewFlash(){viewFlash=false;if(!tab&&!overlay)draw();}
function clearFeedback(){
    clearTimeout(gearTimer);clearTimeout(viewTimer);
    gearFlash=false;viewFlash=false;previousGear=null;
}
function resetMotion(){
    clearFeedback();
    needle=null;shownRpm=null;shownSpeed=null;lastFrame=0;frames=0;windowStart=0;fps=0;
}
function filterFuel(){
    // Filter transient slosh before deciding whether the median is on scale.
    var f=num('FuelGaugePosition',0,191);
    if(f===null){historyFuel=[];fuelEstimate=null;return;}
    historyFuel.push(f);
    if(historyFuel.length>9){historyFuel.shift();}
    var sorted=historyFuel.slice().sort(function(a,b){return a-b;}),mid=Math.floor(sorted.length/2);
    var median=(sorted[mid]+sorted[sorted.length-1-mid])/2;
    if(median>184){fuelEstimate=null;return;}
    fuelEstimate=fuelEstimate===null?median:fuelEstimate+.2*(median-fuelEstimate);
}
function shutdownPattern(){
    return num('TransmChangeLeverPosition',1,4)===1&&num('VehicleSpeed',0,40000)===0&&
        num('FuelGaugePosition',0,254)===0&&num('Out-CarTemperature',255,255)===255&&
        num('Battery_StateOfCharge',254,254)===254;
}
function sampleTrip(){
    var speed=num('VehicleSpeed',0,40000),now=+new Date(),prev=previousSample;
    previousSample=null;
    if(tab||speed===null){return;}
    if(prev&&now>prev.time&&now-prev.time<replyLimit){
        distance+=(speed+prev.speed)*(now-prev.time)/720000000;
        measured=true;
    }
    previousSample={time:now,speed:speed};
}
var manual=null,serviceClock=null,editing=0,part=0;
function pad2(n){return n<10?'0'+n:String(n);}
function hhmm(n){return pad2(Math.floor(n/60))+':'+pad2(n%60);}
function receiveTime(t,now){
    serviceClock=null;
    if(!t||t.length!==3){return;}
    for(var i=0;i<3;i++){
        if(typeof t[i]!=='number'||t[i]!==Math.floor(t[i])||t[i]<0||t[i]>=(i?60:24)){return;}
    }
    serviceClock={base:now-t[2]*1000,minutes:t[0]*60+t[1]};
}
// Read only an accessible OEM cache. Never request elevated frame access.
var oemLast=null,oemChanged=0,oemChecked=null,oemValue=null;
function oemTime(now){
    if(oemChecked!==null&&now>=oemChecked&&now-oemChecked<1000)return oemValue;
    oemChecked=now;oemValue=null;
    try{
        var fw=window.framework||(window.parent&&window.parent.framework);
        var common=fw&&fw.common;
        if(!common||typeof common.getCurrentTime!=='function')return null;
        var stamp=common.getCurrentTime();
        if(typeof stamp!=='number'||!(stamp>=1451606400000&&stamp<4102444800000))return null;
        if(stamp!==oemLast){oemLast=stamp;oemChanged=now;}
        if(now<oemChanged||now-oemChanged>=90000)return null;
        var t=new Date(stamp);
        oemValue=pad2(t.getHours())+':'+pad2(t.getMinutes());
    }catch(ignore){}
    return oemValue;
}
function clock(){
    var now=new Date(),valid=now.getFullYear()>=2016&&now.getFullYear()<2100;
    if(!manual&&!valid){
        var cached=oemTime(+now);
        if(cached)return cached;
    }
    var ref=manual||(valid?null:serviceClock);
    if(ref){
        var elapsed=+now-ref.base;
        if(elapsed>=0&&elapsed<86400000){return (manual?'*':'')+hhmm((ref.minutes+Math.floor(elapsed/60000))%1440);}
        if(manual){manual=null;return clock();}
    }
    if(!valid){return null;}
    return tr('Вс Пн Вт Ср Чт Пт Сб','Sun Mon Tue Wed Thu Fri Sat','Нд Пн Вт Ср Чт Пт Сб').split(' ')[now.getDay()]+' '+pad2(now.getDate())+'.'+pad2(now.getMonth()+1)+'  ·  '+pad2(now.getHours())+':'+pad2(now.getMinutes());
}
function overviewHeader(){
    var accent=overlay==='settings'?'#ff5360':teal;
    text('MAZDA6',63,27,20,white,'left',true);
    text('beta9',164,27,15,accent);
    text(themes[themeIndex].id,270,27,14,accent,'center',true,92);

    text(status==='ready'?(clock()||statusText()):statusText(),431,27,19,status==='ready'?white:orange,'center',true,206);
    text(tr('Поездка','Trip','Поїздка'),604,27,17,overlay==='trip'?accent:white,'center',true);
    text(tr('Настройки','Settings','Налаштування'),732,27,16,overlay==='settings'?accent:white,'center',true,124);
    hit(543,0,121,54,function(){openPanel('trip');});
    hit(664,0,136,54,function(){openPanel('settings');});
}
function openPanel(name){overlay=overlay===name?'':name;focus=0;draw();}
// Session only. Never change the vehicle or system clock.
function clockAction(i){
    if(i<4){
        var d=i%2?1:-1;
        editing=i<2?(editing+1440+d*60)%1440:Math.floor(editing/60)*60+(editing%60+60+d)%60;
        part=i;
    }else{
        manual=i===4?{base:+new Date(),minutes:editing}:null;
        overlay='settings';
    }
    draw();
}
function clockPanel(){
    text(tr('Часы на время сессии','Session clock','Годинник на час сеансу'),400,118,24,white,'center');
    text(hhmm(editing),400,186,50,white,'center',true);
    [tr('− час','− hour','− год'),tr('+ час','+ hour','+ год'),tr('− мин','− min','− хв'),tr('+ мин','+ min','+ хв'),
     tr('Сохранить','Save','Зберегти'),tr('Авто','Auto','Авто')].forEach(function(label,i){
        var x=i<4?60+172*i:164+(i-4)*252,y=i<4?242:345,w=i<4?158:220;
        rect(x,y,w,65,i===part?'#941528':'#28282b');
        text(label,x+w/2,y+33,20,white,'center',true);
        hit(x,y,w,65,function(){clockAction(i);});
    });
}
var appearance=0;
var order=[0,1,2,3,4,5,6,9,10,7,8];
var steps=[1,10,50,100],precision=2,shownRpm=null,shownSpeed=null,wasMetric=null;
// Only hold the displayed digit near a boundary. Do not time-filter a step.
function digits(value,step,previous,band){
    if(value===null||value===0||step===1){return value;}
    if(previous!==null&&previous>0&&Math.abs(value-previous)<step/2+band){return previous;}
    return Math.round(value/step)*step;
}
function displaySpeed(raw){
    if(metric!==wasMetric){shownSpeed=null;wasMetric=metric;}
    var v=raw===null?null:raw/(metric?100:160.9344);
    if(v===null||v<1||!shownSpeed||Math.abs(v-shownSpeed)>=0.58){
        shownSpeed=v===null?null:Math.round(v);
    }
    return shownSpeed;
}
function change(i){
    focus=i;
    if(i===0){chooseTheme((themeIndex+1)%themes.length);}
    if(i===1){
        rear=!rear;
        if(!themeIndex&&!overlay&&animated){
            clearTimeout(viewTimer);viewFlash=true;viewTimer=setTimeout(endViewFlash,320);
        }
    }
    if(i===2){if(themeIndex===1){style=(style+1)%3;}else{appearance=(appearance+1)%3;}}
    if(i===3){
        animated=!animated;
        try{window.localStorage.setItem(motionKey,animated?'on':'off');}catch(ignore){}
    }
    if(i===4){toggleLanguage();return;}
    if(i===5){units();return;}
    if(i===6){openPanel('trip');return;}
    if(i===7){profile=(profile+1)%3;reload();return;}
    if(i===8){overlay='';}
    if(i===10){precision=(precision+1)%steps.length;shownRpm=null;}
    if(i===9){
        var match=/(\d\d):(\d\d)$/.exec(clock()||'');
        editing=match?Number(match[1])*60+Number(match[2]):0;
        part=0;overlay='clock';
    }
    draw();
}
function settings(){
    var theme=themes[themeIndex];
    var rows=[[tr('Тема','Theme','Тема'),theme.id+'   '+theme.name],
        [tr('Ракурс','View','Ракурс'),rear?tr('Сзади','Rear','Ззаду'):tr('Спереди','Front','Спереду')],
        themeIndex===1?[tr('Модель','Model','Модель'),['2016 GT','2015','2018+'][style]]:
            [tr('Оформление','Appearance','Оформлення'),[tr('Авто','Auto','Авто'),tr('Обычный','Normal','Звичайний'),tr('Ночной','Night','Нічний')][appearance]],
        [tr('Анимация','Motion','Анімація'),animated?tr('Вкл.','On','Увімк.'):tr('Выкл.','Off','Вимк.')],
        [tr('Язык','Language','Мова'),['Русский','English','Українська'][language]],
        [tr('Единицы','Units','Одиниці'),(metric?tr('км/ч','km/h','км/год'):'mph')+' · '+(mode>=2?'°F':'°C')],
        [tr('Поездка','Trip','Поїздка'),'›'],[tr('Опрос','Polling','Опитування'),profileName()],[tr('Готово','Done','Готово'),'×']];
    rows.push([tr('Часы','Clock','Годинник'),clock()||'—']);
    rows.push([tr('Шаг оборотов','RPM step','Крок обертів'),String(steps[precision])]);
    order.forEach(function(i,index){
        if(i===9||i===10){
            var x=i===9?40:404,active=focus===i;
            rect(x,350,356,40,active?'#520f1a':'#161618');
            if(active){rect(x,350,5,40,'#ed243d');}
            text(rows[i][0],x+18,371,19,white);
            text(i===9?(clock()||'—').slice(-5):rows[i][1],x+338,371,19,white,'right',true,116);
            hit(x,350,356,40,function(){change(i);});
            return;
        }
        if(index>8){index--;}
        var pair=rows[i],y=56+index*42;
        var selected=focus===i;
        rect(40,y,720,40,selected?'#520f1a':'#161618');
        if(selected){rect(40,y,5,44,'#ed243d');}
        rect(50,y+39,700,1,selected?'#941528':'#29292c');
        text(pair[0],60,y+24,20,white);text(pair[1],736,y+24,19,selected?'#ffffff':'#d1cdd0','right',true,464);
        hit(40,y,720,40,function(){change(i);});
    });
}
function tripDistance(){
    if(!measured||!previousSample){return '—';}
    return '≈ '+(distance/(metric?1:1.609344)).toFixed(2)+(metric?tr(' км',' km',' км'):' mi');
}
function trip(){
    var braking=num('BrkLevel',0,7)>0;
    var engine=num('EngineSpeed',0,8000);
    text('RPM '+(engine===null?'—':engine*2),740,86,17,teal,'right',true,125);
    [[tr('Торможение · RAW','Brake pressure · RAW','Гальмування · RAW'),raw('BrakePressure')],
     [tr('Уровень торможения','Brake level','Рівень гальмування'),raw('BrkLevel')],
     [tr('За время обзора','Overview distance','За час огляду'),tripDistance()],
     [tr('Запрос','Query','Запит'),statusText()]].forEach(function(pair,i){
        var x=55+(i%2)*360,y=85+Math.floor(i/2)*79;
        text(pair[0],x,y,19,muted);text(pair[1],x,y+33,26,i<2&&braking?red:white,'left',true,324);
    });
    text('FPS '+(fps||'—')+'   ·   '+tr('Кадр ','Paint ','Кадр ')+paint+tr(' мс   ·   ',' ms   ·   ',' мс   ·   ')+tr('Цикл ','Cycle ','Цикл ')+(cycle||'—')+tr(' мс',' ms',' мс'),400,246,17,teal,'center');
    text(tr('Фары / ПТФ / TNS  ','Lights / Fog / TNS  ','Фари / ПТФ / TNS  ')+raw('Headlight_OutputControl')+' / '+raw('FrontFogLight_OutputControl')+' / '+raw('TNS_Lamp_OutputStatus'),400,272,16,muted,'center');
    text(tr('Обзор','Overview','Огляд')+' '+(stats.intervals?Math.round(stats.elapsed/stats.intervals)+tr(' мс',' ms',' мс'):'—'),
        740,165,16,muted,'right',false,154);
    var ms=tr(' мс',' ms',' мс'),hz=cycle?(1000/cycle).toFixed(1):'—';
    text(profileName()+'   ·   '+hz+tr(' Гц',' Hz',' Гц')+'   ·   Lua '+(stats.lua===null?'—':stats.lua)+ms+
        tr('   ·   Ответ получен ','   ·   Reply age ','   ·   Відповідь отримано ')+(lastReply?Math.max(0,+new Date()-lastReply)+' '+ms:'—'),400,300,17,white,'center',false,730);
    text(tr('Запрос ср. / макс. ','Query avg / max ','Запит сер. / макс. ')+(stats.count?Math.round(stats.total/stats.count)+' / '+stats.max+ms:'—')+
        tr('   ·   Ошибки / тайм-ауты ','   ·   Errors / timeouts ','   ·   Помилки / тайм-аути ')+stats.errors+' / '+stats.timeouts,400,329,17,muted,'center',false,730);
    text(tr('Возраст данных света и тормоза ','Light and brake reply age ','Вік даних світла та гальм ')+(snapshot?Math.max(0,+new Date()-snapshot)+ms:'—'),400,356,16,muted,'center');
    var d=stats.dashboard;
    if(d){
        text(tr('Lua / запрос / до отрисовки ','Lua / query / through paint ','Lua / запит / до малювання ')+
            (d.lua===null?'—':d.lua)+' / '+d.request+' / '+d.canvas+ms,400,381,15,muted,'center',false,730);
    }
    ageTimer=setTimeout(refreshAge,500);
    text(tr('Закрыть  ×','Close  ×','Закрити  ×'),400,422,21,teal,'center',true);
    hit(0,374,800,106,back);
}
function overview(){
    if(overlay==='clock'){clockPanel();return;}
    if(overlay==='settings'){settings();return;}
    if(overlay==='trip'){trip();return;}
    var t=themes[themeIndex];
    loadImages(t);
    var speed=num('VehicleSpeed',0,40000),rpm=num('EngineSpeed',0,8000),fuel=fuelEstimate;
    var selector=num('TransmChangeLeverPosition',1,4),gear=num('TransmissionGearPosition',1,6);
    var cool=num('EngClnt_Te_Actl',1,254),brake=num('BrkLevel',0,7),high=num('Headlight_HiBeam_OutputStatus',0,1);
    var wipe=num('FrontWiper_Relay_OutputStatus',0,1),now=+new Date();
    var dt=lastFrame?Math.max(0,Math.min(160,now-lastFrame)):0;
    lastFrame=now;
    if(!windowStart||now<windowStart){windowStart=now;frames=0;}
    frames++;
    if(now-windowStart>=1000){fps=Math.round(frames*1000/(now-windowStart));frames=0;windowStart=now;}
    var target=rpm===null?null:rpm*2;
    needle=target;
    var step=steps[precision];
    shownRpm=digits(target,step,shownRpm,step/10);
    var output=num('Headlight_OutputControl',0,4),tns=num('TNS_Lamp_OutputStatus',0,1);
    if(output===4&&tns===1){high=1;}
    var low=high===0&&output===3&&tns===1;
    var parking=high!==1&&output===2&&tns===1;
    if(animated){phase+=dt;}
    var data={scaleRpm:needle, motion:animated, time:phase,
        speed:displaySpeed(speed),displayRpm:shownRpm,
        rpm:target,gear:selector===4?'D'+(gear||''):[null,'P','R','N'][selector]||null,
        celsius:cool===null?null:cool-40,
        fuel:fuel===null?null:Math.min(100,Math.round(fuel*100/184)),
        level:brake,braking:brake===null?null:brake>0};
    function degrees(key){
        var rawValue=num(key,1,254);
        return rawValue===null?null:rawValue-40;
    }
    var gt=themeIndex!==1, fog=num('FrontFogLight_OutputControl',0,1);
    data.fog=low&&fog===1;
    data.mph=speed===null?null:speed/160.9344;
    data.lang=languages[language];
    data.metric=metric;
    data.fahrenheit=mode>=2;
    data.cool=data.celsius;
    data.intake=degrees('DR_IntakeAirTemp');
    data.outside=degrees('Out-CarTemperature');

    data.light=high===1?'high':low?'low':parking?'parking':null;
    data.unknown={high:high===null,low:!parking&&(high===null||output===null||tns===null),
        fog:high===null||(high===0&&(fog===null||output===null||tns===null)),brake:brake===null,wiper:wipe===null};
    data.wiper=wipe===1;
    data.wiperPhase=animated?(1-Math.cos(phase/170))/2:0;
    data.brake=data.braking;
    data.model=style;
    if(!gt||!animated){clearFeedback();}
    else if(!data.gear){previousGear=null;gearFlash=false;clearTimeout(gearTimer);}
    else{
        if(previousGear&&previousGear!==data.gear){
            clearTimeout(gearTimer);gearFlash=true;gearTimer=setTimeout(endGearFlash,360);
        }
        previousGear=data.gear;
    }
    data.gearFlash=gearFlash;
    data.viewFlash=viewFlash;
    data.appearance=['auto','normal','night'][appearance];
    data.rear=rear;
    data.gtView=rear?'rear34':'front34';
    data.music=!!track;
    data.track=track;
    data.clock=clock();
    if(!data.clock){data.clock=tr('Нет часов','No clock','Немає часу');}
    else if(!gt&&data.clock.length>6){data.clock=data.clock.slice(-5);}
    data.status=status==='ready'?'MAZDA MONITOR   /   beta9':statusText();
    if(animated&&data.outside!==null&&data.outside<=4){data.time=now;}
    data.missing=status!=='ready'&&speed===null&&rpm===null;
    data.unavailable=status==='missing'||status==='offline'||
        (status==='ready'&&speed===null&&rpm===null&&!Object.keys(values).length);
    if(data.unavailable)data.missing=true;
    if(gt)data.notice=notices.update(data);
    data.trip=tripDistance();
    data.showTabs=showTabs;
    updateIntro(data,now,speed);
    renderer.draw(c,t,data,{gtWheel:images.wheel,gtBase:images.base,gtFront34:images.front34,
        ghost0:images.ghost0,ghost1:images.ghost1,ghost2:images.ghost2,
        cutback0:images.cutback0,cutback1:images.cutback1,cutback2:images.cutback2});
    paint=Math.max(0,+new Date()-now);
    hit(740,0,60,48,function(){openPanel('settings');});
    hit(580,0,160,48,function(){openPanel('trip');});
    if(gt){
        hit(744,406,56,74,function(){showTabs=!showTabs;draw();});
        hit(582,406,162,74,function(){openPanel('trip');});
    }
    if(!gt||showTabs){
        for(var j=0;j<5;j++){hit(j*160,gt?362:436,160,44,goTab(j));}
    }
    var speedBox=renderer.speedTarget(t.layout);
    if(speedBox)hit(speedBox[0],speedBox[1],speedBox[2],speedBox[3],quickTheme);
    // Register below the tab targets so an open tab strip always wins.
    if(t.layout==='minimal'){
        hit(469,262,320,98,function(){change(1);});
    }else if(gt){
        hit(333,162,383,176,function(){change(1);});
        hit(665,305,125,94,function(){change(1);});
    }else{hit(223,114,554,258,function(){change(1);});}
    if(animated&&themeIndex===0&&wipe===1){
        frame=setTimeout(wipeFrame,Math.max(90,Math.min(250,paint*2)));
    }
}
function wipeFrame(){
    // Avoid starting a heavy extra paint when the bridge may already have a result.
    if(pending&&paint>=60){frame=setTimeout(wipeFrame,100);return;}
    draw();
}
function raw(k){var v=val(k);return v===null?'—':v===''?'∅':v;}
function pad(k){
    var h=val('PAD_LVLCnt_'+k);
    if(!h||!/^[0-9a-f]{8}$/i.test(h)){return '—';}
    var b=parseInt(h.slice(6)+h.slice(4,6)+h.slice(2,4)+h.slice(0,2),16);
    var e=(b>>>23)&255;
    return !b?'0':e===255?'—':((b>>>31?-1:1)*(b%8388608+(e?8388608:0))*Math.pow(2,(e||1)-150)).toFixed(3);
}
function panel(){
    var n=num('Battery_StateOfCharge',0,200),m=val('CrntVehMillege');
    var km=m&&/^[a-f0-9]{6}$/i.test(m)?parseInt(m.slice(4)+m.slice(2,4)+m.slice(0,2),16):null;
    var data=tab===1?[
        [tr('Нагрузка · RAW','Engine load · RAW','Навантаження · RAW'),raw('EngineLoad')],[tr('Педаль газа','Accelerator pedal','Педаль газу'),raw('AccelPedalPosition')],
        [tr('Давление тормозов','Brake pressure','Тиск гальм'),raw('BrakePressure')],[tr('Руль','Steering wheel','Кермо'),raw('SteeringWheel')],
        [tr('Продольное ускорение','Longitudinal acceleration','Поздовжнє прискорення'),raw('LongitudinalAccelerometer')],[tr('Боковое ускорение','Lateral acceleration','Бічне прискорення'),raw('LateralAcceleration')],
        [tr('Вращение кузова','Yaw rate','Обертання кузова'),raw('YawRate')],[tr('Импульс топлива','Fuel pulse','Імпульс пального'),raw('FuelPulse')]
    ]:tab===2?[
        [tr('Заряд АКБ','Battery charge','Заряд АКБ'),n===null?'—':n/2+' %'],[tr('Омыватель','Washer fluid','Омивач'),raw('WshrLvl_D_Actl')],
        [tr('Дальний свет','High beams','Дальнє світло'),raw('Headlight_HiBeam_OutputStatus')],[tr('Дворники','Wipers','Двірники'),raw('FrontWiper_Relay_OutputStatus')],
        [tr('PAD   левый передний','PAD   front left','PAD   лівий передній'),pad('FL')],[tr('PAD   правый передний','PAD   front right','PAD   правий передній'),pad('FR')],
        [tr('PAD   левый задний','PAD   rear left','PAD   лівий задній'),pad('RL')],[tr('PAD   правый задний','PAD   rear right','PAD   правий задній'),pad('RR')]
    ]:[
        [tr('Пробег по SMDB','SMDB mileage','Пробіг за SMDB'),km&&km<16777215?Math.round(km/(metric?1:1.609344))+(metric?tr(' км',' km',' км'):' mi'):'—'],
        [tr('Номер записи PT','PT record number','Номер запису PT'),raw('PTDriveRecordNumber')],
        [tr('Масло · интервал','Oil change · interval','Олива · інтервал'),raw('OilRemainingDistance')],[tr('Масло · флаг','Oil change · flag','Олива · прапорець'),raw('OilChangeDue')],
        [tr('Ротация · интервал','Tire rotation · interval','Ротація · інтервал'),raw('TireRemainingDistance')],[tr('Ротация · флаг','Tire rotation · flag','Ротація · прапорець'),raw('TireRotationDue')],
        [tr('ТО · интервал','Maintenance · interval','ТО · інтервал'),raw('SchMaintRemainingDistance')],[tr('ТО · флаг','Maintenance · flag','ТО · прапорець'),raw('SchMaintDue')]
    ];
    if(extra){
        data=tab===1?[
            [tr('Передача · код','Gear · code','Передача · код'),raw('TransmissionGearPosition')],[tr('Селектор · код','Selector · code','Селектор · код'),raw('TransmChangeLeverPosition')],
            [tr('Уклон','Slope','Нахил'),raw('DR_Slope')],[tr('Торможение','Braking','Гальмування'),raw('BrkLevel')],
            [tr('Качество · тормоза','Brake pressure · quality','Якість · гальма'),raw('BrakePressure_Qf')],[tr('Счётчик торможений','Brake count','Лічильник гальмувань'),raw('BrkFrsCnt_L')],
            [tr('Качество · продольное','Longitudinal accel · quality','Якість · поздовжнє'),raw('LongitudinalAccelerometer_Qf')],[tr('Качество · боковое','Lateral accel · quality','Якість · бічне'),raw('LateralAccelaration_Qf')]
        ]:tab===2?[
            [tr('Масло · индекс','Oil · index','Олива · індекс'),raw('Oil_deteriorate_Level')],[tr('Масло · сигнал','Oil · warning','Олива · сигнал'),raw('Oil_deteriorate_warning')],
            [tr('Передние ПТФ','Front fog lights','Передні ПТФ'),raw('FrontFogLight_OutputControl')],[tr('Датчик дождя','Rain sensor','Датчик дощу'),raw('Rainsensor_InputStatus')],
            [tr('Кондиционер · давление','A/C pressure','Кондиціонер · тиск'),raw('AC_Pressure')],[tr('Компрессор','Compressor','Компресор'),raw('AC_Compressure_Status')],
            [tr('Обогрев','Heater','Обігрів'),raw('HeaterControl_Level')],[tr('Вентилятор','Blower','Вентилятор'),raw('BlowerSpeed')]
        ]:[
            [tr('Предупреждения PCM · HEX','PCM warnings · HEX','Попередження PCM · HEX'),raw('PCM_Warning_status2')],[tr('Масло · индекс HEX','Oil index · HEX','Олива · індекс HEX'),raw('DR_Oil_deterioriate_Level')],
            [tr('Свет · HEX','Lights · HEX','Світло · HEX'),raw('HeadlightControl')],[tr('Дворники · HEX','Wipers · HEX','Двірники · HEX'),raw('WiperControl')],
            [tr('Климат · HEX','Climate · HEX','Клімат · HEX'),raw('Heater_Control')],[tr('Фильтр · дистанция','Filter · distance','Фільтр · відстань'),raw('ACFiltr_Distance')],
            [tr('Торможения · PID','Brake count · PID','Гальмування · PID'),raw('BrkTotalCount')],[tr('Руль · PID','Steering · PID','Кермо · PID'),raw('SteeringWheelAngle')]
        ];
    }
    for(var i=0;i<8;i++){
        var x=26+(i%2)*385,y=81+Math.floor(i/2)*78;
        text(data[i][0],x,y,18,muted);
        text(data[i][1],x,y+32,29,i===0?teal:white,'left',true,340);
        if(i<6){rect(x,y+56,352,1,line);}
    }
    text(tab===2&&!extra?tr('PAD · float32, единицы неизвестны. Остальные коды — RAW.','PAD · float32, units unknown. Other codes are raw.','PAD · float32, одиниці невідомі. Решта кодів — RAW.'):tr('Без единиц — RAW. Шкала не подтверждена.','Values without units are raw. Scale unverified.','Без одиниць — RAW. Шкалу не підтверджено.'),26,393,17,orange,'left',false,550);
    rect(614,366,162,44,line);
    text(extra?'‹   2 / 2':'1 / 2   ›',695,389,21,teal,'center',true);
    hit(605,356,195,59,goTab(tab));
}
function choose(i){return function(){group=i;level=1;row=0;reload();};}
function selectRow(i){return function(){row=i;level=2;draw();};}
function catalog(){
    var i,x,y,key,d;
    if(!level){
        for(i=0;i<8;i++){
            x=22+(i%2)*384;y=70+Math.floor(i/2)*83;
            rect(x,y,372,74,i===group?'#19413f':'#182735');
            if(i===group){rect(x,y,4,74,teal);}
            text(titles[language][i],x+16,y+24,23,white,'left',true);
            text(names[i],x+16,y+52,17,muted);text('›',x+349,y+35,30,teal,'center');
            hit(x,y,372,74,choose(i));
        }
        return;
    }
    text(names[group],25,82,19,teal);
    text(keys.length?(row+1)+' / '+keys.length:'—',767,82,19,muted,'right');
    if(!keys.length){text(statusText(),400,234,26,white,'center');return;}
    if(level===2){
        key=keys[row];d=values[key];
        text(key,26,140,27,white,'left',true,738);
        text(d[0]+'   /   '+d[1]+tr(' байт',Number(d[1])===1?' byte':' bytes',' Б'),26,181,20,muted);
        var v=raw(key);
        text(v.slice(0,32),26,238,29,teal,'left',true,735);
        text(v.slice(32),26,278,29,teal,'left',true,735);
        text(d[0]==='binary'&&d[1]>32?tr('HEX · первые 32 байта','HEX · first 32 bytes','HEX · перші 32 байти'):tr('Исходное значение SMDB','Raw SMDB value','Початкове значення SMDB'),26,333,18,muted);
    }else{
        var from=Math.floor(row/5)*5;
        for(i=from;i<Math.min(keys.length,from+5);i++){
            key=keys[i];d=values[key];y=105+(i-from)*51;
            if(i===row){rect(16,y,768,50,'#19413f');rect(16,y,4,50,teal);}
            text(key,30,y+26,20,white,'left',false,507);
            text(d[0]==='binary'&&d[1]>5?'HEX · '+d[1]+tr(' Б',' B',' Б'):raw(key),763,y+26,20,teal,'right',true,207);
            hit(16,y,768,50,selectRow(i));
        }
    }
    rect(16,364,179,47,line);rect(605,364,179,47,line);
    text(tr('‹   Назад','‹   Previous','‹   Назад'),106,388,19,white,'center');text(tr('Далее   ›','Next   ›','Далі   ›'),694,388,19,white,'center');
    text(level===2?tr('К списку','Back to list','До списку'):tr('Выбрать поле','Select field','Вибрати поле'),400,388,19,teal,'center');
    hit(16,364,179,50,function(){move(-1,true);});
    hit(605,364,179,50,function(){move(1,true);});
    hit(196,364,408,50,select);
}
function refreshAge(){if(overlay==='trip'){draw();}}
function draw(){
    clearTimeout(ageTimer);
    clearTimeout(frame);
    if(paused||disposed){return;}
    if(tab||themeIndex===1)notices.reset();
    hits=[];
    if(tab||overlay){header();}else{hit(0,0,56,54,back);}
    if(tab===0){overview();}
    else if(tab===4){catalog();}
    else{panel();}
    if(tab&&!overlay){foot();}
}
function move(delta,page){
    if(tab===4&&level){
        if(!keys.length){return;}
        var step=page&&level===1?5:1;
        if(step===5){row=((Math.floor(row/5)+delta+Math.ceil(keys.length/5))%Math.ceil(keys.length/5))*5;}
        else{row=(row+delta+keys.length)%keys.length;}
    }else if(tab===4&&!page){group=(group+delta+8)%8;}
    else{goTab((tab+delta+5)%5)();return;}
    draw();
}
function select(){
    if(tab!==4){units();return;}
    if(!level){choose(group)();return;}
    if(keys.length){level=level===1?2:1;draw();}
    else{reload();}
}
var exitTimer,exitStart=null;
function cancelExit(){
    clearTimeout(exitTimer);exitStart=null;
}
function finishExit(){
    cancelExit();
    if(!disposed)api.close();
}
function exitFrame(){
    if(exitStart===null||disposed)return;
    var elapsed=+new Date()-exitStart;
    if(elapsed<0||elapsed>=720){finishExit();return;}
    try{
        renderer.shutdown(c,{gtBase:images.base,gtFront34:images.front34,gtWheel:images.wheel},rear,elapsed/720);
    }catch(ignore){finishExit();return;}
    exitTimer=setTimeout(exitFrame,Math.min(720-elapsed,65));
}
function exitOverview(){
    if(!animated||status!=='ready'||num('VehicleSpeed',0,40000)!==0){
        api.close();return;
    }
    suspend();
    exitStart=+new Date();
    exitFrame();
}
function back(){
    if(overlay==='clock'){overlay='settings';draw();return;}
    if(overlay){overlay="";draw();return;}
    if(!tab&&showTabs){showTabs=false;draw();return;}
    if(level===2){level=1;draw();}
    else if(level){level=0;reload();}
    else if(tab){goTab(0)();}
    else if(api){exitOverview();}
}
function onInput(action,phase){
    if(exitStart!==null&&action==='back'&&phase!=='press'){finishExit();return true;}
    if(introStart!==null){stopIntro();draw();}
    if(action==='home'){return false;}
    if(phase==='press'||paused||disposed){return true;}
    if(overlay){
        if(action==='back'||overlay==='trip'){back();}
        else if(overlay==='clock'){
            if(action==='select'){clockAction(part);}
            else{part=(part+(['left','rotateLeft','up'].indexOf(action)>=0?5:1))%6;draw();}
        }
        else if(action==='select'){change(focus);}
        else{focus=order[(order.indexOf(focus)+(['left','rotateLeft','up'].indexOf(action)>=0?order.length-1:1))%order.length];draw();}
        return true;
    }
    if(action==='down'&&!tab){openPanel('settings');return true;}
    if(action==='up'&&tab===0){toggleLanguage();}
    else if((action==='up'||action==='down')&&tab>0&&tab<4){goTab(tab)();}
    else if(action==='back'){back();}
    else if(action==='select'){select();}
    else if(action==='left'||action==='right'){move(action==='left'?-1:1,true);}
    else{move(action==='rotateLeft'||action==='up'?-1:1,false);}
    return true;
}
canvas.onclick=function(event){
    if(exitStart!==null){finishExit();return;}
    if(paused||disposed){return;}
    if(introStart!==null){stopIntro();draw();return;}
    var b=canvas.getBoundingClientRect(),x=(event.clientX-b.left)*800/(b.right-b.left),y=(event.clientY-b.top)*480/(b.bottom-b.top);
    for(var i=0;i<hits.length;i++){
        var h=hits[i];if(x>=h[0]&&x<h[0]+h[2]&&y>=h[1]&&y<h[1]+h[3]){h[4]();return;}
    }
};
// Never extend the life of an old control sample with a partial read.
var replyLimit=1200;
function expireSnapshot(){
    if(paused||disposed||tab||!lastReply){return;}
    var age=+new Date()-lastReply;
    if(age>=0&&age<replyLimit){expiry=setTimeout(expireSnapshot,replyLimit-age);return;}
    snapshot=0;lastVisual=null;serviceClock=null;
    clearTrack();values={};status='missing';previousSample=null;lastReply=0;resetMotion();filterFuel();
    draw();
}
function pollDraw(valid){
    // Skip redundant frames only for an unchanged Overview. Never debounce an edge.
    if(tab||overlay||!valid){lastVisual=null;draw();return;}
    var key=JSON.stringify([values,clock(),track,tripDistance(),Math.round(fuelEstimate*100),
        themeIndex,rear,style,appearance,animated,language,mode,showTabs,precision]);
    if(key===lastVisual&&!(animated&&themeIndex===0&&num('FrontWiper_Relay_OutputStatus',0,1)===1)){return false;}
    lastVisual=key;draw();return true;
}
function poll(beforePaint){
    if(paused||pending||!api||(tab===4&&!level)){return;}
    var token=epoch,op=tab===4?groups[group]:tab===3?(extra?'pid':'history'):'current',start=+new Date();
    if(!tab&&profile){op=profile===1?'fast':'compact';}
    // Media rides along with valid overview responses, never replacing a sample.
    var args=tab?{}:{listen:true};
    if(!tab&&knownTrack){args.known=knownTrack;}
    pending=true;
    var finished=false,sending=true,queued=null;
    function complete(err,r){
        // Synchronous SDK failures must not replace the frame being presented.
        if(sending&&beforePaint===true){
            if(!queued){queued=function(){complete(err,r);};}
            return;
        }
        if(finished){return;}
        finished=true;
        pending=false;
        if(paused){return;}
        if(token!==epoch){poll();return;}
        var valid=!err&&r&&r.group===op&&r.values;
        var now=+new Date();
        latency=Math.max(0,now-start);
        // Bound the age of a successful Overview response even after the expiry timer fired.
        if(!tab&&(now<start||latency>=replyLimit)){valid=false;}
        if(!tab){
            if(valid&&!overlay&&stats.wasOverview&&lastReply&&now>lastReply){
                stats.intervals++;stats.elapsed+=now-lastReply;
            }
            stats.wasOverview=valid&&!overlay;
            stats.lua=valid&&typeof r.serviceMs==='number'?r.serviceMs:null;
            if(valid){
                stats.count++;stats.total+=latency;stats.max=Math.max(latency,stats.max);}
            else{stats.errors++;if(/timed? ?out/i.test(String(err))){stats.timeouts++;}}
        }
        values=valid?r.values:{};
        if(!tab){snapshot=valid?now:0;}
        var stale=valid&&(op==='current'||op==='compact'||op==='fast')&&tab!==4&&shutdownPattern();
        if(stale){valid=false;values={};snapshot=0;}
        if(!tab){
            if(!valid){notices.reset();clearTrack();}
            else if(r.track!==undefined){
                showTrack(r.track);
                knownTrack=track&&typeof r.trackToken==='string'&&/^\d+:\d+$/.test(r.trackToken)&&r.trackToken.length<=40?r.trackToken:null;
            }else if(!knownTrack||knownTrack!==r.trackToken){clearTrack();}
            clearTimeout(expiry);
            cycle=lastReply&&now>=lastReply?now-lastReply:0;
            lastReply=valid?now:0;
            if(valid){expiry=setTimeout(expireSnapshot,replyLimit);}
            else{resetMotion();}
            receiveTime(valid?r.localTime:null,now);
            filterFuel();
            sampleTrip();
        }
        keys=tab===4?Object.keys(values).sort():[];
        if(row>=keys.length){row=0;level=level===2?1:level;}
        status=valid?'ready':'missing';
        // Pipeline bridge latency with Canvas work, never with another request.
        // Preserve headroom on cheap frames, overload, errors and synchronous SDKs.
        var afterPaint=null;
        if(!tab&&profile===1&&valid){
            if(!sending&&latency>=180&&latency<600&&paint>=50&&paint<250&&
                    (!overlay||overlay==='trip')){
                afterPaint=poll(true);
            }else{timer=setTimeout(poll,nextDelay(latency));}
        }
        var painted=pollDraw(valid);
        var end=+new Date();
        if(painted&&end>=now&&now>=start){
            stats.dashboard={lua:stats.lua,request:latency,canvas:end-start};
        }
        var delay=tab>=3?8000:tab?1000:nextDelay(Math.max(0,end-start));
        if(!tab){
            failures=valid?0:Math.min(5,failures+1);
            if(!valid){delay=stale?3500:[0,250,500,1000,2000,3500][failures];}
        }else if(!valid){delay=3500;}
        if(tab||profile!==1||!valid){timer=setTimeout(poll,delay);}
        if(afterPaint){afterPaint();}
    }
    try{api.request(op,args,complete,5500);}catch(e){if(finished){throw e;}complete(e);}
    sending=false;return queued;
}
function reload(){
    notices.reset();clearTrack();
    clearTimeout(expiry);serviceClock=null;resetStats();paint=0;
    clearTimeout(timer);epoch++;values={};keys=[];previousSample=null;resetMotion();lastReply=0;cycle=0;historyFuel=[];fuelEstimate=null;
    status=!api?'offline':tab===4&&!level?'groups':'loading';
    draw();poll();
}
function suspend(){
    oemChecked=null;oemValue=null;renderer.fadeTheme(canvas,false);cancelExit();stopIntro();notices.reset();clearFeedback();clearTrack();paused=true;clearTimeout(expiry);clearTimeout(ageTimer);clearTimeout(timer);clearTimeout(frame);epoch++;previousSample=null;}
if(api){
    api.onInput(onInput);
    api.onSuspend(suspend);
    api.onResume(function(){if(!disposed&&paused){cancelExit();paused=false;reload();}});
    api.onDispose(function(){disposed=true;suspend();releaseImages();canvas.onclick=null;});
    status='loading';
    if(animated)introStart=+new Date();
    draw();api.ready();
}
reload();
}());
