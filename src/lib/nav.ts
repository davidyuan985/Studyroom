import {
  CalendarCheck,
  Library,
  MessagesSquare,
  NotebookPen,
  UserRound,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  description: string;
};

export const NAV_ITEMS: NavItem[] = [
  {
    href: "/library",
    label: "资料库",
    icon: Library,
    description: "按课程、分类与标签整理跨专业资料，连接预提取正文。",
  },
  {
    href: "/notebook",
    label: "Notebook 学习台",
    icon: NotebookPen,
    description: "基于资料生成抽认卡、测验、思维导图、时间线与笔记。",
  },
  {
    href: "/community",
    label: "互助社区",
    icon: MessagesSquare,
    description: "发起话题与求资料，回复时可推荐资料并 @ 同学。",
  },
  {
    href: "/checkin",
    label: "每日打卡",
    icon: CalendarCheck,
    description: "按北京时间打卡，记录心得与图片，可设为仅自己可见。",
  },
  {
    href: "/profile",
    label: "个人中心",
    icon: UserRound,
    description: "汇总我的收藏、阅读进度、打卡记录与今日赠语。",
  },
];
