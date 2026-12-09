"use client";

import Image from "next/image";
import { useState } from "react";
import { artworkUrl } from "@/lib/artwork";
import { demoManager, getEmployeeAvatar } from "@/lib/demo-roster";

const fallback = "/avatars/generic.svg";

export function ProfileAvatar({ employeeCode, avatarKey, size = 36 }: {
  employeeCode?: string; avatarKey?: string | null; size?: number;
}) {
  const portrait = getEmployeeAvatar(employeeCode) ?? (avatarKey === demoManager.avatar_key ? avatarKey : undefined);
  const source = portrait ? `/avatars/${portrait}.svg` : fallback;
  const [missing, setMissing] = useState<string>();
  return <Image className="profile-avatar" src={artworkUrl(missing === source ? fallback : source)}
    width={size} height={size} alt="" unoptimized onError={() => setMissing(source)} />;
}
