(function(){
'use strict';
var opener=document.getElementById('accountToggle');
if(!opener)return;
var modal=document.createElement('dialog');modal.className='account-dialog';
modal.setAttribute('aria-label','WANOS 账号');
document.body.appendChild(modal);
var mode='phone',session=null,remember=true,resetSent=false,resetPhone='',resetTimer=null;
try{session=JSON.parse(sessionStorage.getItem('wanos.demo-account')||localStorage.getItem('wanos.demo-account')||'null')}catch(e){}
function save(value){session=value;sessionStorage.removeItem('wanos.demo-account');localStorage.removeItem('wanos.demo-account');if(value)(remember?localStorage:sessionStorage).setItem('wanos.demo-account',JSON.stringify(value))}
function registerForm(){
return '<form class="account-form account-register"><div class="account-reset-heading"><button type="button" class="account-link" data-mode="phone" aria-label="返回登录">←</button><h2>注册新账户</h2></div><label>手机号<input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="请输入手机号" maxlength="11" required pattern="1[3-9][0-9]{9}"></label><label>短信验证码<div class="account-code"><input name="code" inputmode="numeric" autocomplete="one-time-code" placeholder="请输入 6 位验证码" pattern="[0-9]{6}" maxlength="6" required><button type="button" class="account-link" data-send-code>获取验证码</button></div></label><label>设置密码<div class="account-password"><input name="password" type="password" autocomplete="new-password" placeholder="6 位以上，字母、数字或符号" minlength="6" required><button type="button" data-reveal aria-label="显示密码">显示</button></div></label><div class="account-consent"><input id="accountAgree" type="checkbox" name="agreement" required><label for="accountAgree">我已阅读并同意</label><button type="button" class="account-link" data-legal="用户协议">用户协议</button><span>与</span><button type="button" class="account-link" data-legal="隐私政策">隐私政策</button></div><button class="account-primary" type="submit">注册并登录</button><p class="account-message" role="status"></p></form>';
}
function resetForm(){
return '<form class="account-form account-reset"><div class="account-reset-heading"><button type="button" class="account-link" data-mode="phone" aria-label="返回登录">←</button><h2>找回密码</h2></div><label>注册手机号<input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="请输入注册手机号" maxlength="11" required pattern="1[3-9][0-9]{9}"></label><label>短信验证码<div class="account-code"><input name="code" inputmode="numeric" autocomplete="one-time-code" placeholder="请输入 6 位验证码" pattern="[0-9]{6}" maxlength="6" required><button type="button" class="account-link" data-send-code>获取验证码</button></div></label><label>新密码<div class="account-password"><input name="password" type="password" autocomplete="new-password" placeholder="6 位以上，字母、数字或符号" minlength="6" required><button type="button" data-reveal aria-label="显示密码">显示</button></div></label><label>确认新密码<div class="account-password"><input name="confirm" type="password" autocomplete="new-password" placeholder="再次输入新密码" minlength="6" required><button type="button" data-reveal aria-label="显示密码">显示</button></div></label><button class="account-primary" type="submit">重置密码并登录</button><p class="account-message" role="status"></p></form>';
}
var card=document.createElement('section');card.id='accountCard';card.className='account-card';card.hidden=true;card.setAttribute('aria-label','账号信息');document.body.appendChild(card);
function closeCard(){card.hidden=true;opener.setAttribute('aria-expanded','false')}
function showCard(){
card.innerHTML='<div class="account-card__identity"><span class="account-avatar" aria-hidden="true">W</span><div><strong></strong></div></div><button type="button" class="account-card__logout"><span aria-hidden="true">↪</span>退出登录</button>';
card.querySelector('strong').textContent=session.name;
card.querySelector('.account-card__logout').addEventListener('click',function(){save(null);closeCard();render();opener.focus()});
card.hidden=false;opener.setAttribute('aria-expanded','true');placeCard();
card.querySelector('button').focus();
}
function placeCard(){var r=opener.getBoundingClientRect();card.style.top=(r.bottom+12)+'px';card.style.left=Math.max(12,Math.min(r.right-card.offsetWidth,innerWidth-card.offsetWidth-12))+'px'}
document.addEventListener('pointerdown',function(e){if(!card.contains(e.target)&&!opener.contains(e.target))closeCard()});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!card.hidden){closeCard();opener.focus()}});
window.addEventListener('resize',function(){if(!card.hidden)placeCard()});
function render(){
opener.classList.toggle('is-account-active',!!session);opener.title=session?'账号 · '+session.name:'账号';
modal.innerHTML='<button type="button" class="account-close" aria-label="关闭账号窗口">×</button><div class="account-brand">WANOS</div>'+
(session?'<section class="account-profile"><span class="account-avatar">W</span><h2>欢迎回来</h2><p></p><button class="account-primary" data-logout>退出登录</button></section>':
(['reset','register'].includes(mode)?'':'<div class="account-tabs" role="tablist" aria-label="登录方式"><button role="tab" aria-selected="'+(mode!=='wechat')+'" data-mode="phone">手机号登录</button><button role="tab" aria-selected="'+(mode==='wechat')+'" data-mode="wechat">微信扫码</button></div>')+
(mode==='register'?registerForm():mode==='reset'?resetForm():mode==='wechat'?'<section class="account-wechat"><div class="account-qr" aria-label="微信登录二维码"><svg viewBox="0 0 100 100" aria-hidden="true"><defs><pattern id="demoPixels" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M0 0h6v6H0zM7 7h7v7H7zM7 0h3v3H7z" fill="#15181c"/></pattern></defs><path fill="white" d="M0 0h100v100H0z"/><path fill="url(#demoPixels)" d="M0 0h100v100H0z"/><path d="M3 3h27v27H3zM70 3h27v27H70zM3 70h27v27H3z" fill="white" stroke="#15181c" stroke-width="5"/><path d="M10 10h13v13H10zM77 10h13v13H77zM10 77h13v13H10z" fill="#15181c"/></svg></div><p>请使用微信扫一扫登录</p></section>':
'<form class="account-form"><h2>'+(mode==='register'?'免费注册':mode==='reset'?'找回密码':'')+'</h2><label>手机号<input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="请输入手机号" maxlength="11" required pattern="1[3-9][0-9]{9}"></label>'+(mode==='reset'?'':'<label>密码<div class="account-password"><input name="password" type="password" autocomplete="'+(mode==='register'?'new-password':'current-password')+'" placeholder="不少于 6 位" minlength="6" required><button type="button" data-reveal aria-label="显示密码">显示</button></div></label>')+'<div class="account-options"><label><input type="checkbox" name="remember" checked>记住登录</label><button type="button" class="account-link" data-mode="reset">忘记密码？</button></div><button class="account-primary" type="submit">'+(mode==='register'?'注册':mode==='reset'?'获取找回方式':'登录')+'</button><p class="account-message" role="status"></p><div class="account-signup"><button type="button" class="account-link" data-mode="'+(mode==='phone'?'register':'phone')+'">'+(mode==='phone'?'还没有账户？免费注册':'返回手机号登录')+'</button></div></form>')+
'<footer class="account-footer">登录即表示同意 <button class="account-link" data-legal="用户协议">用户协议</button> 与 <button class="account-link" data-legal="隐私政策">隐私政策</button><p role="status" class="account-legal"></p></footer>');
if(session)modal.querySelector('.account-profile p').textContent=session.name;
if(['reset','register'].includes(mode)&&!session){
resetSent=false;resetPhone='';
if(resetTimer){clearInterval(resetTimer);resetTimer=null}
var confirmation=modal.querySelector('[name="confirm"]');
if(confirmation)confirmation.addEventListener('input',function(){this.setCustomValidity('')});
}
}
opener.addEventListener('click',function(event){event.stopImmediatePropagation();document.getElementById('utilityMenu').hidden=true;document.getElementById('menuToggle').setAttribute('aria-expanded','false');document.getElementById('themeMenu').hidden=true;document.getElementById('themeToggle').setAttribute('aria-expanded','false');if(session){if(card.hidden)showCard();else closeCard();return}mode='phone';render();opener.setAttribute('aria-expanded','true');modal.showModal()},true);
modal.addEventListener('close',function(){if(resetTimer){clearInterval(resetTimer);resetTimer=null}render();opener.setAttribute('aria-expanded','false');opener.focus()});
modal.addEventListener('click',function(event){
var button=event.target.closest('button');
if(event.target===modal){var r=modal.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)modal.close();return}
if(!button)return;
if(button.matches('.account-close'))modal.close();
else if(button.dataset.mode){mode=button.dataset.mode;render()}
else if(button.hasAttribute('data-reveal')){var input=button.parentElement.querySelector('input');input.type=input.type==='password'?'text':'password';button.textContent=input.type==='password'?'显示':'隐藏';button.setAttribute('aria-label',button.textContent+'密码')}
else if(button.hasAttribute('data-send-code')){
var phone=modal.querySelector('[name="phone"]');
if(!phone.reportValidity())return;
resetSent=true;resetPhone=phone.value;var seconds=60;
button.disabled=true;button.textContent=seconds+' 秒后重试';
modal.querySelector('.account-message').textContent='';
resetTimer=setInterval(function(){seconds--;button.textContent=seconds+' 秒后重试';if(seconds<=0){clearInterval(resetTimer);resetTimer=null;button.disabled=false;button.textContent='重新获取'}},1000);
}
else if(button.hasAttribute('data-demo')){remember=false;save({name:'微信用户'});render();modal.close();showCard()}
else if(button.hasAttribute('data-logout')){save(null);mode='phone';render()}
else if(button.dataset.legal)modal.querySelector('.account-legal').textContent=button.dataset.legal+'暂时无法加载，请稍后重试。';
});
modal.addEventListener('submit',function(event){event.preventDefault();
if(['reset','register'].includes(mode)){
var fields=event.target.elements;
if(mode==='reset'&&fields.password.value!==fields.confirm.value){fields.confirm.setCustomValidity('两次输入的密码不一致');fields.confirm.reportValidity();return}
if(!resetSent||resetPhone!==fields.phone.value){window.wanosFieldError(fields.code,'请先为当前手机号获取验证码。');fields.code.focus();return}
if(fields.code.value!=='123456'){window.wanosFieldError(fields.code,'验证码不正确，请重新输入。');fields.code.focus();return}
if(mode==='register'||mode==='reset'){
var completionMode=mode;
var completionTitle=mode==='reset'?'密码重置成功':'注册成功';
var registeredName=fields.phone.value.slice(0,3)+'****'+fields.phone.value.slice(-4);
var form=event.target;
form.innerHTML='<div class="account-scan-feedback" role="status" aria-live="polite"><span class="account-scan-check" aria-hidden="true">✓</span><h2>'+completionTitle+'</h2><p>正在登录…</p></div>';
setTimeout(function(){
if(!modal.open||!form.isConnected||mode!==completionMode)return;
remember=false;save({name:registeredName});
form.querySelector('h2').textContent='登录成功';form.querySelector('p').textContent='正在进入…';
setTimeout(function(){if(!modal.open||!form.isConnected)return;modal.close();var toast=document.createElement('div');toast.className='app-update-toast';toast.setAttribute('role','status');toast.textContent=completionTitle+'，已登录';document.body.appendChild(toast);setTimeout(function(){toast.remove()},2500)},900);
},900);
return;
}
remember=false;save({name:fields.phone.value.slice(0,3)+'****'+fields.phone.value.slice(-4)});render();modal.close();showCard();return;
}
remember=event.target.elements.remember.checked;
if(mode==='phone'&&debugPhoneEnabled){
var login=event.target.elements;
if(login.phone.value!=='13800000000'){window.wanosFieldError(login.phone,'账号不正确，请检查手机号。');login.phone.focus();return}
if(login.password.value!=='Wanos123456'){window.wanosFieldError(login.password,'密码不正确，请重新输入。');login.password.focus();return}
save({name:'138****0000'});render();modal.close();showCard();return;
}
modal.querySelector('.account-message').textContent=mode==='reset'?'暂时无法重置密码，请稍后重试。':'暂时无法'+(mode==='register'?'注册':'登录')+'，请稍后重试。';});
var debugPhoneEnabled=false;
window.addEventListener('wanos-debug-reset',function(){
mode='reset';render();if(!modal.open)modal.showModal();
opener.setAttribute('aria-expanded','true');
modal.querySelector('[name="phone"]').value='13800000000';
modal.querySelector('[name="code"]').value='123456';
modal.querySelector('[name="password"]').value='Wanos123456';
modal.querySelector('[name="confirm"]').value='Wanos123456';
resetSent=true;resetPhone='13800000000';
modal.querySelector('.account-primary').focus();
});
window.addEventListener('wanos-debug-register',function(){
mode='register';render();if(!modal.open)modal.showModal();
opener.setAttribute('aria-expanded','true');
modal.querySelector('[name="phone"]').value='13900000000';
modal.querySelector('[name="code"]').value='123456';
modal.querySelector('[name="password"]').value='Wanos123456';
resetSent=true;resetPhone='13900000000';
modal.querySelector('[name="agreement"]').checked=true;
modal.querySelector('.account-primary').focus();
});
window.addEventListener('wanos-debug-phone-login',function(){
debugPhoneEnabled=true;mode='phone';render();
if(!modal.open)modal.showModal();
opener.setAttribute('aria-expanded','true');
modal.querySelector('[name="phone"]').value='13800000000';
modal.querySelector('[name="password"]').value='Wanos123456';
modal.querySelector('.account-primary').focus();
});
var scanTimer=null,scanRun=0;
function stopScan(){scanRun++;if(scanTimer){clearTimeout(scanTimer);scanTimer=null}}
modal.addEventListener('close',stopScan);

window.addEventListener('wanos-debug-scan-success',function(){
stopScan();
mode='wechat';render();
if(!modal.open)modal.showModal();
opener.setAttribute('aria-expanded','true');
var run=scanRun;
var area=modal.querySelector('.account-wechat');
area.innerHTML='<div class="account-scan-feedback" role="status" aria-live="polite"><span class="account-scan-check" aria-hidden="true">✓</span><h2>扫码成功</h2><p>正在确认登录…</p></div>';
scanTimer=setTimeout(function(){
if(!modal.open||!area.isConnected)return;
remember=false;save({name:'微信用户'});
area.querySelector('h2').textContent='登录成功';
area.querySelector('p').textContent='正在进入…';
opener.classList.add('is-account-active');
opener.title='账号 · 微信用户';
scanTimer=setTimeout(function(){
if(!modal.open||!area.isConnected)return;
scanTimer=null;modal.close();
var toast=document.createElement('div');toast.className='app-update-toast';toast.setAttribute('role','status');toast.textContent='登录成功';document.body.appendChild(toast);setTimeout(function(){toast.remove()},2500);
},1000);
},1000);
});
render();
})();
