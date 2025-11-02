
import { useEffect, useMemo, useState } from 'react'
import AuthGate from '../components/AuthGate'
import Nav from '../components/Nav'
import { supabase } from '../lib/supabaseClient'
import { downloadCSV } from '../lib/export'

type Tx = { id:string; user_id:string; date:string; type:'income'|'expense'; category:string|null; method:'cash'|'gcash'|'bank'; amount:number; notes:string|null }

export default function Transactions(){
  const [email, setEmail] = useState<string|null>(null)
  const [rows, setRows] = useState<Tx[]>([])
  const [filterType, setFilterType] = useState<string>('all')
  const [filterMethod, setFilterMethod] = useState<string>('all')
  const [search, setSearch] = useState('')

  useEffect(() => { (async () => {
    const me = await supabase.auth.getUser(); setEmail(me.data.user?.email ?? null); await load();
  })() }, [])

  async function load(){
    const { data, error } = await supabase.from('transactions').select('*').order('date',{ascending:false})
    if (error) { alert('Load failed: '+error.message); return }
    setRows((data as Tx[]) || [])
  }

  async function add(e: React.FormEvent){
    e.preventDefault()
    const f = new FormData(e.target as HTMLFormElement)
    const rec = {
      date: String(f.get('date')||new Date().toISOString().slice(0,10)),
      type: String(f.get('type')||'income') as Tx['type'],
      category: String(f.get('category')||''),
      method: String(f.get('method')||'cash') as Tx['method'],
      amount: Number(f.get('amount')||0),
      notes: String(f.get('notes')||'')
    }
    const { error } = await supabase.from('transactions').insert(rec as any)
    if (error) { alert('Save failed: ' + error.message); return }
    ;(e.target as HTMLFormElement).reset()
    await load()
  }

  async function remove(id:string){
    if(!confirm('Delete this transaction?')) return
    const { error } = await supabase.from('transactions').delete().eq('id', id)
    if (error) { alert('Delete failed: ' + error.message); return }
    await load()
  }

  const filtered = useMemo(()=>rows.filter(r=>{
    if(filterType!=='all' && r.type!==filterType) return false
    if(filterMethod!=='all' && r.method!==filterMethod) return false
    if(search && !(r.category||'').toLowerCase().includes(search.toLowerCase()) && !(r.notes||'').toLowerCase().includes(search.toLowerCase())) return false
    return true
  }),[rows, filterType, filterMethod, search])

  const exportRows = useMemo(()=>filtered.map(r=>({
    date:r.date, type:r.type, category:r.category, method:r.method, amount:r.amount, notes:r.notes
  })),[filtered])

  return (
    <AuthGate>
      <Nav email={email} />
      <div className="container">
        <div className="card">
          <h2>Add Transaction</h2>
          <form className="row" onSubmit={add}>
            <div style={{gridColumn:'span 3'}}><label>Date</label><input className="input" name="date" type="date" required/></div>
            <div style={{gridColumn:'span 2'}}><label>Type</label>
              <select className="input" name="type"><option value="income">Income</option><option value="expense">Expense</option></select></div>
            <div style={{gridColumn:'span 3'}}><label>Category</label><input className="input" name="category" placeholder="e.g. Sales / COGS / Rent"/></div>
            <div style={{gridColumn:'span 2'}}><label>Method</label>
              <select className="input" name="method"><option value="cash">Cash</option><option value="gcash">GCash</option><option value="bank">Bank</option></select></div>
            <div style={{gridColumn:'span 2'}}><label>Amount</label><input className="input" name="amount" type="number" step="0.01" required/></div>
            <div style={{gridColumn:'span 12'}}><label>Notes</label><input className="input" name="notes"/></div>
            <div style={{gridColumn:'span 12'}}><button className="btn">Save</button></div>
          </form>
        </div>

        <div className="card">
          <h2>Filters</h2>
          <div className="row">
            <div style={{gridColumn:'span 2'}}><label>Type</label>
              <select className="input" value={filterType} onChange={e=>setFilterType(e.target.value)}>
                <option value="all">All</option><option value="income">Income</option><option value="expense">Expense</option>
              </select></div>
            <div style={{gridColumn:'span 2'}}><label>Method</label>
              <select className="input" value={filterMethod} onChange={e=>setFilterMethod(e.target.value)}>
                <option value="all">All</option><option value="cash">Cash</option><option value="gcash">GCash</option><option value="bank">Bank</option>
              </select></div>
            <div style={{gridColumn:'span 4'}}><label>Search</label><input className="input" value={search} onChange={e=>setSearch(e.target.value)} placeholder="category or notes"/></div>
            <div style={{gridColumn:'span 4', display:'flex', gap:8, alignItems:'end'}}>
              <button className="btn secondary" onClick={()=>downloadCSV('transactions.csv', exportRows)}>Download CSV</button>
              <button className="btn secondary" onClick={()=>window.print()}>Print</button>
            </div>
          </div>

          <table className="table" style={{marginTop:10}}>
            <thead><tr><th>Date</th><th>Type</th><th>Category</th><th>Method</th><th>Amount</th><th>Notes</th><th className="no-print">Actions</th></tr></thead>
            <tbody>
              {filtered.map(r=>(
                <tr key={r.id}>
                  <td>{r.date}</td><td>{r.type}</td><td>{r.category}</td><td>{r.method}</td><td>{r.amount}</td><td>{r.notes}</td>
                  <td className="no-print"><button className="btn" onClick={()=>remove(r.id)}>Delete</button></td>
                </tr>
              ))}
              {filtered.length===0 && <tr><td colSpan={7} className="small">No transactions yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </AuthGate>
  )
}
