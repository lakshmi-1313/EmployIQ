import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  FileCheck,
  Trash2,
  Sparkles,
  Check
} from 'lucide-react';

export interface UploadedResumeInfo {
  name: string;
  size: string;
  uploadedAt: string;
}

interface ResumeUploadZoneProps {
  onResumeParsed: (text: string, fileInfo: UploadedResumeInfo, parsedSkills?: string[]) => void;
  onResetAtsScore: () => void;
  customResumeText: string;
  onTextChange: (newText: string) => void;
  onSyncFromProfile?: () => void;
  onRunAtsAudit?: () => void;
  isAuditingAts?: boolean;
  externalFileInputRef?: React.RefObject<HTMLInputElement | null>;
}

import { parseResumeDocument, ParsedResumeResult, sanitizeString } from '../utils/resumeParser';

export async function extractTextFromResumeFile(file: File): Promise<string> {
  const parsed = await parseResumeDocument(file);
  if (parsed.rawText && sanitizeString(parsed.rawText).length > 30) {
    return sanitizeString(parsed.rawText);
  }

  // Format summary of genuinely detected details
  const parts: string[] = [];
  if (parsed.name && !parsed.name.includes('not present')) parts.push(`Candidate: ${parsed.name}`);
  if (parsed.education && !parsed.education.includes('not present')) parts.push(`Education: ${parsed.education}`);
  if (parsed.field && !parsed.field.includes('not present')) parts.push(`Field: ${parsed.field}`);
  if (parsed.location && !parsed.location.includes('not present')) parts.push(`Location: ${parsed.location}`);
  if (parsed.skills.length > 0) parts.push(`Skills: ${parsed.skills.join(', ')}`);
  if (parsed.projects.length > 0) parts.push(`Projects:\n${parsed.projects.join('\n')}`);
  if (parsed.certifications.length > 0) parts.push(`Certifications:\n${parsed.certifications.join('\n')}`);

  if (parts.length > 0) {
    return parts.join('\n\n');
  }

  return `Document: ${file.name} (${parsed.fileSize})\nNo legible plain text detected. You can paste your resume text directly using the manual input below.`;
}

export const ResumeUploadZone: React.FC<ResumeUploadZoneProps> = ({
  onResumeParsed,
  onResetAtsScore,
  customResumeText,
  onTextChange,
  onSyncFromProfile,
  onRunAtsAudit,
  isAuditingAts = false,
  externalFileInputRef
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractProgress, setExtractProgress] = useState(0);
  const [uploadedFile, setUploadedFile] = useState<UploadedResumeInfo | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [showManualPaste, setShowManualPaste] = useState(false);
  const [copiedNotification, setCopiedNotification] = useState(false);

  const localFileInputRef = useRef<HTMLInputElement>(null);
  const activeInputRef = externalFileInputRef || localFileInputRef;

  const handleProcessFile = async (file: File) => {
    // 1. Immediately reset ATS score display so previous calculations do not stay stale
    onResetAtsScore();
    setSuccessBanner(null);
    setErrorBanner(null);
    setIsExtracting(true);
    setExtractProgress(15);

    const progressTimer = setInterval(() => {
      setExtractProgress((p) => {
        if (p >= 85) {
          clearInterval(progressTimer);
          return 85;
        }
        return p + 25;
      });
    }, 150);

    try {
      const parsed = await parseResumeDocument(file);
      let extractedText = '';
      if (parsed.rawText && sanitizeString(parsed.rawText).length > 30) {
        extractedText = sanitizeString(parsed.rawText);
      } else {
        const parts: string[] = [];
        if (parsed.name && !parsed.name.includes('not present')) parts.push(`Candidate: ${parsed.name}`);
        if (parsed.education && !parsed.education.includes('not present')) parts.push(`Education: ${parsed.education}`);
        if (parsed.field && !parsed.field.includes('not present')) parts.push(`Field: ${parsed.field}`);
        if (parsed.location && !parsed.location.includes('not present')) parts.push(`Location: ${parsed.location}`);
        if (parsed.skills.length > 0) parts.push(`Skills: ${parsed.skills.join(', ')}`);
        if (parsed.projects.length > 0) parts.push(`Projects:\n${parsed.projects.join('\n')}`);
        if (parsed.certifications.length > 0) parts.push(`Certifications:\n${parsed.certifications.join('\n')}`);
        extractedText = parts.length > 0
          ? parts.join('\n\n')
          : `Document: ${file.name} (${parsed.fileSize})\nNo legible plain text detected. You can paste your resume text directly using the manual input below.`;
      }

      clearInterval(progressTimer);
      setExtractProgress(100);

      const fileInfo: UploadedResumeInfo = {
        name: file.name,
        size: (file.size / 1024).toFixed(1) + ' KB',
        uploadedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setUploadedFile(fileInfo);
      onResumeParsed(extractedText, fileInfo, parsed.skills);
      setSuccessBanner(
        `"${file.name}" (${fileInfo.size}) parsed and loaded successfully! ${parsed.skills.length > 0 ? `Extracted ${parsed.skills.length} technical skills.` : ''} Ready for ATS comparison against your benchmark Job Description.`
      );
    } catch (err: any) {
      clearInterval(progressTimer);
      console.error('Resume processing error', err);
      setErrorBanner(err?.message || `Failed to extract legible text from ${file.name}. Please paste text directly below.`);
    } finally {
      setIsExtracting(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleProcessFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleProcessFile(e.target.files[0]);
    }
    // Reset file input value so re-uploading the exact same file fires onChange again
    e.target.value = '';
  };

  const wordCount = customResumeText.trim() ? customResumeText.trim().split(/\s+/).length : 0;
  const charCount = customResumeText.length;

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
      {/* Hidden File Input with auto-clearing onClick & onChange */}
      <input
        ref={activeInputRef}
        type="file"
        accept=".pdf,.docx,.txt,.png,.jpg,.jpeg"
        onClick={(e) => {
          (e.target as HTMLInputElement).value = '';
        }}
        onChange={handleFileInputChange}
        className="hidden"
      />

      {/* Upload Header / File status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
        <div>
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <UploadCloud className="w-4 h-4 text-purple-600" />
            <span>Upload or Replace Candidate Resume</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Drop your latest resume file (.pdf, .docx, .txt) to extract keywords and calculate fresh ATS alignment.
          </p>
        </div>

        {uploadedFile && (
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
            <FileCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span className="font-semibold truncate max-w-[160px]">{uploadedFile.name}</span>
            <span className="text-slate-400">({uploadedFile.size})</span>
          </div>
        )}
      </div>

      {/* Drag & Drop Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => activeInputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all duration-200 ${
          isDragging
            ? 'border-purple-500 bg-purple-50/70 scale-[1.01]'
            : 'border-slate-300 hover:border-purple-400 bg-slate-50/40 hover:bg-purple-50/20'
        }`}
      >
        {isExtracting ? (
          <div className="max-w-md mx-auto py-2 space-y-3">
            <div className="w-10 h-10 mx-auto rounded-full bg-purple-100 flex items-center justify-center text-purple-600">
              <RefreshCw className="w-5 h-5 animate-spin" />
            </div>
            <div>
              <p className="text-xs font-bold text-purple-900">Extracting &amp; Parsing Resume Metadata...</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Analyzing sections, technical skill keywords, and project architectures.
              </p>
            </div>
            <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
              <div
                className="bg-purple-600 h-full transition-all duration-200 rounded-full"
                style={{ width: `${extractProgress}%` }}
              />
            </div>
            <span className="text-[11px] font-bold text-purple-600">{extractProgress}% Complete</span>
          </div>
        ) : (
          <div className="max-w-md mx-auto space-y-2.5">
            <div className="w-11 h-11 mx-auto rounded-full bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600">
              <UploadCloud className="w-5 h-5" />
            </div>

            <div>
              <p className="text-xs font-bold text-slate-900">
                <span className="text-purple-600 hover:underline">Click to browse</span> or drag and drop your resume
                here
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                Supports PDF, DOCX, and TXT files up to 10 MB. Replacing re-analyzes ATS fresh.
              </p>
            </div>

            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600 text-[10px] font-semibold">
              <span>PDF • DOCX • TXT</span>
            </div>
          </div>
        )}
      </div>

      {/* Success Notification Banner */}
      {successBanner && (
        <div className="flex items-start sm:items-center justify-between gap-3 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-medium">{successBanner}</span>
          </div>
          {onRunAtsAudit && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRunAtsAudit();
              }}
              disabled={isAuditingAts}
              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold text-[11px] transition shrink-0 shadow-xs flex items-center gap-1"
            >
              <RefreshCw className={`w-3 h-3 ${isAuditingAts ? 'animate-spin' : ''}`} />
              <span>{isAuditingAts ? 'Auditing...' : 'Run ATS Audit'}</span>
            </button>
          )}
        </div>
      )}

      {/* Error Notification Banner */}
      {errorBanner && (
        <div className="flex items-start gap-2.5 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span className="font-medium">{errorBanner}</span>
        </div>
      )}

      {/* Fallback Manual Text Option Toggle */}
      <div className="pt-1">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setShowManualPaste(!showManualPaste)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-purple-600 transition"
          >
            {showManualPaste ? <ChevronUp className="w-4 h-4 text-purple-600" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
            <span>Or paste resume text directly</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-normal">
              Fallback / Direct Edit
            </span>
          </button>

          {showManualPaste && (
            <div className="flex items-center gap-2 text-xs">
              {onSyncFromProfile && (
                <button
                  type="button"
                  onClick={onSyncFromProfile}
                  className="text-purple-600 hover:underline font-semibold text-[11px]"
                >
                  Sync Profile
                </button>
              )}
              {customResumeText && (
                <button
                  type="button"
                  onClick={() => {
                    onTextChange('');
                    onResetAtsScore();
                  }}
                  className="text-red-500 hover:underline font-semibold text-[11px] flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Clear</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Collapsible Manual Text Area */}
        {showManualPaste && (
          <div className="mt-2 space-y-2 p-3.5 bg-slate-50 rounded-lg border border-slate-200">
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>
                Use this manual input if your file has restrictive scan locks or you prefer editing wording directly:
              </span>
              <span className="font-mono">
                {wordCount} words • {charCount} chars
              </span>
            </div>

            <textarea
              rows={5}
              value={customResumeText}
              onChange={(e) => {
                onTextChange(e.target.value);
                onResetAtsScore();
              }}
              placeholder="Paste your plain text resume content here (e.g. contact, skills, experience, education)..."
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-purple-500"
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default ResumeUploadZone;
