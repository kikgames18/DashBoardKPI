import { useEffect, useState } from 'react';
import { Download, File, Image as ImageIcon, Upload, X } from 'lucide-react';
import { Attachment, api } from '../lib/api';

interface OrderAttachmentsProps {
  orderId: string;
  isAdmin?: boolean;
}

export function OrderAttachments({ orderId, isAdmin }: OrderAttachmentsProps) {
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (orderId) {
      void loadAttachments();
    }
  }, [orderId]);

  const loadAttachments = async () => {
    try {
      const data = await api.getOrderAttachments(orderId);
      setAttachments(data || []);
    } catch (error) {
      console.error('Error loading attachments:', error);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setUploading(true);
    try {
      await api.uploadOrderAttachment(orderId, file);
      await loadAttachments();
      event.target.value = '';
    } catch (error: any) {
      alert(`Ошибка при загрузке файла: ${error.message || 'Неизвестная ошибка'}`);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Удалить этот файл?')) {
      return;
    }

    try {
      await api.deleteAttachment(id);
      await loadAttachments();
    } catch (error: any) {
      alert(`Ошибка при удалении файла: ${error.message || 'Неизвестная ошибка'}`);
    }
  };

  const handleDownload = async (id: string, fileName: string) => {
    try {
      const blob = await api.downloadAttachment(id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error: any) {
      alert(`Ошибка при скачивании файла: ${error.message || 'Неизвестная ошибка'}`);
    }
  };

  const formatFileSize = (bytes: number | null) => {
    if (bytes === null) return 'Размер неизвестен';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileIcon = (fileType: string | null) => {
    if (fileType?.startsWith('image/')) {
      return <ImageIcon className="h-5 w-5 text-sky-500" />;
    }

    return <File className="h-5 w-5 text-[color:var(--text-muted)]" />;
  };

  return (
    <div className="space-y-4">
      {isAdmin && (
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-[18px] border-2 border-dashed border-[color:var(--border-soft)] bg-[color:var(--bg-muted)] px-4 py-6 text-center transition hover:bg-[color:var(--bg-elevated)]">
          <Upload className="mb-3 h-8 w-8 text-[color:var(--text-muted)]" />
          <span className="text-sm font-medium text-[color:var(--text-primary)]">
            {uploading ? 'Загрузка...' : 'Нажмите для загрузки файла'}
          </span>
          <span className="mt-1 text-xs text-[color:var(--text-secondary)]">
            Изображения, PDF, DOC, DOCX, TXT до 10 МБ
          </span>
          <input
            type="file"
            onChange={handleFileUpload}
            disabled={uploading}
            accept="image/*,.pdf,.doc,.docx,.txt"
            className="hidden"
          />
        </label>
      )}

      {attachments.length > 0 && (
        <div className="space-y-2">
          <h4 className="ui-label">Прикрепленные файлы</h4>
          <div className="space-y-2">
            {attachments.map((attachment) => (
              <div
                key={attachment.id}
                className="flex items-center justify-between gap-3 rounded-[18px] border border-[color:var(--border-soft)] bg-[color:var(--bg-elevated)] p-3"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  {getFileIcon(attachment.file_type)}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-[color:var(--text-primary)]">
                      {attachment.file_name}
                    </p>
                    <p className="mt-1 text-xs text-[color:var(--text-secondary)]">
                      {formatFileSize(attachment.file_size)} •{' '}
                      {new Date(attachment.created_at).toLocaleDateString('ru-RU')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownload(attachment.id, attachment.file_name)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-[12px] text-sky-600 transition hover:bg-sky-50 dark:text-sky-300 dark:hover:bg-sky-950/30"
                    title="Скачать"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => void handleDelete(attachment.id)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-[12px] text-rose-600 transition hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-950/30"
                      title="Удалить"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
