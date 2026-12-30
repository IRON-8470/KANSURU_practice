import React from 'react';

interface UnderlineStatementProps {
  statement: string;
  underline?: string;
  className?: string;
}

export const UnderlineStatement: React.FC<UnderlineStatementProps> = ({
  statement,
  underline,
  className = '',
}) => {
  const trimmed = underline?.trim();

  if (!trimmed || !statement.includes(trimmed)) {
    return <span className={className}>{statement}</span>;
  }

  const index = statement.indexOf(trimmed);
  const before = statement.slice(0, index);
  const target = statement.slice(index, index + trimmed.length);
  const after = statement.slice(index + trimmed.length);

  return (
    <span className={className}>
      {before}
      <u className="font-bold underline decoration-2 decoration-indigo-600 underline-offset-[3px] text-slate-900 bg-indigo-50/80 px-0.5 rounded-[2px]">
        {target}
      </u>
      {after}
    </span>
  );
};
