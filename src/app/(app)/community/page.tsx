import { MessagesSquare } from "lucide-react";
import { ModulePlaceholder } from "@/components/ui/module-placeholder";

export const metadata = {
  title: "互助社区 · 书房社区",
};

export default function CommunityPage() {
  return (
    <ModulePlaceholder
      icon={MessagesSquare}
      title="互助社区"
      description="跨专业学习不必独自摸索：在这里提问、分享资料与复习方法，和同学一起把难懂的知识点讲明白。"
      features={[
        "按课程或跨专业主题发起话题",
        "同学之间回复、补充资料与经验",
        "优质讨论沉淀为可检索的学习资源",
      ]}
    />
  );
}
