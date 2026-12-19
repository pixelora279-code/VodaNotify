import { useMemo, useState } from 'react';

const sample = [
  { id:'demo-1', type:'deposit', amount:500, source:'تجريبي', status:'غير متحقق', time:'اليوم 10:42 ص' },
  { id:'demo-2', type:'withdrawal', amount:120, source:'تجريبي', status:'غير متحقق', time:'اليوم 09:18 ص' }
];

export default function App(){
  const [items,setItems]=useState(sample);
  const [filter,setFilter]=useState('all');
  const [notice,setNotice]=useState('هذه بيانات تجريبية فقط؛ لم يتم الاتصال بمحفظة حقيقية.');
  const visible=useMemo(()=>filter==='all'?items:items.filter(x=>x.type===filter),[items,filter]);
  const totalIn=items.filter(x=>x.type==='deposit').reduce((a,x)=>a+x.amount,0);
  const totalOut=items.filter(x=>x.type==='withdrawal').reduce((a,x)=>a+x.amount,0);
  function addDemo(){
    setItems(v=>[{id:crypto.randomUUID(),type:Math.random()>.5?'deposit':'withdrawal',amount:Math.floor(Math.random()*900+100),source:'اختبار محلي',status:'غير متحقق',time:new Date().toLocaleString('ar-EG')},...v]);
    setNotice('تمت إضافة حركة اختبار محلية فقط، ولم تحدث أي معاملة مالية.');
  }
  return <main className="shell">
    <header><div className="brand"><div className="logo">V</div><div><h1>VodaNotify</h1><p>by PIXELORA</p></div></div><span className="pill">نسخة تجريبية</span></header>
    <section className="welcome"><div><p className="eyebrow">لوحة متابعة الإشعارات</p><h2>كل التنبيهات في مكان واحد</h2><p>واجهة أولية لاستعراض إشعارات العمليات على أجهزتك المتصلة.</p></div><button onClick={addDemo}>＋ إضافة اختبار</button></section>
    <div className="alert">ⓘ {notice}</div>
    <section className="stats">
      <article><span>إجمالي الإيداعات التجريبية</span><strong>{totalIn.toLocaleString('ar-EG')} ج.م</strong></article>
      <article><span>إجمالي السحوبات التجريبية</span><strong>{totalOut.toLocaleString('ar-EG')} ج.م</strong></article>
      <article><span>عدد التنبيهات</span><strong>{items.length.toLocaleString('ar-EG')}</strong></article>
    </section>
    <section className="panel"><div className="panel-head"><div><h3>سجل التنبيهات</h3><p>لا تمثل هذه السجلات إثباتًا ماليًا.</p></div><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">كل العمليات</option><option value="deposit">إيداع</option><option value="withdrawal">سحب</option></select></div>
    <div className="table-wrap"><table><thead><tr><th>النوع</th><th>المبلغ</th><th>المصدر</th><th>الحالة</th><th>الوقت</th></tr></thead><tbody>{visible.map(x=><tr key={x.id}><td><span className={'type '+x.type}>{x.type==='deposit'?'إيداع':'سحب'}</span></td><td>{x.amount.toLocaleString('ar-EG')} ج.م</td><td>{x.source}</td><td>{x.status}</td><td>{x.time}</td></tr>)}</tbody></table></div>
    {visible.length===0&&<p className="empty">لا توجد عمليات في هذا التصنيف.</p>}</section>
    <footer>PIXELORA · خصوصية العميل أولًا · لا تدخل أي رقم سري أو رمز تحقق في هذه اللوحة.</footer>
  </main>;
}