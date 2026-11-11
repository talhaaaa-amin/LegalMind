import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useParams } from 'react-router-dom';
import { BriefcaseBusiness, FileSearch, Gavel, LayoutDashboard, Library, Menu, PanelLeftClose } from 'lucide-react';
import { apiClient } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeProvider';
import { Button, IconButton, Select } from '../ui/Controls';
import { Avatar, Badge } from '../ui/Display';
import { Modal } from '../ui/Modal';
import { Tooltip } from '../ui/Tooltip';

function Navigation({ close }: { close?: () => void }) {
  const { caseId } = useParams();
  const items = [
    { to: '/', label: 'Overview', icon: LayoutDashboard },
    { to: '/cases', label: 'Cases', icon: BriefcaseBusiness },
    ...(caseId ? [
      { to: `/cases/${caseId}/ask`, label: 'Ask Documents', icon: FileSearch },
      { to: `/cases/${caseId}/saved`, label: 'Saved Answers', icon: Library },
    ] : []),
  ];
  return <nav aria-label="Workspace" className="workspace-nav">{items.map(({ to, label, icon: Icon }) =>
    <Tooltip key={to} label={label}><NavLink to={to} end onClick={close} aria-label={label}><Icon size={20} /><span>{label}</span></NavLink></Tooltip>
  )}</nav>;
}

export function AppShell() {
  const [drawer, setDrawer] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [profile, setProfile] = useState(false);
  const [service, setService] = useState('');
  const [error, setError] = useState('');
  const { currentLawyer, logout, quickDemoLogin } = useAuth();
  const { theme, setTheme } = useTheme();
  const { caseId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => { void apiClient.health().then(result => setService(result.service)); }, []);
  useEffect(() => { setDrawer(false); setProfile(false); }, [location.pathname]);
  const title = location.pathname.endsWith('/ask') ? 'Ask Documents' : location.pathname.endsWith('/saved') ? 'Saved Answers' : caseId ? 'Case workspace' : location.pathname === '/cases' ? 'Cases' : 'Overview';
  return <div className="app-shell" data-collapsed={collapsed}>
    <a className="skip-link" href="#workspace-content">Skip to content</a>
    <aside className="desktop-sidebar">
      <Link to="/" className="brand"><Gavel size={24} /><span>LegalMind</span></Link>
      <Navigation />
      <div className="sidebar-bottom"><p>{service || 'Connecting to workspace…'}</p>
        <IconButton aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'} onClick={() => setCollapsed(!collapsed)}><PanelLeftClose size={18} /></IconButton>
      </div>
    </aside>
    <div className="shell-body">
      <header className="shell-header">
        <IconButton className="mobile-menu" aria-label="Open navigation" onClick={() => setDrawer(true)}><Menu size={20} /></IconButton>
        <nav aria-label="Breadcrumb" className="breadcrumb"><Link to="/">Workspace</Link><span aria-hidden="true">/</span><span aria-current="page">{title}</span></nav>
        {caseId && <Badge className="case-chip">{caseId}</Badge>}
        <label className="theme-picker"><span className="sr-only">Theme</span><Select aria-label="Theme" value={theme} onChange={e => setTheme(e.target.value as typeof theme)}><option value="dark">Dark</option><option value="light">Light</option><option value="system">System</option></Select></label>
        <Button aria-label="Open account" onClick={() => setProfile(true)}>{currentLawyer && <Avatar name={currentLawyer.name} />}</Button>
      </header>
      <main id="workspace-content" tabIndex={-1} className="shell-content"><div key={location.pathname} className="page-enter"><Outlet /></div></main>
    </div>
    {drawer && <Modal heading="LegalMind" onClose={() => setDrawer(false)}><Navigation close={() => setDrawer(false)} /></Modal>}
    {profile && <Modal heading={currentLawyer?.name ?? 'Account'} onClose={() => setProfile(false)}>
      <p className="my-4 text-content-3">{currentLawyer?.email}</p>
      <div className="space-y-3">{(['lawyer-1', 'lawyer-2'] as const).map((id, i) => <Button key={id} className="w-full" onClick={() => {
        void quickDemoLogin(id).then(() => navigate(0)).catch(reason => setError(reason instanceof Error ? reason.message : 'Unable to switch account.'));
      }}>Switch to demo account {i + 1}</Button>)}
      <Button className="w-full" onClick={() => void logout().then(() => navigate('/login', { replace: true })).catch(reason => setError(String(reason)))}>Sign out</Button>
      {error && <p role="alert">{error}</p>}</div>
    </Modal>}
  </div>;
}
