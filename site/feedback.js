import {available, submitFeedback} from './insights.js';

const $=id=>document.getElementById(id);
const dialog=$('feedback');
const form=$('feedback-form');
const text=$('feedback-text');
const send=form.querySelector('[type="submit"]');
const sent=$('feedback-sent');
const hints={
  idea:'希望地图增加哪些功能？',
  data:'请写明展馆、摊位号和需要更正的内容。',
  bug:'在哪个页面遇到了什么问题？请简单描述操作步骤。',
  other:'还有什么想告诉站长的？'
};
let sending=false;

$('open-feedback').onclick=()=>{
  $('feedback-unavailable').hidden=available;
  send.disabled=sending||!available;
  dialog.scrollTop=0;
  if(!dialog.open)dialog.showModal();
};

function clearError(){
  $('feedback-error').hidden=true;
  text.removeAttribute('aria-invalid');
}
text.oninput=()=>{
  clearError();
  $('feedback-count').textContent=text.value.length+' / '+text.maxLength;
};
form.querySelector('fieldset').onchange=()=>{
  text.placeholder=hints[form.elements.kind.value];
  clearError();
};
function resetForm(){
  form.reset();
  text.placeholder=hints[form.elements.kind.value];
  text.oninput();
  form.hidden=false;
  sent.hidden=true;
}
sent.querySelector('[data-another]').onclick=()=>{
  resetForm();
  text.focus();
};
dialog.addEventListener('close',()=>{
  // Keep an unfinished or failed draft in memory when the visitor returns to the map.
  if(!sent.hidden)resetForm();
});
form.onsubmit=async event=>{
  event.preventDefault();
  if(sending||!available)return;
  const message=text.value.trim();
  const alert=$('feedback-error');
  if(!message){
    alert.textContent='请填写反馈内容。';
    alert.hidden=false;
    text.setAttribute('aria-invalid','true');
    text.focus();
    return;
  }
  clearError();
  const category=form.elements.kind.value;
  sending=true;
  form.setAttribute('aria-busy','true');
  form.querySelector('fieldset').disabled=text.readOnly=send.disabled=true;
  send.textContent='提交中…';
  try{
    await submitFeedback(category,message);
    form.hidden=true;
    sent.hidden=false;
    if(dialog.open)sent.querySelector('h3').focus();
  }catch(e){
    alert.textContent=e?.message||'提交失败，请稍后重试。';
    alert.hidden=false;
  }finally{
    sending=false;
    form.removeAttribute('aria-busy');
    form.querySelector('fieldset').disabled=text.readOnly=false;
    send.disabled=!available;
    send.textContent='提交反馈';
  }
};
