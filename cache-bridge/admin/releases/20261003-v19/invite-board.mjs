import {memberNumber} from './user-profile.mjs?v=20261215-number';
import {renderReferrals as renderSettings} from './referrals.mjs?v=20261213-referral-details';

const money = cents => '¥' + (Number(cents || 0)/100).toFixed(2).replace(/\.00$/, '');
const count = value => Number(value || 0).toLocaleString('zh-CN');

export async function renderReferrals(ctx) {
  const {root,request,adminRpc,isCurrent,esc,bj,avatarMarkup}=ctx;
  root.innerHTML=`
    <div class="invite-board">
      <div class="head"><h1>邀请活动</h1><button class="btn secondary" data-refresh>刷新数据</button></div>
      <div class="invite-tabs" role="group" aria-label="邀请活动视图">
        <button data-view="data" aria-pressed="true">活动数据</button>
        <button data-view="settings" aria-pressed="false">活动设置</button>
      </div>
      <section data-data>
        <div class="invite-summary"></div>
        <div class="invite-list">
          <header><h2>邀请排行榜</h2><small>按成功邀请人数排序 · 同人数并列</small></header>
          <div class="invite-columns"><span>排名</span><span>邀请人</span><span>成功邀请</span><span>累计抵扣</span><span>最近邀请</span><span></span></div>
          <div data-rows></div>
          <div class="invite-status" role="status"></div>
          <button class="btn secondary" data-more hidden>加载更多</button>
        </div>
      </section>
      <section data-settings hidden></section>
    </div>
    <aside id="invite-detail" class="profile-panel invite-drawer" aria-label="邀请明细" inert>
      <header><span>邀请明细</span><button data-close aria-label="关闭邀请明细">×</button></header>
      <div class="profile-id"></div>
      <div class="profile-content" aria-live="polite"></div>
    </aside>`;
  const $=s=>root.querySelector(s);
  const drawer=$('.invite-drawer'),rows=$('[data-rows]'),summary=$('.invite-summary'),status=$('.invite-status');
  const more=$('[data-more]'),refresh=$('[data-refresh]'),settings=$('[data-settings]');
  let busy=false,loaded=0,trigger,revision=0,settingsReady=false;
  const users=new Map(),details=new Map();
  const name=u=>esc(u.displayName||'未命名用户');
  const identity=u=>`<span class="invite-person">${avatarMarkup(u)}<span><strong>${name(u)}</strong><small>${memberNumber(u.userNumber)}</small></span></span>`;
  const row=u=>`<button class="invite-entry" data-inviter="${esc(u.figmaUserId)}" aria-controls="invite-detail">
    <span class="invite-place" data-place="${Number(u.rank)}">${count(u.rank)}</span>
    ${identity(u)}<b>${count(u.count)} 人</b><span>${money(u.discount)}</span>
    <time>${bj(u.latest)}</time><span aria-hidden="true">›</span></button>`;
  function close(focus=true){
    revision++;
    drawer.inert=true;
    drawer.classList.remove('shown');
    root.classList.remove('profile-open');
    trigger?.removeAttribute('aria-current');
    if(focus)trigger?.focus({preventScroll:true});
    trigger=null;
  }
  async function load(append=false){
    if(busy)return;
    busy=true;
    if(!append)close(false);
    refresh.disabled=more.disabled=true;
    status.textContent='正在读取邀请数据…';
    try{
      const data=await adminRpc('svga_admin_invite_board',{p_offset:append?loaded:0});
      if(!isCurrent())return;
      if(!append){
        users.clear();details.clear();rows.replaceChildren();loaded=0;
        const top=data.rows[0];
        summary.innerHTML=`<div><small>成功邀请人数</small><b>${count(data.invited)}</b></div>
          <div><small>邀请人数量</small><b>${count(data.total)}</b></div>
          ${top?`<button data-inviter="${esc(top.figmaUserId)}"><small>邀请最多${data.leaders>1?' · '+count(data.leaders)+' 人并列第一':''}</small>
            <span>${avatarMarkup(top)}<strong>${name(top)}</strong><b>${count(top.count)} 人</b></span></button>`
            :'<div><small>邀请最多</small><b>—</b></div>'}`;
      }
      for(const u of data.rows){
        if(!users.has(u.figmaUserId))rows.insertAdjacentHTML('beforeend',row(u));
        users.set(u.figmaUserId,u);
      }
      loaded+=data.rows.length;
      more.hidden=!data.rows.length||loaded>=data.total;
      status.textContent=users.size?'':'暂无成功邀请，好友绑定成功后会显示在这里。';
    }catch(e){
      if(isCurrent())status.textContent='读取失败，请重试。'+e.message;
    }finally{
      busy=false;
      refresh.disabled=more.disabled=false;
    }
  }
  async function show(button){
    const id=button.dataset.inviter,u=users.get(id);
    if(!u)return;
    const ticket=++revision;
    trigger?.removeAttribute('aria-current');
    trigger=button;button.setAttribute('aria-current','true');
    drawer.inert=false;drawer.classList.add('shown');root.classList.add('profile-open');
    drawer.querySelector('.profile-id').innerHTML=identity(u);
    const pane=drawer.querySelector('.profile-content');
    pane.textContent='正在读取邀请明细…';pane.scrollTop=0;
    drawer.querySelector('[data-close]').focus({preventScroll:true});
    let task=details.get(id);
    if(!task){
      task=request('admin-referral-lookup',{figmaUserId:id,discountOnly:true});
      details.set(id,task);
    }
    try{
      const data=await task;
      if(!isCurrent()||ticket!==revision)return;
      const earned=data.slots.filter(s=>s.status==='earned');
      const discount=data.earnedDiscount??Math.min(10000,earned.reduce((n,s)=>n+s.amount,0));
      pane.innerHTML=`<div class="invite-totals"><strong>成功邀请 ${earned.length} 人</strong><span>累计抵扣 ${money(discount)}</span></div>
        <ol>${earned.map(s=>`<li>${avatarMarkup({displayName:s.name,photoUrl:s.photoUrl})}
          <span><strong>${esc(s.name||'未命名用户')}</strong><small>${bj(s.qualifiedAt)}</small></span>
          <b>${money(s.amount)}</b></li>`).join('')}</ol>`;
    }catch(e){
      if(details.get(id)===task)details.delete(id);
      if(isCurrent()&&ticket===revision)pane.innerHTML=`<p>${esc(e.message)}</p><button class="btn secondary" data-retry>重试</button>`;
    }
  }
  $('.invite-board').onclick=e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.dataset.inviter)return void show(b);
    if(b===refresh||b===more)return void load(b===more);
    if(!b.dataset.view||b.getAttribute('aria-pressed')==='true')return;
    close(false);
    const config=b.dataset.view==='settings';
    $('.invite-tabs').querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));
    $('[data-data]').hidden=refresh.hidden=config;
    settings.hidden=!config;
    if(config&&!settingsReady){
      settingsReady=true;
      void renderSettings({...ctx,root:settings});
    }
  };
  drawer.onclick=e=>{
    if(e.target.closest('[data-close]'))close();
    if(e.target.closest('[data-retry]')&&trigger)void show(trigger);
  };
  const escape=e=>{if(e.key==='Escape'&&trigger)close()};
  drawer.onkeydown=escape;
  $('.invite-board').onkeydown=escape;
  await load();
}
