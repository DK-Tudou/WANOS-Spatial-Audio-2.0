(function(){
'use strict';
var serial=0;
function message(input){
if(input.validity.customError)return input.validationMessage;
if(input.validity.valueMissing)return input.type==='checkbox'?'请阅读并同意用户协议与隐私政策':input.name==='phone'?'请输入手机号':input.name==='code'?'请输入短信验证码':input.name==='confirm'?'请再次输入新密码':input.name==='presetName'?'请输入预设名称':'请输入密码';
if(input.name==='phone'&&!/^1[3-9][0-9]{9}$/.test(input.value))return '请输入正确的 11 位手机号';
if(input.name==='code'&&!/^[0-9]{6}$/.test(input.value))return '请输入 6 位数字验证码';
if(input.name==='password'&&input.value.length<6)return '密码不能少于 6 位';
if(!input.validity.valid)return input.type==='number'?'请输入允许范围内的数值':'请检查输入内容';
return '';
}
function error(input,text){
var id=input.dataset.errorId;
var hint=id&&document.getElementById(id);
if(!hint){hint=document.createElement('small');hint.id='field-error-'+(++serial);hint.className='field-error';hint.setAttribute('aria-live','polite');input.dataset.errorId=hint.id;
var host=input.closest('.account-code,.account-password,.account-consent')||input;
host.insertAdjacentElement('afterend',hint);
input.setAttribute('aria-describedby',((input.getAttribute('aria-describedby')||'')+' '+hint.id).trim());
}
hint.textContent=text;hint.hidden=!text;input.setAttribute('aria-invalid',String(!!text));
}
window.wanosFieldError=error;
document.addEventListener('invalid',function(event){event.preventDefault();error(event.target,message(event.target))},true);
document.addEventListener('submit',function(event){
var inputs=Array.from(event.target.querySelectorAll('input:not([type="range"]):not([type="color"])'));
var first=null;
inputs.forEach(function(input){var text=message(input);error(input,text);if(text&&!first)first=input});
if(first){event.preventDefault();event.stopImmediatePropagation();first.focus()}
},true);
document.addEventListener('focusout',function(event){
var input=event.target;if(input.matches('.account-form input,#presetSaveName'))error(input,message(input));
});
document.addEventListener('input',function(event){
var input=event.target;if(!input.matches('input'))return;
input.setCustomValidity('');
if(input.getAttribute('aria-invalid')==='true')error(input,message(input));
});
})();
