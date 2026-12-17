import { Library } from "lucide-react";
import { ModulePlaceholder } from "@/components/ui/module-placeholder";

export const metadata = {
  title: "资料库 · 书房社区",
};

export default function LibraryPage() {
  return (
    <ModulePlaceholder
      icon={Library}
      title="资料库"
      description="把课程资料、书籍文章与通用资料收进同一个书房，按课程、分类与标签快速找到需要的内容。"
      features={[
        "按课程、资料分类（课程资料 / 书籍文章 / 通用资料）与标签筛选",
        "查看文件元信息与预提取正文，支持关键词检索",
        "阅读进度自动记录，随时回到上次阅读的位置",
      ]}
    />
  );
}
