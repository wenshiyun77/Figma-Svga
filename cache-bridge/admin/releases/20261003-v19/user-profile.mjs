const plans = {trial:'试用', monthly:'包月', permanent:'永久'};
const metrics = ['Figma 导入','序列帧导入','SVGA','WebP','GIF','Lottie','WebM','PAG'];
const money = cents => '¥' + (Number(cents || 0) / 100).toFixed(2);
const badge = plan => plan === 'permanent'
  ? '<span class="member-gold proBtn" data-on="1" data-label="永久">永久</span>'
  : ['trial','monthly'].includes(plan) ? '<span class="member-violet">'+plans[plan]+'</span>' : '';

// Match the fixed newcomer PRO grant in 20261010130841_fix_three_day_pro_trials.sql.
const newcomerTrialMs = 3 * 24 * 60 * 60 * 1000;
let nextNewcomerExpiry = Infinity, newcomerTimer;

function scheduleNewcomerExpiry(until) {
  if (until >= nextNewcomerExpiry) return;
  clearTimeout(newcomerTimer);
  nextNewcomerExpiry = until;
  newcomerTimer = setTimeout(() => {
    nextNewcomerExpiry = Infinity;
    const now = Date.now();
    for (const tag of document.querySelectorAll('[data-newcomer-until]')) {
      const expires = Number(tag.dataset.newcomerUntil);
      if (!Number.isFinite(expires) || expires <= now) tag.remove();
      else scheduleNewcomerExpiry(expires);
    }
  }, Math.max(0, until - Date.now()));
}

function newcomerBadge(firstSeenAt) {
  const started = Date.parse(firstSeenAt ?? '');
  const now = Date.now(), until = started + newcomerTrialMs;
  if (!Number.isFinite(started) || now < started || now >= until) return '';
  scheduleNewcomerExpiry(until);
  return `<span class="member-newcomer" data-newcomer-until="${until}">新人</span>`;
}

export const memberNumber = value => `<span class="member-number">${String(Number(value)||0).padStart(5,'0')}</span>`;

export function userDirectory({root,request,esc,bj,avatarMarkup,openPlan,toast}) {
  const drawer = document.createElement('aside');
  drawer.className = 'profile-panel';
  drawer.setAttribute('aria-label','用户主页');
  drawer.inert = true;
  root.append(drawer);
  const users = new Map(), cache = new Map();
  let selected = null, tab = '概览', revision = 0, trigger;
  const list = root.querySelector('#userList');
  const portrait = u => '<span class="member-photo">'+avatarMarkup(u)+(u.isOnline?'<i role="img" aria-label="在线"></i>':'')+'</span>';
  const nameLine = u => `<span class="member-name">${memberNumber(u.userNumber)}<strong>${esc(u.displayName || '未命名用户')}</strong>${newcomerBadge(u.firstSeenAt)}<span class="member-plan">${badge(u.subscription?.plan)}</span></span>`;
  function row(u) {
    users.set(u.figmaUserId,u);
    return `<button type="button" class="member-row" data-member="${esc(u.figmaUserId)}">
      ${portrait(u)}<span class="member-label">${nameLine(u)}<small>${esc(u.figmaUserId)}</small></span>
      <time aria-label="最后登录时间">${bj(u.lastOpenedAt)}</time></button>`;
  }
  function close(focus=true) {
    revision++;
    selected = null;
    drawer.inert = true;
    drawer.classList.remove('shown');
    root.classList.remove('profile-open');
    trigger?.removeAttribute('aria-current');
    if(focus) trigger?.focus({preventScroll:true});
  }
  const ranked = new Map();
  async function openRank(user,button) {
    const id=user.figmaUserId;
    if(button.hasAttribute('aria-busy') || selected?.figmaUserId===id)return;
    close(false);
    const ticket=revision;
    button.setAttribute('aria-busy','true');
    try {
      // Compact rankings omit subscriptions. Fetch only this user's directory record.
      if(!(ranked.get(id)>Date.now())){
        const result=await request('admin-users',{compact:true,includeSummary:false,mode:'history',
          query:user.userNumber?'#'+user.userNumber:id,offset:0,limit:1});
        if(ticket!==revision || !button.isConnected)return;
        const record=result.users.find(u=>u.figmaUserId===id);
        if(!record)throw Error('未找到该用户，请刷新排名后重试');
        users.set(id,record);
        ranked.set(id,Date.now()+60000);
      }
      select(id,button);
    } catch(error) {
      if(ticket===revision && button.isConnected)toast(error.message,true);
    } finally {button.removeAttribute('aria-busy')}
  }
  function select(id,origin) {
    const u = users.get(id);
    if(!u || selected===u) return;
    selected = u;
    tab = '概览';
    trigger?.removeAttribute('aria-current');
    trigger = origin || [...list.querySelectorAll('[data-member]')].find(el=>el.dataset.member===id);
    trigger?.setAttribute('aria-current','true');
    root.classList.add('profile-open');
    drawer.inert = false;
    drawer.classList.add('shown');
    render();
    drawer.querySelector('[data-close]').focus({preventScroll:true});
  }
  function render() {
    const u = selected, s = u.subscription || {}, id = esc(u.figmaUserId);
    drawer.innerHTML = `<header><span>用户主页</span><button data-close aria-label="关闭用户主页">×</button></header>
      <section class="profile-id">${portrait(u)}<div>${nameLine(u)}
      <small><button type="button" data-copy title="复制 Figma ID" aria-label="复制 Figma ID ${id}">${id}<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h1"/></svg></button>${u.isAdmin?' · 管理员':''}</small></div></section>
      <nav>${['概览','使用数据','邀请记录'].map(t=>`<button data-tab="${t}" aria-pressed="${tab===t}">${t}</button>`).join('')}</nav>
      <div class="profile-content"></div>`;
    const pane = drawer.querySelector('.profile-content');
    const ticket = ++revision;
    if(tab === '概览') {
      pane.innerHTML = `<dl>
        <dt>首次登录</dt><dd>${bj(u.firstSeenAt)}</dd><dt>最后登录</dt><dd>${bj(u.lastOpenedAt)}</dd>
        <dt>插件版本</dt><dd>${esc(u.pluginVersion || '—')}</dd></dl>
        <section class="profile-plan" data-pro-plan="${esc(s.plan)}" data-pro-started-at="${esc(s.startedAt)}" data-pro-expires-at="${esc(s.expiresAt)}">
        <h3>会员管理</h3>
        ${plans[s.plan]?`<dl><dt>开通时间</dt><dd>${bj(s.startedAt)}</dd>${s.expiresAt?`<dt>到期时间</dt><dd>${bj(s.expiresAt)} · 剩余 ${Number(s.daysRemaining)} 天</dd>`:''}</dl>`:''}
        <div class="proButtons">${Object.entries(plans).map(([k,v])=>`<button class="btn secondary proBtn ${k}ProBtn" data-id="${id}" data-plan="${k}" data-on="${s.plan===k?1:0}" data-label="${v} PRO">${v} PRO</button>`).join('')}</div></section>`;
      return;
    }
    const usage = tab === '使用数据';
    const key = u.figmaUserId+':'+tab;
    let task = cache.get(key);
    if(!task || task.expires <= Date.now()) {
      task = {expires:Infinity,promise:request(usage?'admin-profile-usage':'admin-referral-lookup',
        {figmaUserId:u.figmaUserId,...(usage?{}:{discountOnly:true,shortCodes:true})})};
      cache.set(key,task);
      if(cache.size>60) cache.delete(cache.keys().next().value);
    }
    pane.innerHTML = '<p class="muted">加载中…</p>';
    task.promise.then(data=>{
      if(task.expires===Infinity) task.expires=Date.now()+60000;
      if(ticket!==revision || !drawer.isConnected) return;
      if(usage) {
        const periods=[data.today||[],data.week||[],data.lifetime||[]];
        const line=(label,read,summary=false)=>`<tr class="${summary?'usage-total':''}"><th scope="row">${label}</th>${periods.map(values=>`<td>${read(values).toLocaleString('zh-CN')}</td>`).join('')}</tr>`;
        const rows=metrics.map((name,i)=>line(name,values=>Number(values[i]||0)));
        pane.innerHTML=`<table class="profile-usage" aria-label="使用次数">
          <thead><tr><th scope="col">使用项目</th><th scope="col">今日</th><th scope="col">近7天</th><th scope="col">累计</th></tr></thead>
          <tbody>${line('导入合计',v=>Number(v[0]||0)+Number(v[1]||0),true)}${rows.slice(0,2).join('')}</tbody>
          <tbody>${line('导出合计',v=>v.slice(2,metrics.length).reduce((n,x)=>n+Number(x||0),0),true)}${rows.slice(2).join('')}</tbody></table>`;
      } else {
        const earned = data.slots.filter(x=>x.status==='earned');
        const sum = data.earnedDiscount ?? Math.min(10000,earned.reduce((n,x)=>n+x.amount,0));
        pane.innerHTML = `<div class="profile-credit">累计获得 ${money(sum)}<small>${data.permanent?'已开通永久 PRO':'当前可抵扣 '+money(data.discount)}</small></div>
          <dl><dt>邀请码</dt><dd>${esc(data.code?.length===6?data.code:'—')}</dd><dt>邀请人</dt><dd>${esc(data.inviter?.name || (data.bound?'已绑定':'未绑定'))}</dd></dl>
          <h3>成功邀请 · ${earned.length} / 10</h3><dl>${earned.map(x=>`<dt>${esc(x.name||'未命名用户')}<small>${bj(x.qualifiedAt)}</small></dt><dd>${money(x.amount)}</dd>`).join('')}</dl>`;
      }
    }).catch(error=>{
      if(cache.get(key)===task) cache.delete(key);
      if(ticket===revision) pane.innerHTML='<p>'+esc(error.message)+'</p><button class="btn secondary" data-retry>重试</button>';
    });
  }
  list.onclick=e=>{const button=e.target.closest('[data-member]');if(button)select(button.dataset.member)};
  drawer.onclick=e=>{
    const b=e.target.closest('button');
    if(!b||!selected)return;
    const d=b.dataset;
    if('close' in d) close();
    else if('copy' in d) navigator.clipboard.writeText(selected.figmaUserId).then(()=>toast('已复制 Figma ID'),()=>toast('复制失败',true));
    else if(d.plan) openPlan(b);
    else if(d.tab && tab!==d.tab){tab=d.tab;render()}
    else if('retry' in d) render();
  };
  return {row,select,openRank,close,reset(force){
    close(false);users.clear();ranked.clear();if(force)cache.clear();
  },update(id,subscription){
    const u=users.get(id);
    if(!u)return;
    cache.delete(id+':邀请记录');
    const wasPro=!!plans[u.subscription?.plan];
    u.subscription=subscription;
    const count=root.querySelector('[data-pro-count]');
    if(count)count.textContent=String(Math.max(0,Number(count.textContent)+Number(!!plans[subscription.plan])-Number(wasPro)));
    const button=[...list.querySelectorAll('[data-member]')].find(el=>el.dataset.member===id);
    if(button)button.querySelector('.member-plan').innerHTML=badge(subscription.plan);
    if(selected===u)render();
  }};
}
