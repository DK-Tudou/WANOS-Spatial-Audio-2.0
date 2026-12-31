(function(){
'use strict';
var panel=document.createElement('section');
panel.id='debugPanel';panel.className='debug-panel';panel.hidden=true;panel.setAttribute('aria-label','场景调试');
panel.innerHTML='<header><strong>场景调试</strong><button type="button" aria-label="关闭调试面板" data-debug-close>×</button></header><details><summary>账号</summary><button type="button" data-debug-phone>手机号登录<span aria-hidden="true">↗</span></button><button type="button" data-debug-register>注册账号<span aria-hidden="true">↗</span></button><button type="button" data-debug-reset>忘记密码<span aria-hidden="true">↗</span></button><button type="button" data-debug-scan>模拟扫码成功<span aria-hidden="true">↗</span></button></details>';
panel.insertAdjacentHTML('beforeend','<details><summary>设备</summary><div class="debug-device-scenes" role="group" aria-label="设备场景"><button type="button" data-debug-devices="single" aria-pressed="false">单设备</button><button type="button" data-debug-devices="multiple" aria-pressed="true">多设备</button></div></details>');
panel.querySelector('header').insertAdjacentHTML('afterend',
  '<div class="debug-device-scenes debug-style-scenes" role="group" aria-label="界面样式">' +
  '<button type="button" data-debug-style="1" aria-pressed="true">默认模式</button>' +
  '<button type="button" data-debug-style="2" aria-pressed="false">简洁模式</button></div>');
var restoreDefaults = document.createElement('button');
restoreDefaults.type = 'button';
restoreDefaults.className = 'debug-restore-defaults';
restoreDefaults.textContent = '恢复默认';

restoreDefaults.addEventListener('click', function () {
  var resetKeys = [
    'wanos.quick-card-order', 'wanos.quick-card-display',
    'wanos.signal-console.v1', 'wanos.voice-effect.v1', 'wanos.headphone-presets.v1',
    'wanos.channel-presets.v1', 'wanos.channel-devices.v2', 'wanos.channel-app-assignments',
    'wanos.game-preset-settings.v1', 'wanos.app-preferences.v1', 'wanos-theme',
    'wanos-space-green', 'wanos-space-cyan', 'wanos-space-purple', 'wanos-space-red', 'wanos-space-amber'
  ];
  try {
    var profilesKey = 'wanos.channel-preset-settings.v1';
    var profiles = JSON.parse(localStorage.getItem(profilesKey) || '{}') || {};
    var custom = JSON.parse(localStorage.getItem('wanos.channel-custom-presets.v1') || '{}') || {};
    var customProfiles = Object.create(null);
    Object.keys(custom).forEach(function (channel) {
      if (!Array.isArray(custom[channel])) return;
      custom[channel].forEach(function (preset) {
        if (!preset || typeof preset.name !== 'string') return;
        var key = channel + '::' + preset.name.trim();
        if (Object.hasOwn(profiles, key)) customProfiles[key] = profiles[key];
      });
    });
    if (Object.keys(customProfiles).length) localStorage.setItem(profilesKey, JSON.stringify(customProfiles));
    else localStorage.removeItem(profilesKey);
    resetKeys.forEach(function (key) { localStorage.removeItem(key); });
    sessionStorage.removeItem('wanos.debug-devices');
  } catch (error) {
    restoreDefaults.textContent = '恢复失败，点击重试';
    return;
  }
  location.reload();
});
var styleButtons = panel.querySelectorAll('[data-debug-style]');
document.body.dataset.debugStyle = '1';
styleButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    if (document.body.dataset.debugStyle === button.dataset.debugStyle) return;
    document.body.dataset.debugStyle = button.dataset.debugStyle;
    document.querySelector('.theme-choice[data-theme="green"]')?.click();
    styleButtons.forEach(function (option) {
      option.setAttribute('aria-pressed', String(option === button));
    });
  });
});
var devices=Array.from(document.querySelectorAll('.device-list .device[data-device]'));
function deviceScene(scene){
cancelInsertion();
var active=devices.find(function(d){return d.getAttribute('aria-pressed')==='true'})||devices[0];
devices.forEach(function(d,i){d.hidden=scene==='single'&&d!==active;d.querySelector('.device__index').textContent=String(i+1).padStart(2,'0')});
var count=document.querySelector('.device-panel__count b');
if(count)count.textContent=String(scene==='single'?Math.min(devices.length,1):devices.length).padStart(2,'0');
document.body.dataset.debugDevices=scene;
panel.querySelectorAll('[data-debug-devices]').forEach(function(button){button.setAttribute('aria-pressed',String(button.dataset.debugDevices===scene))});
try{sessionStorage.setItem('wanos.debug-devices',scene)}catch(e){}
}
var insertionTimers=[],insertionToast=null;
function cancelInsertion(){
insertionTimers.forEach(clearTimeout);insertionTimers=[];
if(insertionToast){insertionToast.remove();insertionToast=null}
devices.forEach(function(d){if(d.disabled){d.disabled=false;d.querySelector('.device__status').innerHTML='<i></i>在线';d.querySelector('.device__status').className='device__status device__status--online';d.setAttribute('aria-label',d.querySelector('.device__name').textContent+'，在线')}});
var control=panel.querySelector('[data-debug-insert]');if(control)control.disabled=false;
}
panel.querySelector('[aria-label="设备场景"]').parentElement.insertAdjacentHTML('beforeend','<div class="debug-scenarios debug-insert"><button type="button" data-debug-insert>单设备 → 插入新设备</button></div>');
panel.querySelector('[data-debug-insert]').addEventListener('click',function(){
deviceScene('single');
var control=this;control.disabled=true;setOpen(false);
var active=devices.find(function(d){return d.getAttribute('aria-pressed')==='true'})||devices[0];
var added=devices.find(function(d){return d!==active});
if(!added){control.disabled=false;return}
var name=added.querySelector('.device__name').textContent;
devices.forEach(function(d){d.hidden=d!==active&&d!==added});
added.querySelector('.device__status').innerHTML='<i></i>连接中…';
added.querySelector('.device__status').className='device__status device__status--connecting';
added.setAttribute('aria-label',name+'，连接中');added.disabled=true;
devices.filter(function(d){return !d.hidden}).forEach(function(d,i){d.querySelector('.device__index').textContent=String(i+1).padStart(2,'0')});
document.querySelector('.device-panel__count b').textContent='02';
document.body.dataset.debugDevices='multiple';
panel.querySelectorAll('[data-debug-devices]').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.debugDevices==='multiple'))});
try{sessionStorage.removeItem('wanos.debug-devices')}catch(e){}
insertionTimers.push(setTimeout(function(){
added.querySelector('.device__status').innerHTML='<i></i>已连接';
added.querySelector('.device__status').className='device__status device__status--online';
added.setAttribute('aria-label',name+'，已连接');
added.disabled=false;
control.disabled=false;
},2200));
});
panel.querySelectorAll('[data-debug-devices]').forEach(function(button){button.addEventListener('click',function(){deviceScene(button.dataset.debugDevices)})});
try{if(sessionStorage.getItem('wanos.debug-devices')==='single')deviceScene('single')}catch(e){}
panel.insertAdjacentHTML('beforeend','<details><summary>启动与更新</summary><div class="debug-scenarios"><button type="button" data-debug-update="optional" style="grid-column:1/-1">发现新版本 · 非强制更新</button><button type="button" data-debug-update="ready">强制更新 · 无需下载</button><button type="button" data-debug-update="available">强制更新 · 需下载</button></div></details>');
panel.querySelectorAll('[data-debug-update]').forEach(function(button){button.addEventListener('click',function(){setOpen(false);window.dispatchEvent(new CustomEvent('wanos-debug-update',{detail:{state:button.dataset.debugUpdate}}))})});

panel.insertAdjacentHTML('beforeend','<details><summary>网络</summary><div class="debug-device-scenes" role="group" aria-label="网络场景"><button type="button" data-debug-network="offline" aria-pressed="false">无网络</button><button type="button" data-debug-network="online" aria-pressed="true">有网络</button></div></details>');
panel.querySelectorAll('[data-debug-network]').forEach(function(button){button.addEventListener('click',function(){
panel.querySelectorAll('[data-debug-network]').forEach(function(item){item.setAttribute('aria-pressed',String(item===button))});
setOpen(false);window.dispatchEvent(new CustomEvent(button.dataset.debugNetwork==='offline'?'wanos-debug-offline':'wanos-debug-online'));
})});
panel.appendChild(restoreDefaults);
var toggle=document.createElement('button');
toggle.type='button';toggle.className='debug-toggle';toggle.setAttribute('aria-label','场景调试');toggle.title='场景调试';toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls','debugPanel');
toggle.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6m-3 0v3M7 9 4 7m13 2 3-2M7 14H3m14 0h4M7 18l-3 3m13-3 3 3M8 10a4 4 0 0 1 8 0v7a4 4 0 0 1-8 0Zm4 0v10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
document.body.append(toggle,panel);
function setOpen(open){panel.hidden=!open;toggle.setAttribute('aria-expanded',String(open))}
toggle.addEventListener('click',function(){setOpen(panel.hidden)});
panel.querySelector('[data-debug-close]').addEventListener('click',function(){setOpen(false);toggle.focus()});
document.addEventListener('pointerdown',function(e){if(!panel.contains(e.target)&&!toggle.contains(e.target))setOpen(false)});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!panel.hidden){setOpen(false);toggle.focus()}});
panel.querySelector('[data-debug-scan]').addEventListener('click',function(){setOpen(false);window.dispatchEvent(new CustomEvent('wanos-debug-scan-success'))});
panel.querySelector('[data-debug-phone]').addEventListener('click',function(){setOpen(false);window.dispatchEvent(new CustomEvent('wanos-debug-phone-login'))});
panel.querySelector('[data-debug-register]').addEventListener('click',function(){setOpen(false);window.dispatchEvent(new CustomEvent('wanos-debug-register'))});
panel.querySelector('[data-debug-reset]').addEventListener('click',function(){setOpen(false);window.dispatchEvent(new CustomEvent('wanos-debug-reset'))});
// A modal dialog occupies the browser top layer, so keep debug controls within it while open.
var observer=new MutationObserver(function(){var active=document.querySelector('dialog[open]');var host=active||document.body;if(toggle.parentElement!==host)host.append(toggle,panel)});
observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open']});
})();
