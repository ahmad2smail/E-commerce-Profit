import React from 'react';

export const AdSensePlaceholder = ({ type, text }: { type: string, text: string }) => {
  return (
    <div 
      className="w-full my-6 p-4 border-2 border-dashed border-slate-700 bg-slate-800/50 flex items-center justify-center min-h-[100px] text-slate-500 rounded-lg text-sm relative overflow-hidden"
    >
      {/* <!-- AdSense Code Placeholder: {type} --> */}
      <span className="font-mono text-[10px] tracking-widest uppercase">{text}</span>
    </div>
  );
};
