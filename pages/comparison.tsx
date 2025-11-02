
import { useEffect, useMemo, useState } from 'react'
import AuthGate from '../components/AuthGate'
import Nav from '../components/Nav'
import { supabase } from '../lib/supabaseClient'
import { fmt } from '../lib/money'

type Tx = { id:string; date:string; type:'income'|'expense'; category:string|null; amount:number }

function monthKey(d:string){ const dt = new Date(d); return dt.getFullYear() + '-' + String(dt.getMonth()+1).padStart(2,'0') }

export default function Comparison(){
  const [email, setEmail] = useState<string|null>(null)
  const [rows, setRows] = useState<Tx[]>([])

  useEffect(()=>{ (async()=>{
    const me = await supabase.auth.getUser(); setEmail(me.data.user?.email ?? null)
    const { data, error } = await supabase.from('transactions').select('id,date,type,category,amount').order('date',{ascending:true})
    if (error) { alert('Load failed: ' + error.message); return }
    setRows((data as Tx[]) || [])
  })() },[])

  const stats = useMemo(()=>{
    if(rows.length===0) return { avgSales:0, avgGross:0, growthPct:0, months:[] as string[], perMonth:{} as Record<string,{sales:number,cogs:number,opex:number,net:number}> }
    const perMonth: Record<string,{sales:number,cogs:number,opex:number,net:number}> = {}
    for(const r of rows){
      const k = monthKey(r.date)
      perMonth[k] ||= { sales:0, cogs:0, opex:0, net:0 }
      if(r.type==='income'){
        perMonth[k].sales += r.amount
        perMonth[k].net += r.amount
      }else{
        if((r.category||'').toLowerCase()==='cogs'){ perMonth[k].cogs += r.amount }
        else { perMonth[k].opex += r.amount }
        perMonth[k].net -= r.amount
      }
    }
    const months = Object.keys(perMonth).sort()
    const salesArr = months.map(m=>perMonth[m].sales)
    const grossArr = months.map(m=>perMonth[m].sales - perMonth[m].cogs)
    const avg = (a:number[])=> a.length ? a.reduce((x,y)=>x+y,0)/a.length : 0
    const avgSales = avg(salesArr)
    const avgGross = avg(grossArr)
    let growthPct = 0
    if(months.length>=2){
      const first = perMonth[months[0]].sales
      const last = perMonth[months[months.length-1]].sales
      if(first>0) growthPct = ((last-first)/first)*100
    }
    return { avgSales, avgGross, growthPct, months, perMonth }
  }, [rows])

  return (
    <AuthGate>
      <Nav email={email} />
      <div className="container">
        <div className="kpi">
          <div className="card"><h3>Average Sales</h3><div>{fmt(stats.avgSales)}</div></div>
          <div className="card"><h3>Average Gross Profit</h3><div>{fmt(stats.avgGross)}</div></div>
          <div className="card"><h3>Growth</h3><div>{Math.round(stats.growthPct)}%</div></div>
        </div>

        <div className="card">
          <h2>Monthly Breakdown</h2>
          <table className="table">
            <thead><tr><th>Month</th><th>Sales</th><th>Gross Profit</th><th>OPEX</th><th>Net</th></tr></thead>
            <tbody>
              {stats.months.map(m => {
                const r = stats.perMonth[m]
                const gross = r.sales - r.cogs
                return <tr key={m}>
                  <td>{m}</td><td>{fmt(r.sales)}</td><td>{fmt(gross)}</td><td>{fmt(r.opex)}</td><td>{fmt(r.net)}</td>
                </tr>
              })}
              {stats.months.length===0 && <tr><td colSpan={5} className="small">No data yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </AuthGate>
  )
}
