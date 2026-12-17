import { NotebookPen } from "lucide-react";
import { ModulePlaceholder } from "@/components/ui/module-placeholder";

export const metadata = {
  title: "Notebook 学习台 · 书房社区",
};

export default function NotebookPage() {
  return (
    <ModulePlaceholder
      icon={NotebookPen}
      title="Notebook 学习台"
      description="基于预提取正文生成属于你的学习产物：抽认卡、测验、思维导图、时间线与笔记。"
      features={[
        "基于资料生成抽认卡、测验、思维导图、时间线与笔记",
        "学习产物与课程、资料关联保存，便于二次编辑",
        "针对薄弱知识点安排复习与自测",
      ]}
    />
  );
}
