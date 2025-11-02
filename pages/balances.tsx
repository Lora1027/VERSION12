
import AuthGate from '../components/AuthGate'
import Nav from '../components/Nav'
import BalancesInline from '../components/BalancesInline'

export default function Balances(){
  return (
    <AuthGate>
      <Nav />
      <div className="container">
        <div className="card">
          <h2>Balances (Capital, Cash, GCash, Bank)</h2>
          <p className="small">Add the starting capital as a record with kind <b>capital</b>. Add your wallets (cash, gcash, bank) too.</p>
          <BalancesInline />
        </div>
      </div>
    </AuthGate>
  )
}
