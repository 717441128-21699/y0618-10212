import { NavLink } from 'react-router-dom';
import {
  Home,
  FlaskConical,
  PlusCircle,
  Dna,
  BarChart3,
  Search,
  Database
} from 'lucide-react';
import { cn } from '../lib/utils.js';

const navItems = [
  { to: '/', icon: Home, label: '仪表盘' },
  { to: '/tasks', icon: FlaskConical, label: '任务列表' },
  { to: '/tasks/new', icon: PlusCircle, label: '新建任务' },
];

export default function Sidebar() {
  return (
    <aside className="w-64 bg-gradient-to-b from-brand-700 to-brand-900 text-white min-h-screen flex flex-col">
      <div className="p-6 border-b border-brand-600/50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent-500 flex items-center justify-center shadow-glow">
            <Dna className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="font-display text-lg font-bold tracking-tight">GenomeFlow</h1>
            <p className="text-xs text-brand-200">变异分析平台</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) => cn(
              'flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200',
              isActive
                ? 'bg-white/15 text-white shadow-inner'
                : 'text-brand-100 hover:bg-white/10 hover:text-white'
            )}
          >
            <item.icon className="w-4 h-4" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-brand-600/50">
        <div className="bg-white/5 rounded-lg p-4">
          <div className="flex items-center gap-2 text-brand-100 text-xs mb-2">
            <Database className="w-3 h-3" />
            <span>参考基因组</span>
          </div>
          <p className="text-white text-sm font-medium">GRCh38 / hg38</p>
          <p className="text-xs text-brand-200 mt-0.5">默认人类参考基因组</p>
        </div>

        <div className="mt-4 flex items-center gap-3 px-2">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-accent-400 to-brand-400 flex items-center justify-center text-xs font-bold">
            R
          </div>
          <div>
            <p className="text-sm text-white font-medium">研究员</p>
            <p className="text-xs text-brand-200">Researcher</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
