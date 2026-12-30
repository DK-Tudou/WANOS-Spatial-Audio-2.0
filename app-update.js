(function(){
'use strict';
var opener=document.querySelector('#utilityMenu [data-feature="更新"]');
if(!opener)return;
var required=false,preloaded=false;
var state='idle',percent=0,timer=null,current='2.6.1',latest='2.7.0',returnFocus=null;
try{current=localStorage.getItem('wanos.demo-version')||current}catch(e){}
var dialog=document.createElement('dialog');
dialog.className='account-dialog app-update-dialog';
dialog.setAttribute('aria-label','软件更新');
document.body.appendChild(dialog);
var descriptions={idle:'尚未检查更新',checking:'正在检查最新版本…',available:'发现新版本',downloading:'正在下载更新…',ready:'更新已下载完成',installing:'正在安装，即将重新进入首页…',latest:'当前已是最新版本'};
function renderRequired(){
dialog.classList.add('app-update-required');
var ready=state==='ready',installing=state==='installing',done=ready||installing;
var text=state==='verifying'?'正在校验已下载的安装包…':state==='preparing'?'正在准备下载…':state==='downloading'?'正在下载 v'+latest+'…':ready?'安装包已下载完成 v'+latest:'正在启动系统安装程序，WANOS 即将退出…';
dialog.innerHTML='<div class="required-heading"><span class="required-shield" aria-hidden="true">!</span><div><h2>重要更新 <small>强制</small></h2><p>v'+current+' <span>→</span> <b>v'+latest+'</b></p></div></div><p class="required-intro">为保障设备安全与稳定，本次更新为<strong>强制更新</strong>。下载完成后点击「立即安装」将启动系统安装程序，WANOS 将退出并在安装完成后自动重启。</p><div class="required-steps"><span class="'+(done?'is-done':state==='downloading'?'is-current':'')+'"><i>'+(done?'✓':'↓')+'</i>下载更新</span><hr><span class="'+(done?'is-current':'')+'"><i>◇</i>安装更新（系统）</span></div><div class="app-update-status" role="status" aria-live="polite"><strong>'+text+'</strong>'+
(state==='downloading'?'<div class="app-update-progress"><progress aria-label="更新下载进度" max="100" value="'+percent+'"></progress><output>'+percent+'%</output></div><p>请保持网络连接，请勿关闭软件。</p>':'')+
(ready?'<p>点击「立即安装」将启动系统安装程序，WANOS 将退出。</p>':'')+'</div><section class="required-notes"><h3>更新内容</h3><ul><li>全新空间音效引擎，低延迟模式全面重构</li><li>新增多设备云端配置同步</li><li>修复图形均衡器拖动偶发卡顿</li><li>底层安全加固（本次为强制更新）</li></ul></section><button type="button" class="account-primary" data-update-action '+(!ready?'disabled':'')+'>'+(ready?'立即安装':installing?'正在启动安装程序…':'下载完成后可安装')+'</button><p class="required-footnote">'+(preloaded?'已开启自动检查更新，安装包已提前下载完成。':'未提前下载更新，需在软件内先完成下载。')+'</p>';
}
function render(){
if(required){renderRequired();return}
dialog.classList.remove('app-update-required');
var busy=['checking','downloading','installing'].includes(state);
dialog.innerHTML=(required?'':'<button class="account-close" type="button" aria-label="关闭更新窗口">×</button>')+'<div class="app-update-heading"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg><div><h2>'+(required?'需要更新':'软件更新')+'</h2><span>当前版本 v'+current+'</span></div></div>'+
'<div class="app-update-status" role="status" aria-live="polite"><strong>'+descriptions[state]+(state==='available'?' v'+latest:'')+'</strong>'+
(state==='available'?'<ul><li>新增多设备同步配置</li><li>优化空间音效低延迟模式</li><li>修复均衡器拖动偶发卡顿</li></ul>':'')+
(state==='downloading'?'<div class="app-update-progress"><progress aria-label="更新下载进度" max="100" value="'+percent+'"></progress><output>'+percent+'%</output></div>':'')+
(state==='ready'?'<p>点击安装后将完成更新，并重新进入首页。你的本地设置会保留。</p>':'')+'</div>'+
'<button type="button" class="account-primary" data-update-action '+(busy?'disabled':'')+'>'+({idle:'检查更新',checking:'检查中…',available:'下载更新',downloading:'下载中…',ready:'立即安装并重新进入',installing:'安装中…',latest:'再次检查'})[state]+'</button>'+
'';
}
function transition(next){state=next;render()}
function check(){transition('checking');timer=setTimeout(function(){timer=null;transition(current===latest?'latest':'available')},850)}
dialog.addEventListener('click',function(event){
var close=event.target.closest('.account-close');
if(close){dialog.close();return}
if(event.target===dialog){if(required)return;var r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();return}
if(!event.target.closest('[data-update-action]'))return;
if(state==='idle'||state==='latest')check();
else if(state==='available'){
percent=0;transition('downloading');
timer=setInterval(function(){percent=Math.min(100,percent+5);if(percent===100){clearInterval(timer);timer=null;transition('ready')}else{dialog.querySelector('progress').value=percent;dialog.querySelector('output').textContent=percent+'%'}},100);
}else if(state==='ready'){
transition('installing');timer=setTimeout(function(){
try{localStorage.setItem('wanos.demo-version',latest);sessionStorage.setItem('wanos.update-complete','1')}catch(e){}
location.reload();
},1400);
}
});
dialog.addEventListener('cancel',function(event){if(required)event.preventDefault()});
window.addEventListener('wanos-debug-required-update',function(event){
if(timer){clearTimeout(timer);clearInterval(timer);timer=null}
document.querySelectorAll('dialog[open]').forEach(function(d){if(d!==dialog)d.close()});
document.getElementById('utilityMenu').hidden=true;
required=true;preloaded=event.detail.state==='ready';current='2.6.1';percent=0;state=preloaded?'verifying':'preparing';
render();if(!dialog.open)dialog.showModal();
timer=setTimeout(function(){
if(preloaded){timer=null;transition('ready');return}
transition('downloading');timer=setInterval(function(){percent=Math.min(100,percent+4);if(percent===100){clearInterval(timer);timer=null;transition('ready')}else{dialog.querySelector('progress').value=percent;dialog.querySelector('output').textContent=percent+'%'}},120);
},1000);
});
var networkAvailable=false,networkTimer=null;
var offline=document.createElement('dialog');
offline.className='account-dialog app-offline-dialog';offline.setAttribute('aria-label','网络连接不可用');
offline.innerHTML='<svg class="offline-icon" viewBox="0 0 48 48" aria-hidden="true"><path d="m7 7 34 34M8 17a26 26 0 0 1 5-3m8-3a27 27 0 0 1 19 6M13 25a18 18 0 0 1 6-4m9 0a18 18 0 0 1 7 4m-16 7a9 9 0 0 1 10 0m-5 7h.1" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg><h2>请连接网络</h2><p>首次使用需要联网完成激活，激活后即可离线使用。</p><button type="button" class="account-link" data-offline-retry>↻ 重新连接</button><p role="status" class="account-message"></p>';
offline.addEventListener('cancel',function(event){event.preventDefault()});
document.body.appendChild(offline);
function resetOffline(){
offline.querySelector('h2').textContent='请连接网络';
var button=offline.querySelector('[data-offline-retry]');button.disabled=false;button.textContent='↻ 重新连接';
offline.querySelector('.account-message').textContent='';
}
function connectNetwork(){
if(networkTimer)clearTimeout(networkTimer);
var button=offline.querySelector('[data-offline-retry]');button.disabled=true;button.textContent='正在连接…';
offline.querySelector('.account-message').textContent='';
networkTimer=setTimeout(function(){
networkTimer=null;
if(!networkAvailable){button.disabled=false;button.textContent='↻ 重新连接';offline.querySelector('.account-message').textContent='连接失败，请检查网络后重试。';return}
offline.querySelector('h2').textContent='网络连接成功';
button.textContent='正在进入…';
networkTimer=setTimeout(function(){networkTimer=null;offline.close();resetOffline()},900);
},800);
}
window.addEventListener('wanos-debug-online',function(){
networkAvailable=true;
if(!offline.open){document.querySelectorAll('dialog[open]').forEach(function(d){d.close()});resetOffline();offline.showModal()}
connectNetwork();
});
window.addEventListener('wanos-debug-offline',function(){
networkAvailable=false;if(networkTimer){clearTimeout(networkTimer);networkTimer=null}
resetOffline();
if(timer){clearTimeout(timer);clearInterval(timer);timer=null}
required=false;document.querySelectorAll('dialog[open]').forEach(function(d){d.close()});offline.querySelector('.account-message').textContent='';offline.showModal();
});
offline.querySelector('[data-offline-retry]').addEventListener('click',connectNetwork);
opener.addEventListener('click',function(event){
event.stopImmediatePropagation();returnFocus=document.getElementById('menuToggle');
document.getElementById('utilityMenu').hidden=true;returnFocus.setAttribute('aria-expanded','false');
required=false;render();dialog.showModal();
},true);
dialog.addEventListener('close',function(){if(returnFocus)returnFocus.focus()});
try{if(sessionStorage.getItem('wanos.update-complete')){
sessionStorage.removeItem('wanos.update-complete');
var toast=document.createElement('div');toast.className='app-update-toast';toast.setAttribute('role','status');toast.textContent='更新完成 · v'+current+'，欢迎回来';document.body.appendChild(toast);setTimeout(function(){toast.remove()},6500);
}}catch(e){}
})();
