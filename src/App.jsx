import { useEffect, useMemo, useState } from 'react';
import { supabase } from './supabase';

const money = n => Number(n || 0).toLocaleString('ar-EG') + ' ج.م';
const date = v => v ? new Date(v).toLocaleString('ar-EG') : '—';

export default function App() {
  const [session,setSession] = useState(null);
  const [loading,setLoading] = useState(true);
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const [mode,setMode] = useState('login');
  const [message,setMessage] = useState('');
  const [busy,setBusy] = useState(false);
  const [role,setRole] = useState('customer');
  const [subscription,setSubscription] = useState(null);
  const [transactions,setTransactions] = useState([]);
  const [devices,setDevices] = useState([]);
  const [filter,setFilter] = useState('all');
  const [activationCode,setActivationCode] = useState('');
  const [newCode,setNewCode] = useState('');
  const [plan,setPlan] = useState('solo');
  const [days,setDays] = useState(30);
  const [validDays,setValidDays] = useState(7);
  const [customers,setCustomers] = useState([]);
  const [adminTab,setAdminTab] = useState('overview');

  useEffect(() => {
    supabase.auth.getSession().then(({data}) => { setSession(data.session); setLoading(false); });
    const {data:{subscription:listener}} = supabase.auth.onAuthStateChange((_event,next) => {
      setSession(next); setLoading(false);
    });
    return () => listener.unsubscribe();
  }, []);

  useEffect(() => { if(session?.user) loadAccount(); else { setRole('customer'); setSubscription(null); } }, [session?.user?.id]);

  // Live updates for the signed-in customer's own records.
  useEffect(() => {
    if (!session?.user?.id) return;
    const uid = session.user.id;
    const channel = supabase.channel('vodanotify-live-' + uid)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'wallet_transactions', filter: 'owner_id=eq.' + uid }, payload => {
        if (payload.eventType === 'INSERT') {
          setTransactions(current => current.some(x => x.id === payload.new.id) ? current : [payload.new, ...current].slice(0, 100));
        } else if (payload.eventType === 'UPDATE') {
          setTransactions(current => current.map(x => x.id === payload.new.id ? payload.new : x));
        } else if (payload.eventType === 'DELETE') {
          setTransactions(current => current.filter(x => x.id !== payload.old.id));
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'connected_devices', filter: 'owner_id=eq.' + uid }, payload => {
        if (payload.eventType === 'INSERT') {
          setDevices(current => current.some(x => x.id === payload.new.id) ? current : [payload.new, ...current]);
        } else if (payload.eventType === 'UPDATE') {
          setDevices(current => current.map(x => x.id === payload.new.id ? payload.new : x));
        } else if (payload.eventType === 'DELETE') {
          setDevices(current => current.filter(x => x.id !== payload.old.id));
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [session?.user?.id]);

  async function loadAccount() {
    setBusy(true); setMessage('');
    const uid = session.user.id;
    const [r,s,t,d] = await Promise.all([
      supabase.from('user_roles').select('role').eq('user_id',uid).maybeSingle(),
      supabase.from('subscriptions').select('*').eq('user_id',uid).maybeSingle(),
      supabase.from('wallet_transactions').select('*').order('created_at',{ascending:false}).limit(100),
      supabase.from('connected_devices').select('*').order('created_at',{ascending:false}).limit(20)
    ]);
    if(r.data?.role) setRole(r.data.role);
    setSubscription(s.data || null);
    setTransactions(t.data || []);
    setDevices(d.data || []);
    if(r.error) setMessage('تعذر قراءة صلاحيات الحساب: '+r.error.message);
    if(r.data?.role==='super_admin') await loadAdmin();
    setBusy(false);
  }

  async function loadAdmin() {
    const {data,error} = await supabase.from('subscriptions').select('*').order('created_at',{ascending:false}).limit(100);
    if(!error) setCustomers(data || []);
  }

  async function authenticate(e) {
    e.preventDefault(); setBusy(true); setMessage('');
    const result = mode==='signup'
      ? await supabase.auth.signUp({email,password})
      : await supabase.auth.signInWithPassword({email,password});
    setBusy(false);
    if(result.error) setMessage(result.error.message);
    else if(mode==='signup' && !result.data.session) setMessage('تم إنشاء الحساب. راجعي بريدك الإلكتروني لتأكيده ثم سجّلي الدخول.');
    else setMessage('تم تسجيل الدخول.');
  }

  async function activate(e) {
    e.preventDefault(); setBusy(true); setMessage('');
    const {data,error} = await supabase.functions.invoke('redeem-vodanotify-invitation',{body:{code:activationCode.trim().toUpperCase()}});
    setBusy(false);
    if(error) setMessage(error.message || 'تعذر تفعيل الكود.');
    else { setMessage(data?.message || 'تم تفعيل الاشتراك.'); setActivationCode(''); await loadAccount(); }
  }

  async function issueCode(e) {
    e.preventDefault(); setBusy(true); setMessage(''); setNewCode('');
    const {data,error} = await supabase.functions.invoke('create-vodanotify-invitation',{body:{plan,subscription_days:Number(days),code_valid_days:Number(validDays)}});
    setBusy(false);
    if(error) setMessage(error.message || 'تعذر إصدار الكود.');
    else { setNewCode(data?.code || data?.invitation_code || ''); setMessage(newCode ? '' : 'تم إصدار الكود. احتفظي به لأنه يظهر مرة واحدة فقط.'); await loadAdmin(); }
  }

  async function signOut() { await supabase.auth.signOut(); setTransactions([]); setDevices([]); setMessage(''); }

  const visible = useMemo(()=>filter==='all'?transactions:transactions.filter(x=>x.transaction_type===filter),[transactions,filter]);
  const totalIn = transactions.filter(x=>x.transaction_type==='deposit').reduce((a,x)=>a+Number(x.amount||0),0);
  const totalOut = transactions.filter(x=>x.transaction_type==='withdrawal').reduce((a,x)=>a+Number(x.amount||0),0);
  const active = subscription?.status==='active' && (!subscription.ends_at || new Date(subscription.ends_at)>new Date());

  if(loading) return <main className="center"><div className="loader"/>جارٍ تحميل VodaNotify…</main>;
  if(!session) return <main className="auth-shell"><section className="auth-card">
    <div className="brand"><img className="logo-img" src="/file_00000000a7d892109d2798dde64018d5.png" alt="VodaNotify" /><div><h1>VodaNotify</h1><p>by PIXELORA</p></div></div>
    <p className="eyebrow">تنبيهات محفظتك على أجهزتك</p><h2>{mode==='login'?'تسجيل الدخول':'إنشاء حساب جديد'}</h2>
    <form onSubmit={authenticate}><label>البريد الإلكتروني</label><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@example.com"/><label>كلمة المرور</label><input type="password" minLength="8" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="8 أحرف على الأقل"/><button disabled={busy}>{busy?'جارٍ التنفيذ…':mode==='login'?'دخول':'إنشاء الحساب'}</button></form>
    <button className="link-btn" onClick={()=>{setMode(mode==='login'?'signup':'login');setMessage('');}}>{mode==='login'?'ليس لديك حساب؟ أنشئي حسابًا':'لديك حساب؟ سجّلي الدخول'}</button>
    {message&&<div className="notice">{message}</div>}
    <p className="fine">لا تدخلي الرقم السري للمحفظة أو رموز OTP هنا.</p>
  </section></main>;

  return <main className="shell">
    <header><div className="brand"><img className="logo-img" src="/file_00000000a7d892109d2798dde64018d5.png" alt="VodaNotify" /><div><h1>VodaNotify</h1><p>by PIXELORA</p></div></div><div className="header-actions"><span className="pill">{role==='super_admin'?'مدير النظام':'حساب عميل'}</span><button className="secondary" onClick={signOut}>خروج</button></div></header>
    {message&&<div className="notice">{message}</div>}
    {role==='super_admin' ? <><section className="welcome"><div><p className="eyebrow">PIXELORA CONTROL CENTER</p><h2>لوحة إدارة VodaNotify</h2><p>إدارة الاشتراكات وإصدار أكواد التفعيل.</p></div><span className="pill">مدير النظام</span></section>
      <nav className="tabs"><button className={adminTab==='overview'?'selected':''} onClick={()=>setAdminTab('overview')}>نظرة عامة</button><button className={adminTab==='codes'?'selected':''} onClick={()=>setAdminTab('codes')}>إصدار كود</button><button onClick={loadAdmin}>تحديث البيانات</button></nav>
      {adminTab==='codes' ? <section className="panel"><h3>إصدار كود اشتراك</h3><form className="code-form" onSubmit={issueCode}><label>نوع الباقة</label><select value={plan} onChange={e=>setPlan(e.target.value)}><option value="solo">فردية</option><option value="business">أعمال</option></select><label>مدة الاشتراك بالأيام</label><input type="number" min="1" max="3650" value={days} onChange={e=>setDays(e.target.value)}/><label>صلاحية الكود قبل الاستخدام (أيام)</label><input type="number" min="1" max="30" value={validDays} onChange={e=>setValidDays(e.target.value)}/><button disabled={busy}>{busy?'جارٍ الإصدار…':'إصدار كود جديد'}</button></form>{newCode&&<div className="generated"><b>الكود — يظهر مرة واحدة</b><code>{newCode}</code><button onClick={()=>navigator.clipboard?.writeText(newCode)}>نسخ الكود</button></div>}<p className="fine">الكود للاستخدام مرة واحدة. بعد التفعيل يبدأ الاشتراك بالمدة المحددة. لا تشاركيه علنًا.</p></section>
      : <><section className="stats"><article><span>الاشتراكات الظاهرة</span><strong>{customers.length.toLocaleString('ar-EG')}</strong></article><article><span>الأجهزة المسجلة لهذا الحساب</span><strong>{devices.length.toLocaleString('ar-EG')}</strong></article><article><span>حالة لوحة الإدارة</span><strong>متصلة</strong></article></section><section className="panel"><div className="panel-head"><div><h3>الاشتراكات</h3><p>تعرض البيانات التي تسمح بها سياسات قاعدة البيانات.</p></div></div><div className="table-wrap"><table><thead><tr><th>معرّف العميل</th><th>الباقة</th><th>الحالة</th><th>تاريخ الانتهاء</th></tr></thead><tbody>{customers.map(x=><tr key={x.id}><td>{String(x.user_id||'').slice(0,8)}…</td><td>{x.plan||'—'}</td><td>{x.status||'—'}</td><td>{date(x.ends_at)}</td></tr>)}</tbody></table></div>{!customers.length&&<p className="empty">لا توجد اشتراكات لعرضها بعد.</p>}</section></>}
    </> : <><section className="welcome"><div><p className="eyebrow">لوحة متابعة الإشعارات</p><h2>أهلًا بك في VodaNotify</h2><p>تابع معاملات محفظتك مباشرة من الكمبيوتر أو التابلت بعد ربط هاتف Android.</p></div><span className={'pill '+(active?'good':'')}>{active?'اشتراك نشط':'يلزم تفعيل الاشتراك'}</span></section>
      {!active&&<section className="panel activation"><h3>تفعيل الاشتراك</h3><p>أدخلي كود التفعيل الذي استلمتيه من PIXELORA.</p><form onSubmit={activate}><input value={activationCode} onChange={e=>setActivationCode(e.target.value)} placeholder="VODA-XXXX…" required/><button disabled={busy}>{busy?'جارٍ التفعيل…':'تفعيل الآن'}</button></form></section>}
      {active&&<><section className="stats"><article><span>إجمالي الإيداعات المسجلة</span><strong>{money(totalIn)}</strong></article><article><span>إجمالي السحوبات المسجلة</span><strong>{money(totalOut)}</strong></article><article><span>عدد السجلات</span><strong>{transactions.length.toLocaleString('ar-EG')}</strong></article></section><section className="panel"><div className="panel-head"><div><h3>سجل التنبيهات المباشر</h3><p>تتحدث القائمة تلقائيًا عند وصول سجل جديد من الهاتف المتصل.</p></div><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">كل العمليات</option><option value="deposit">إيداع</option><option value="withdrawal">سحب</option></select></div><div className="table-wrap"><table><thead><tr><th>النوع</th><th>المبلغ</th><th>المصدر</th><th>الحالة</th><th>الوقت</th></tr></thead><tbody>{visible.map(x=><tr key={x.id}><td>{x.transaction_type==='deposit'?'إيداع':'سحب'}</td><td>{money(x.amount)}</td><td>{x.source||'—'}</td><td>{x.status||'مستلم'}</td><td>{date(x.created_at)}</td></tr>)}</tbody></table></div>{!visible.length&&<p className="empty">لا توجد تنبيهات واردة حتى الآن.</p>}</section><section className="panel"><h3>ربط هاتف Android</h3>{devices.length?devices.map(d=><p className="device" key={d.id}>{d.device_name||d.name||'جهاز مسجل'} · {(d.is_active?'نشط':'غير نشط')}</p>):<p className="empty">لم يتم ربط هاتف بعد.</p>}<div className="notice">ربط الهاتف واستقبال إشعارات Vodafone Cash تلقائيًا غير متاحين في هذه النسخة بعد. لا تمنحي أي تطبيق صلاحية الإشعارات إلا بعد التأكد من هويته ومراجعته. ستظهر هنا حالة الربط عند إكمال واختبار المكوّن المعتمد.</div></section></>}
      <div className="notice">تنبيه: الإشعارات المستخرجة من الهاتف غير مؤكدة ماليًا. راجعي سجل Vodafone Cash الرسمي قبل اعتماد أي عملية.</div>
    </>}
    <footer>PIXELORA · خصوصية العميل أولًا · لا تطلبي أو تشاركي PIN أو OTP.</footer>
  </main>;
}