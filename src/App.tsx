import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import Dashboard from "@/pages/Dashboard";
import TaskList from "@/pages/TaskList";
import NewTask from "@/pages/NewTask";
import TaskDetail from "@/pages/TaskDetail";
import VariantList from "@/pages/VariantList";
import GenomeBrowser from "@/pages/GenomeBrowser";
import VariantDetail from "@/pages/VariantDetail";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route element={<AppLayout title="仪表盘" subtitle="基因序列比对与变异注释分析平台" />}>
          <Route path="/" element={<Dashboard />} />
        </Route>

        <Route element={<AppLayout title="任务列表" subtitle="管理所有分析任务" />}>
          <Route path="/tasks" element={<TaskList />} />
        </Route>

        <Route element={<AppLayout title="新建任务" subtitle="上传测序数据并配置分析参数" />}>
          <Route path="/tasks/new" element={<NewTask />} />
        </Route>

        <Route element={<AppLayout title="任务详情" subtitle="比对统计与结果概览" />}>
          <Route path="/tasks/:id" element={<TaskDetail />} />
        </Route>

        <Route element={<AppLayout title="变异检测结果" subtitle="SNP / Indel 变异列表" />}>
          <Route path="/tasks/:id/variants" element={<VariantList />} />
        </Route>

        <Route element={<AppLayout title="基因组浏览器" subtitle="Reads 堆叠与序列上下文" />}>
          <Route path="/tasks/:id/browser/:chr/:pos" element={<GenomeBrowser />} />
        </Route>

        <Route element={<AppLayout title="变异详情" subtitle="多数据库整合注释" />}>
          <Route path="/tasks/:id/variant/:chr/:pos/:ref/:alt" element={<VariantDetail />} />
        </Route>

        <Route path="*" element={<div className="p-20 text-center text-slate-500">页面不存在</div>} />
      </Routes>
    </Router>
  );
}
