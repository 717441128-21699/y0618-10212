import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar.js';
import Topbar from './Topbar.js';

interface Props {
  title: string;
  subtitle?: string;
}

export default function AppLayout({ title, subtitle }: Props) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar title={title} subtitle={subtitle} />
        <main className="flex-1 p-8 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
