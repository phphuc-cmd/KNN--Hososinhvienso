import React, { useState } from 'react';
import { getInitials, hasValidImage } from '../utils/studentHelpers';

interface StudentAvatarProps {
  fullName: string;
  avatarUrl?: string;
  sizeClass?: string;
  textClass?: string;
}

export const StudentAvatar: React.FC<StudentAvatarProps> = ({
  fullName,
  avatarUrl,
  sizeClass = 'w-10 h-10',
  textClass = 'text-[15px]',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (hasValidImage(avatarUrl) && !imgFailed) {
    return (
      <img
        src={avatarUrl}
        alt={`Ảnh đại diện ${fullName}`}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${sizeClass} rounded-full object-cover border border-[#ddd5c3] dark:border-[#284233] bg-[#f3ede0] dark:bg-[#1a2f23] shrink-0`}
      />
    );
  }

  return (
    <span
      className={`${sizeClass} ${textClass} rounded-full bg-[#e4f3ea] dark:bg-[#193827] text-[#156b45] dark:text-[#6ee7b7] border border-[#b9dfc7] dark:border-[#2c5e44] font-bold inline-flex items-center justify-center shrink-0 select-none`}
    >
      {getInitials(fullName)}
    </span>
  );
};
