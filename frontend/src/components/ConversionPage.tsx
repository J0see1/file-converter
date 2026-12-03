/**
 * ConversionPage.tsx — Upload + convert modal content.
 * Matches the FigCraft Retro XP design with plain, everyday language.
 */

import { useState, useRef, useEffect, DragEvent, ChangeEvent } from 'react';
import {
  convertPdfToWord,
  convertPdfToImage,
  downloadBlob,
  buildOutputFilename,
  type ImageFormat,
} from '../services/api';

interface ConversionPageProps {
  type: 'word' | 'image';
  serviceReady: boolean;
  showStartingBanner: boolean;
}

type Status = 'idle' | 'uploading' | 'loaded' | 'converting' | 'done' | 'error';

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ConversionPage({
  type,
  serviceReady,
  showStartingBanner,
}: ConversionPageProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const rafRef   = useRef<number | null>(null);

  const [file, setFile]             = useState<File | null>(null);
  const [dragging, setDragging]     = useState(false);
  const [imgFormat, setImgFormat]   = useState<ImageFormat>('png');
  const [status, setStatus]         = useState<Status>('idle');
  const [uploadPct, setUploadPct]   = useState(0);
  const [errorMsg, setErrorMsg]     = useState<string | null>(null);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [outputName, setOutputName] = useState('');

  // Animate progress bar when a new file is selected
  useEffect(() => {
    if (!file) {
      setUploadPct(0);
      return;
    }

    setUploadPct(0);
    setStatus('uploading');

    const DURATION = 700;
    const start = performance.now();

    function tick(now: number) {
      const elapsed = now - start;
      const pct = Math.min(100, (elapsed / DURATION) * 100);
      setUploadPct(pct);
      if (pct < 100) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setStatus('loaded');
      }
    }

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [file]);

  function handleFiles(list: FileList | null) {
    if (!list || list.length === 0) return;
    const picked = list[0];
    if (!picked.name.toLowerCase().endsWith('.pdf') && picked.type !== 'application/pdf') {
      setErrorMsg('Please choose a PDF file.');
      setStatus('error');
      return;
    }
    setFile(picked);
    setResultBlob(null);
    setErrorMsg(null);
  }

  function onDragOver(e: DragEvent)  { e.preventDefault(); setDragging(true); }
  function onDragLeave(e: DragEvent) { e.preventDefault(); setDragging(false); }
  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    handleFiles(e.dataTransfer.files);
  }
  function onInputChange(e: ChangeEvent<HTMLInputElement>) {
    handleFiles(e.target.files);
    e.target.value = '';
  }
  function openPicker() { inputRef.current?.click(); }

  function clearFile() {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setFile(null);
    setUploadPct(0);
    setStatus('idle');
    setResultBlob(null);
    setErrorMsg(null);
  }

  async function handleConvert() {
    if (!file || !serviceReady) return;
    setStatus('converting');
    setErrorMsg(null);
    try {
      const blob =
        type === 'word'
          ? await convertPdfToWord(file)
          : await convertPdfToImage(file, imgFormat);
      const name = buildOutputFilename(file.name, type, imgFormat);
      setResultBlob(blob);
      setOutputName(name);
      setStatus('done');
    } catch {
      setErrorMsg("We couldn't convert this file. Please try another PDF.");
      setStatus('error');
    }
  }

  function handleDownload() {
    if (resultBlob && outputName) downloadBlob(resultBlob, outputName);
  }

  const isUploading  = status === 'uploading';
  const isConverting = status === 'converting';
  const isDone       = status === 'done';

  const fileSizeLine = file
    ? isUploading
      ? `${formatSize(file.size)} · Loading...`
      : isDone
        ? `${formatSize(file.size)} · Done`
        : formatSize(file.size)
    : '';

  return (
    <div className="conv-page-content">

      {/* Gentle starting-up notice if conversion service is still warming up */}
      {showStartingBanner && (
        <div className="xp-offline-warn" role="status">
          <span aria-hidden="true">⚠</span>
          <span>Please wait a moment while the app gets started...</span>
        </div>
      )}

      {/* Image format selector — only for PDF to Images */}
      {type === 'image' && (
        <div className="xp-format-row">
          <span className="xp-format-label">Format:</span>
          {(['png', 'jpeg', 'webp'] as ImageFormat[]).map((f) => (
            <button
              key={f}
              type="button"
              id={`fmt-${f}`}
              className={`xp-format-btn ${imgFormat === f ? 'active' : ''}`}
              onClick={() => setImgFormat(f)}
            >
              {f.toUpperCase()}
            </button>
          ))}
        </div>
      )}

      {/* Drop Zone */}
      <div
        id="conv-dropzone"
        className={`conv-dropzone${dragging ? ' dragging' : ''}`}
        onClick={openPicker}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        role="button"
        tabIndex={0}
        aria-label="Drop PDF file here or click to browse"
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && openPicker()}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          style={{ display: 'none' }}
          onChange={onInputChange}
          aria-hidden="true"
        />
        <p className="conv-drop-title">
          {dragging ? 'Release PDF to Upload' : 'Drag and Drop Your Files'}
        </p>
        <p className="conv-drop-sub">
          {dragging ? 'Drop your PDF file here' : 'Max File Size: 100 MB'}
        </p>
      </div>

      {/* Selected file item */}
      {file && (
        <div className="conv-files-section">
          <p className="conv-files-label">Files:</p>
          <div className="conv-file-item">
            <div className="conv-file-thumb" aria-hidden="true" />
            <div className="conv-file-details">
              <p className="conv-file-name" title={file.name}>{file.name}</p>
              <p className={`conv-file-size${isDone ? ' done' : ''}`}>{fileSizeLine}</p>
              <div
                className="conv-file-track"
                role="progressbar"
                aria-valuenow={Math.round(uploadPct)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className={`conv-file-fill${isDone ? ' done' : ''}`}
                  style={{ width: `${uploadPct}%` }}
                />
              </div>
            </div>
            {!isConverting && (
              <button
                type="button"
                className="conv-file-delete"
                onClick={clearFile}
                aria-label="Remove file"
                title="Remove file"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      )}

      {/* Error banner */}
      {status === 'error' && errorMsg && (
        <div className="xp-error" role="alert">
          <span aria-hidden="true">⚠</span>
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Success banner */}
      {isDone && (
        <div className="conv-success" role="status">
          <span>✓ Conversion complete!</span>
          <button
            type="button"
            id="btn-download"
            className="xp-btn xp-btn-primary"
            onClick={handleDownload}
            title={`Download ${outputName}`}
          >
            Download File
          </button>
        </div>
      )}

      {/* Convert button — hidden once done */}
      {!isDone && (
        <button
          type="button"
          id="btn-convert"
          className="conv-convert-btn"
          onClick={handleConvert}
          disabled={!file || isUploading || isConverting || !serviceReady}
        >
          {isConverting ? 'Converting...' : 'Convert File'}
        </button>
      )}

    </div>
  );
}
