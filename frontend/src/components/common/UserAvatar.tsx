import React, { useState, useEffect } from 'react';
import { Camera } from 'lucide-react';
import { getInitials } from '../../utils/format';

interface UserAvatarProps {
  name: string;
  src?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  editable?: boolean;
  className?: string;
}

const SIZES = {
  sm: 'h-8 w-8 text-[11px] rounded-lg',
  md: 'h-9 w-9 text-xs rounded-xl',
  lg: 'h-11 w-11 text-sm rounded-xl',
  xl: 'h-24 w-24 text-2xl rounded-2xl',
};

export const UserAvatar: React.FC<UserAvatarProps> = ({
  name,
  src,
  size = 'md',
  editable = false,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [src]);

  const showImage = Boolean(src) && !imgError;

  return (
    <div
      className={`relative shrink-0 overflow-hidden flex items-center justify-center font-bold text-white border border-teal-500/30 bg-gradient-to-br from-[#162647] to-teal-700 select-none ${SIZES[size]} ${className}`}
    >
      {showImage ? (
        <img
          src={src!}
          alt={name}
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span>{getInitials(name || 'CF')}</span>
      )}
      {editable && (
        <span className="absolute inset-0 flex items-center justify-center bg-slate-950/55 opacity-0 group-hover:opacity-100 transition-opacity">
          <Camera className={size === 'xl' ? 'h-6 w-6 text-teal-300' : 'h-3.5 w-3.5 text-teal-300'} />
        </span>
      )}
    </div>
  );
};
