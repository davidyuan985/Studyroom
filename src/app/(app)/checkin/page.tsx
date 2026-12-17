import { CalendarCheck } from "lucide-react";
import { ModulePlaceholder } from "@/components/ui/module-placeholder";

export const metadata = {
  title: "每日打卡 · 书房社区",
};

export default function CheckinPage() {
  return (
    <ModulePlaceholder
      icon={CalendarCheck}
      title="每日打卡"
      description="每天留下一点学习痕迹：记录时长与状态，让跨专业的长期积累看得见。"
      features={[
        "每日学习打卡，记录学习时长与一句话总结",
        "连续打卡与学习节奏统计",
        "结合复习计划提醒保持节奏",
      ]}
    />
  );
}
