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
var descriptions={idle:'软件更新',checking:'正在检查最新版本…',available:'发现新版本',preparing:'正在准备下载…',verifying:'正在校验已下载的安装包…',downloading:'正在下载更新…',ready:'更新已下载完成',launching:'正在启动系统安装程序',installing:'正在安装更新',restarting:'安装完成',latest:'当前已是最新版本'};
// A stack of tilted sound rings, shared by both update views.
var orbitShell='<svg class="release-orbit" aria-hidden="true" viewBox="-170 -170 340 340" fill="none" stroke="currentColor">'+
  Array.from({length:96},function(_,i){
    var angle=i*360/96, phase=angle*Math.PI/180;
    var radius=114+8*Math.sin(3*phase);
    return '<ellipse transform="rotate('+angle+')" cx="'+radius+'" cy="0" rx="'+(20+9*Math.cos(3*phase))+'" ry="49" stroke-opacity="'+(.47+.32*Math.sin(phase*2))+'"/>';
  }).join('');
function releaseGraphic(){
  var refresh='M-31 -9 A33 33 0 0 1 27 -19 L33 -10 M33 -29 V-10 H14 M31 9 A33 33 0 0 1 -27 19 L-33 10 M-33 29 V10 H-14';
  var icons={
    verifying:'M0 -38 Q15 -27 30 -26 V-4 Q30 21 0 38 Q-30 21 -30 -4 V-26 Q-15 -27 0 -38 M-13 0 L-4 9 14 -10',
    available:'M0 32 V-30 M-24 -6 L0 -30 24 -6',
    downloading:'M0 -34 V14 M-20 -6 L0 14 20 -6 M-30 18 V31 H30 V18',
    ready:'M0 -37 L33 -19 V19 L0 37 -33 19 V-19 Z M-33 -19 L0 0 33 -19 M0 0 V37 M-16 -28 L17 -10 V3',
    installing:'M0 18 V-33 M-19 -14 L0 -33 19 -14 M-29 17 V31 H29 V17',
    restarting:'M-30 0 L-9 21 31 -22',
    latest:'M-30 0 L-9 21 31 -22'
  };
  return orbitShell+
    '<circle r="71" stroke-opacity=".16" stroke-width="3"/>'+
    (hasProgress()?'<circle class="release-meter" r="71" pathLength="100" stroke-dasharray="100" stroke-dashoffset="'+(100-percent)+'" stroke-width="4" stroke-linecap="round" transform="rotate(-90)"/>':'')+
    '<path class="release-symbol" d="'+(icons[state]||refresh)+'" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/></svg>';
}
function hasProgress(){return state==='downloading'||state==='installing'}
function progressBar(){
  if(!hasProgress())return '';
  var label=state==='downloading'?'更新下载进度':'更新安装进度';
  return `<div class="app-update-progress"><progress aria-label="${label}" max="100" value="${percent}"></progress><output>${percent}%</output></div>`;
}
function paintProgress(){
  dialog.querySelector('progress').value=percent;
  dialog.querySelector('output').textContent=percent+'%';
  dialog.querySelector('.release-meter').setAttribute('stroke-dashoffset',100-percent);
}
function render(){
var installing=['launching','installing','restarting'].includes(state);
var busy=installing||['checking','preparing','verifying','downloading'].includes(state);
var installLabel={launching:'正在启动…',installing:'安装中…',restarting:'正在重启…'}[state];
var restartHint=state==='restarting'?'WANOS 正在自动重启…':'安装完成后，WANOS 将自动重启。';
var version=(state==='idle'||state==='checking'||state==='latest'||state==='complete')?current:latest;
dialog.classList.toggle('app-update-required', required);
dialog.dataset.updateState=state;
var notes='<section class="software-update-notes"><h3>版本更新说明</h3><ul><li>全新空间音效引擎，低延迟模式全面重构</li><li>新增多设备云端配置同步</li><li>修复图形均衡器拖动偶发卡顿</li>'+(required?'<li>底层安全加固（本次为强制更新）</li>':'')+'</ul></section>';
if(required){
  var downloading=state==='downloading';
  var ready=state==='ready';
  var inProgress=downloading||(ready&&!preloaded)||installing;
  var message=downloading?'正在下载更新':descriptions[state];
  var intro=`<header><h2>重要更新 <small>强制</small></h2><span>当前版本 v${current}　→　<strong>v${latest}</strong></span></header>
      <p class="software-update-required-info">为保障设备安全与稳定，本次更新为<strong>强制更新</strong>。${preloaded?'':'下载完成后'}<span>点击「立即安装」</span>将启动系统安装程序，WANOS 将退出并在安装完成后自动重启。</p>
      ${notes}
      <p class="software-update-hint">安装完成后，WANOS 将自动重启！</p>`;
  dialog.innerHTML=`
    <section class="software-update-layout required-page">
      <div class="software-update-copy ${inProgress?'release-focused':''}">
      ${inProgress?`<header><span>WANOS　v${current}　→　<strong>v${latest}</strong></span></header>`:intro}
      ${inProgress?`<div class="required-status" role="status">
        ${ready?'':'<strong>'+message+'</strong>'}
        ${downloading?'<small>请保持网络连接，请勿关闭软件。</small>':''}
        ${ready&&!preloaded?'<small>点击「立即安装」将启动系统安装程序。</small>':''}
        ${state==='installing'?'<small>请勿关闭电源。</small>':''}
      </div>`:''}
      <footer>
        ${progressBar()}
        <button type="button" class="account-primary" data-update-action ${busy?'disabled':''}>${state==='available'?'下载更新':ready?'立即安装':installing?installLabel:'下载完成后可安装'}</button>
        ${inProgress?'':`<p>${preloaded?'已开启自动检查更新，安装包已提前下载完成。':'未提前下载更新，需在软件内先完成下载。'}</p>`}
      </footer>
      </div>
      ${releaseGraphic()}
    </section>`;
  return;
}
dialog.innerHTML=('<button class="account-close" type="button" aria-label="关闭更新窗口">×</button>')+
'<div class="software-update-layout"><section class="software-update-copy"><div class="release-summary"><h2>'+descriptions[state]+'</h2>'+
'<p class="software-update-version">当前版本 v'+current+(version!==current?'　→　<strong>v'+version+'</strong>':'')+'</p>'+
notes+
'</div><div class="software-update-footer" role="status" aria-live="polite">'+
progressBar()+
'<button type="button" class="account-primary" data-update-action '+(busy?'disabled':'')+'>'+
({idle:'检查更新',checking:'检查中…',available:'下载更新',preparing:'准备中…',verifying:'校验中…',downloading:'下载中…',ready:'立即安装',launching:installLabel,installing:installLabel,restarting:installLabel,latest:'再次检查',complete:'完成'})[state]+'</button>'+
'<p class="software-update-hint">'+(installing||['downloading','ready'].includes(state)?restartHint:'')+'</p></div></section>'+
releaseGraphic()+'</div>';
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
timer=setInterval(function(){percent=Math.min(100,percent+(required?4:5));if(percent===100){clearInterval(timer);timer=null;transition('ready')}else{paintProgress()}},required?120:100);
}else if(state==='ready'){
transition('launching');
timer=setTimeout(function(){
  percent=0;
  transition('installing');
  // Demo installer, independent of the download meter.
  timer=setInterval(function(){
    percent=Math.min(100,percent+2);
    paintProgress();
    if(percent<100)return;
    clearInterval(timer);
    timer=setTimeout(restartAfterInstall,350);
  },100);
},900);
}
});
function restartAfterInstall(){
transition('restarting');
timer=setTimeout(function(){
try{localStorage.setItem('wanos.demo-version',latest)}catch(e){}
location.reload();
},1100);
}
dialog.addEventListener('cancel',function(event){if(required)event.preventDefault()});
window.addEventListener('wanos-debug-update',function(event){
if(timer){clearTimeout(timer);clearInterval(timer);timer=null}
document.querySelectorAll('dialog[open]').forEach(function(d){if(d!==dialog)d.close()});
document.getElementById('utilityMenu').hidden=true;
required=event.detail.state!=='optional';preloaded=event.detail.state==='ready';current='2.6.1';percent=0;state=preloaded?'ready':'available';
render();if(!dialog.open)dialog.showModal();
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
})();
