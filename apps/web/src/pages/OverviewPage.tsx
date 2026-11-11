import { Link } from 'react-router-dom';
import { ArrowUpRight, BriefcaseBusiness } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Display';

export function OverviewPage() {
  const { currentLawyer } = useAuth();
  return <section className="overview">
    <p className="text-content-3">Welcome{currentLawyer ? `, ${currentLawyer.name.split(' ')[0]}` : ''}</p>
    <h1 className="mt-5">Your evidence.<br />In context.</h1>
    <p className="mt-6 max-w-xl text-content-3 leading-7">Open a matter to review its documents, ask grounded questions, and revisit your saved answers.</p>
    <Link to="/cases" className="overview-action"><Card><BriefcaseBusiness size={26} /><div><h2 className="font-semibold">Your cases</h2><p className="mt-2 text-sm text-content-3">Manage matters and continue your research.</p></div><ArrowUpRight size={22} /></Card></Link>
  </section>;
}
