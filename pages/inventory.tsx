
import { useEffect, useMemo, useState } from 'react'
import AuthGate from '../components/AuthGate'
import Nav from '../components/Nav'
import { supabase } from '../lib/supabaseClient'
import { downloadCSV } from '../lib/export'

type Item = { id:string; user_id:string; sku:string; name:string; unit_cost:number; qty_on_hand:number; created_at:string }

export default function Inventory(){
  const [email, setEmail] = useState<string|null>(null)
  const [rows, setRows] = useState<Item[]>([])
  const [msg, setMsg] = useState('')
  const [bulk, setBulk] = useState('') // CSV lines: sku,name,unit_cost,qty

  useEffect(() => { (async () => {
    const me = await supabase.auth.getUser(); setEmail(me.data.user?.email ?? null); await load();
  })() }, [])

  async function load(){
    const { data, error } = await supabase.from('inventory').select('*').order('created_at', { ascending:false })
    if (error) { alert('Load failed: '+error.message); return }
    setRows((data as Item[]) || [])
  }

  async function add(e: React.FormEvent){
    e.preventDefault()
    const f = new FormData(e.target as HTMLFormElement)
    const rec = {
      sku: String(f.get('sku')||''),
      name: String(f.get('name')||''),
      unit_cost: Number(f.get('unit_cost')||0),
      qty_on_hand: Number(f.get('qty_on_hand')||0),
    }
    const { error } = await supabase.from('inventory').insert(rec as any)
    if (error) { alert('Save failed: ' + error.message); return }
    ;(e.target as HTMLFormElement).reset()
    setMsg('Saved.'); await load()
  }

  async function bulkAdd(){
    if(!bulk.trim()) return
    const lines = bulk.split(/\r?\n/).map(l=>l.trim()).filter(Boolean)
    const recs = lines.map(l => {
      const [sku,name,uc,qty] = l.split(',')
      return { sku, name, unit_cost: Number(uc||0), qty_on_hand: Number(qty||0) }
    })
    const { error } = await supabase.from('inventory').insert(recs as any)
    if (error) { alert('Bulk save failed: ' + error.message); return }
    setBulk(''); setMsg('Bulk items added.'); await load()
  }

  async function remove(id:string){
    if(!confirm('Delete this item?')) return
    const { error } = await supabase.from('inventory').delete().eq('id', id)
    if (error) { alert('Delete failed: ' + error.message); return }
    setMsg('Deleted.'); await load()
  }

  const exportRows = useMemo(()=>rows.map(r=>({sku:r.sku,name:r.name,unit_cost:r.unit_cost,qty_on_hand:r.qty_on_hand})),[rows])

  return (
    <AuthGate>
      <Nav email={email} />
      <div className="container">
        <div className="card">
          <h2>Add Item</h2>
          <form className="row" onSubmit={add}>
            <div style={{gridColumn:'span 3'}}><label>SKU</label><input className="input" name="sku" required/></div>
            <div style={{gridColumn:'span 5'}}><label>Name</label><input className="input" name="name" required/></div>
            <div style={{gridColumn:'span 2'}}><label>Unit Cost</label><input className="input" name="unit_cost" type="number" step="0.01" required/></div>
            <div style={{gridColumn:'span 2'}}><label>Qty</label><input className="input" name="qty_on_hand" type="number" required/></div>
            <div style={{gridColumn:'span 12'}}><button className="btn">Save</button></div>
          </form>
          {msg && <p className="small" style={{marginTop:6}}>{msg}</p>}
        </div>

        <div className="card">
          <h2>Bulk Add (CSV lines)</h2>
          <p className="small">Format: <code>sku,name,unit_cost,qty</code> one item per line.</p>
          <textarea className="input" rows={6} value={bulk} onChange={e=>setBulk(e.target.value)} />
          <div style={{marginTop:8}}>
            <button className="btn" onClick={bulkAdd}>Add All</button>
          </div>
        </div>

        <div className="card">
          <h2>Inventory</h2>
          <div style={{display:'flex', gap:8, marginBottom:8}}>
            <button className="btn secondary" onClick={()=>downloadCSV('inventory.csv', exportRows)}>Download CSV</button>
            <button className="btn secondary" onClick={()=>window.print()}>Print</button>
          </div>
          <table className="table">
            <thead><tr><th>SKU</th><th>Name</th><th>Unit Cost</th><th>Qty</th><th className="no-print">Actions</th></tr></thead>
            <tbody>
              {rows.map(r=>(
                <tr key={r.id}>
                  <td>{r.sku}</td><td>{r.name}</td><td>{r.unit_cost}</td><td>{r.qty_on_hand}</td>
                  <td className="no-print"><button className="btn" onClick={()=>remove(r.id)}>Delete</button></td>
                </tr>
              ))}
              {rows.length===0 && <tr><td colSpan={5} className="small">No items yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </AuthGate>
  )
}
