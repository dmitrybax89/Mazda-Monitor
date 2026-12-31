// Run with Node from the repository root. No car, logs or network needed.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const dir = 'tweaks/mazda-monitor-beta10/assets/';
const source = file => fs.readFileSync(dir + file, 'utf8');
const codes = 'en uk ru es de pl fr it pt tr cs ro nl'.split(' ');
const labels = 'Language Мова Язык Idioma Sprache Język Langue Lingua Idioma Dil Jazyk Limbă Taal'.split(' ');
const rows = new Map();
for (const line of source('languages.js').split('\n').filter(s => s.startsWith('add(['))) {
    const row = JSON.parse(line.slice(4, -2));
    assert.equal(row.length, codes.length);
    assert(row.every(value => typeof value === 'string' && value.trim()));
    assert(!rows.has(row[0]), row[0]);
    rows.set(row[0], row);
}
for (const file of ['view.js', 'renderer.js']) {
    for (const match of source(file).matchAll(/\btr\((?:s,)?'([^']+)'\)/g)) {
        assert(rows.has(match[1]), match[1]);
    }
}
function launch(store) {
    const events = {}, graphics = [], queue = [];
    const gradient = () => ({addColorStop() {}});
    const ctx = new Proxy({
        measureText: s => ({width: String(s).length * 9}),
        createLinearGradient: gradient, createRadialGradient: gradient,
        fillText: value => graphics.push(String(value)),
        fillRect(x,y,w,h) { if (w === 800 && h === 480) graphics.length = 0; }
    }, {get: (obj,k) => obj[k] || (() => {})});
    const canvas = {style:{}, getContext: () => ctx,
        getBoundingClientRect: () => ({left:0,top:0,right:800,bottom:480})};
    const sdk = {ready(){}, close(){}, request(group,args,cb){queue.push(() =>
        cb(null,{group,values:{EngineSpeed:['int',4,'375'],VehicleSpeed:['int',4,'0'],
            Test:['binary',33,'1234']}}));}};
    for (const name of ['Input','Suspend','Resume','Dispose']) sdk['on'+name] = f => events[name]=f;
    const env = {document:{documentElement:{},getElementById:()=>canvas,createElement:()=>canvas},
        localStorage:store, MzdGuiModule:sdk, setTimeout(){}, clearTimeout(){},
        Image:function(){this.width=300;this.height=180;this.complete=true;}};
    env.window=env;
    vm.createContext(env);
    for (const name of ['languages','renderer','view']) vm.runInContext(source(name+'.js'),env);
    const ui = {events,queue,env,press:key=>events.Input(key,'release'),
        tap:(x,y)=>canvas.onclick({clientX:x,clientY:y}),
        has:s=>assert(graphics.includes(s),s+' missing: '+graphics.join('|')),
        reply:()=>queue.shift()(), lang:()=>env.document.documentElement.lang};
    ui.reply();
    return ui;
}
const key='mazda-monitor-beta10.language';
function prefs() {
    return {getItem(k){return k.endsWith('.motion')?'off':this[k];},setItem(k,v){this[k]=v;}};
}
for (const [i,code] of codes.entries()) {
    const store=prefs(), u=launch(store);
    const locale=u.env.MazdaLanguages;
    assert.deepEqual(Array.from(locale.codes),codes);
    for(const [key,row] of rows) assert.equal(locale.get(code,key),row[i]);
    u.press('up');
    for (const name of locale.names) u.has(name);
    u.press('rotateLeft'); u.press('back'); assert.equal(u.lang(),'en');
    assert.equal(store[key],undefined);
    u.press('up');
    for(let j=0;j<i;j++) u.press('rotateRight');
    u.press('select'); assert.equal(u.lang(),code); assert.equal(store[key],code);
    u.press('down'); u.has(labels[i]); u.has(locale.names[i]);
    u.tap(120,243); u.has('Nederlands'); u.press('back'); u.has(labels[i]); u.press('back');
    assert.equal(u.queue.length,0);
    u.press('select');
    for(const tab of ['Dynamics','Systems','Service']){
        u.press('right'); u.reply(); u.has(locale.get(code,tab));
        u.press('down'); u.reply(); u.has('‹   2 / 2');
    }
    u.press('right'); u.has(locale.get(code,'8 GROUPS')); u.press('select'); u.reply();
    u.press('rotateRight'); u.press('select'); u.has('Test');
    u.tap(335,27); u.tap(110,90); u.has('Test'); u.has('HEX · first 32 bytes');
    u.tap(335,27); u.tap(100+(i%2)*382,90+Math.floor(i/2)*58);
    u.has('Test'); u.has(locale.get(code,'HEX · first 32 bytes'));
    assert.equal(u.lang(),code); assert.equal(u.queue.length,0);
    u.events.Dispose();
    const reopened=launch(store); assert.equal(reopened.lang(),code);
    reopened.press('down');reopened.has(locale.get(code,'km/h')+' · °F');
    reopened.events.Dispose();
}
const denied=launch({getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}});
denied.press('up');denied.press('rotateLeft');denied.press('select');assert.equal(denied.lang(),'nl');
denied.press('up');denied.events.Suspend();denied.press('select');denied.events.Resume();
denied.reply();denied.has('Nederlands');denied.press('back');assert.equal(denied.lang(),'nl');
denied.events.Dispose();
console.log(rows.size+' strings × 13 languages, selection, pages, persistence and lifecycle passed');
