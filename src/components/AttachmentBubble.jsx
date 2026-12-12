import { useState } from 'react';

export function AttachmentBubble({ attachment, onRemove, showActions = true }) {
  const [hovered, setHovered] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const isImage = attachment.mime_type?.startsWith('image/');
  const isPDF = attachment.mime_type === 'application/pdf';
  const isText = attachment.mime_type?.startsWith('text/') || 
                 ['application/json', 'text/markdown', 'text/csv'].includes(attachment.mime_type);

  const getFileIcon = () => {
    if (isImage) return '🖼️';
    if (isPDF) return '📄';
    if (isText) return '📝';
    return '📎';
  };

  const formatSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const getMimeLabel = (mime) => {
    const labels = {
        'application/pdf': 'PDF',
        'text/plain': 'TXT',
        'text/markdown': 'MD',
        'text/csv': 'CSV',
        'application/json': 'JSON',
        'image/png': 'PNG',
        'image/jpeg': 'JPG',
        'image/gif': 'GIF',
        'image/webp': 'WEBP'
    };
    return labels[mime] || mime.split('/').pop().toUpperCase();
  };

  const handleDownload = (e) => { e.stopPropagation(); const link = document.createElement('a'); link.href = attachment.download_url; link.download = attachment.filename; link.target = '_blank'; document.body.appendChild(link); link.click(); document.body.removeChild(link); };

  const handlePreview = (e) => { e.stopPropagation(); if (isImage && attachment.preview_url) setShowPreview(true); else if (attachment.preview_url) window.open(attachment.preview_url, '_blank'); };

  const handleRemove = (e) => { e.stopPropagation(); if (onRemove) onRemove(attachment.id); };

  const getRAGStatus = () => attachment.chunks_created > 0 ? '✓ Indexado (' + attachment.chunks_created + ' chunk' + (attachment.chunks_created > 1 ? 's' : '') + ')' : 'Não indexado';

  return (
    <div onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius)', marginTop: 8, transition: 'all 0.15s ease', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }} onClick={() => handlePreview({ stopPropagation: () => {} }) }>
      <div style={{ fontSize: 24, flexShrink: 0, width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-tertiary)', borderRadius: 8 }}>{
        isImage ? '🖼️' : isPDF ? '📄' : isText ? '📝' : '📎'
      }</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
          <span style={{ fontWeight: 500, fontSize: 14, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: 1 }}>{attachment.filename}</span>
          <span style={{ fontSize: 11, color: 'var(--text-secondary)', background: 'var(--bg-tertiary)', padding: '2px 6px', borderRadius: 4, whiteSpace: 'nowrap' }}>{getMimeLabel(attachment.mime_type)}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 11, color: 'var(--text-secondary)' }}>
          <span>{formatSize(attachment.size)}</span><span>•</span><span>{attachment.chunks_created > 0 ? '✓ Indexado (' + attachment.chunks_created + ' chunk' + (attachment.chunks_created > 1 ? 's' : '') + ')' : 'Não indexado'}</span>
        </div>
      </div>
      {showActions && hovered && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, opacity: hovered ? 1 : 0, transition: 'opacity 0.15s ease' }}>
          {isImage && attachment.preview_url && <button onClick={handlePreview} title='Visualizar' style={actionButtonStyle}><svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'><path d='M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z'/><circle cx='12' cy='12' r='3'/></svg></button>}
          {attachment.download_url && <button onClick={handleDownload} title='Baixar' style={actionButtonStyle}><svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'><path d='M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4'/><polyline points='7 10 12 15 17 10'/><line x1='12' y1='15' x2='12' y2='3'/></svg></button>}
          {onRemove && <button onClick={handleRemove} title='Remover' style={{ ...actionButtonStyle, color: 'var(--error)' }}><svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'><line x1='18' y1='6' x2='6' y2='18'/><line x1='6' y1='6' x2='18' y2='18'/></svg></button>}
        </div>
      )}
      {showPreview && isImage && attachment.preview_url && <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.9)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000, cursor: 'zoom-out' }} onClick={() => setShowPreview(false)}><img src={attachment.preview_url} alt={attachment.filename} style={{ maxWidth: '90vw', maxHeight: '90vh', objectFit: 'contain', borderRadius: 8, boxShadow: '0 8px 32px rgba(0,0,0,0.5)' }} onClick={(e) => e.stopPropagation()} /></div>}
    </div>
  );
}

const actionButtonStyle = { padding: '6px', background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', borderRadius: 6, color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.15s ease' };

function getMimeLabel(mime) { const labels = { 'application/pdf': 'PDF', 'text/plain': 'TXT', 'text/markdown': 'MD', 'text/csv': 'CSV', 'application/json': 'JSON', 'image/png': 'PNG', 'image/jpeg': 'JPG', 'image/gif': 'GIF', 'image/webp': 'WEBP' }; return labels[mime] || mime.split('/').pop().toUpperCase(); }

function formatSize(bytes) { if (bytes < 1024) return bytes + ' B'; if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'; return (bytes / (1024 * 1024)).toFixed(1) + ' MB'; }
