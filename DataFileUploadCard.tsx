import React, { useState } from 'react';
import { Download, FileSpreadsheet, Upload } from 'lucide-react';
import { downloadTemplateExcel } from '../utils/excelSync';

interface DataFileUploadCardProps {
  title: string;
  description: string;
  templateType: 'students' | 'personal_family' | 'progress';
  onUploadFile: (file: File, mode: 'merge' | 'replace') => void;
}

export const DataFileUploadCard: React.FC<DataFileUploadCardProps> = ({
  title,
  description,
  templateType,
  onUploadFile,
}) => {
  const [dragging, setDragging] = useState(false);
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) onUploadFile(f, mode);
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`rounded-xl border p-5 transition-colors ${
        dragging
          ? 'bg-[#e5f4ea] dark:bg-[#193b2a] border-[#156b45] dark:border-[#34d399]'
          : 'bg-[#fffdf7] dark:bg-[#13231a] border-[#ddd5c3] dark:border-[#284233]'
      }`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1 flex-1 min-w-0">
          <div className="flex items-center gap-2 font-bold text-[#172b1f] dark:text-[#f4efe1]">
            <FileSpreadsheet className="w-4 h-4 text-[#156b45] dark:text-[#34d399] shrink-0" />
            <span>{title}</span>
          </div>
          <p className="text-[#506356] dark:text-[#b0c2b5] leading-relaxed">
            {description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#f3ede0] dark:bg-[#1a2f23] border border-[#ddd5c3] dark:border-[#284233]">
            <button
              type="button"
              onClick={() => setMode('merge')}
              className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                mode === 'merge'
                  ? 'bg-[#fffdf7] dark:bg-[#13231a] text-[#156b45] dark:text-[#34d399] shadow-xs'
                  : 'text-[#506356] dark:text-[#b0c2b5] hover:text-[#172b1f] dark:hover:text-[#f4efe1]'
              }`}
            >
              Cập nhật &amp; Gộp
            </button>
            <button
              type="button"
              onClick={() => setMode('replace')}
              className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                mode === 'replace'
                  ? 'bg-[#fffdf7] dark:bg-[#13231a] text-[#b45309] dark:text-[#fbbf24] shadow-xs'
                  : 'text-[#506356] dark:text-[#b0c2b5] hover:text-[#172b1f] dark:hover:text-[#f4efe1]'
              }`}
            >
              Thay mới toàn bộ
            </button>
          </div>

          <button
            type="button"
            onClick={() => downloadTemplateExcel(templateType)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 font-semibold rounded-lg border border-[#ddd5c3] dark:border-[#284233] bg-[#f3ede0] dark:bg-[#1a2f23] text-[#172b1f] dark:text-[#f4efe1] hover:bg-[#eae2d0] dark:hover:bg-[#223c2d] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-[#0f766e] dark:text-[#2dd4bf]" />
            Tải file mẫu
          </button>

          <label className="inline-flex items-center gap-1.5 px-4 py-2 font-semibold rounded-lg bg-[#156b45] hover:bg-[#0f5336] dark:bg-[#1b7a4f] dark:hover:bg-[#156b45] text-white cursor-pointer whitespace-nowrap transition-colors">
            <Upload className="w-4 h-4" />
            Tải file (.xlsx, .csv, .json)
            <input
              type="file"
              accept=".xlsx,.xls,.csv,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onUploadFile(file, mode);
                e.target.value = '';
              }}
            />
          </label>
        </div>
      </div>
    </div>
  );
};
