import { useEffect, useState } from 'react';
import { Upload, Image as ImageIcon, CheckCircle2, Loader2 } from 'lucide-react';
import axiosClient from '../api/axiosClient';

interface Props {
  orderId: number;
  orderStatus: string;
  onUploaded: () => void;
}

const resolveUrl = (raw?: string) => {
  if (!raw) return '';
  if (raw.startsWith('http')) return raw;
  const base = (axiosClient.defaults?.baseURL || 'http://localhost:8081/api').replace(/\/api\/?$/, '');
  return `${base}${raw}`;
};

export default function AdminOrderMediaBox({ orderId, orderStatus, onUploaded }: Props) {
  const [data, setData] = useState<any>(null);
  const [mediaType, setMediaType] = useState<'FINAL_PREVIEW' | 'DELIVERY_PROOF'>('FINAL_PREVIEW');
  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState('');
  const [autoApprove, setAutoApprove] = useState(true);
  const [completeOnProof, setCompleteOnProof] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const res = await axiosClient.get(`/admin/live-orders/${orderId}/media`);
      setData(res.data);
    } catch {
      // Bỏ qua nếu chưa có dữ liệu
    }
  };

  useEffect(() => {
    load();
    setMediaType(orderStatus === 'DELIVERING' || orderStatus === 'COMPLETED' ? 'DELIVERY_PROOF' : 'FINAL_PREVIEW');
  }, [orderId, orderStatus]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      alert('Vui lòng chọn file ảnh (JPG/PNG/WebP).');
      return;
    }
    const formData = new FormData();
    formData.append('mediaType', mediaType);
    formData.append('file', file);
    if (note.trim()) formData.append('note', note.trim());
    formData.append('autoApproveAfter15m', String(autoApprove));
    formData.append('completeOnProof', String(completeOnProof));

    setBusy(true);
    try {
      const res = await axiosClient.post(`/admin/live-orders/${orderId}/media`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setData(res.data);
      setFile(null);
      setNote('');
      onUploaded();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Tải ảnh thất bại.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl p-4 space-y-3 text-xs">
      <div className="font-bold text-[#585535] uppercase flex items-center gap-1.5">
        <ImageIcon className="w-4 h-4" />
        <span>Ảnh hoa thành phẩm & Xác nhận giao hàng</span>
      </div>

      {data?.activeApproval && (
        <div className="bg-[#efe7da]/70 rounded-lg p-2.5 text-[11.5px] space-y-1">
          <div>
            <strong>Trạng thái khách duyệt:</strong> {data.activeApproval.decision}
            {data.activeApproval.customerFeedback && ` — "${data.activeApproval.customerFeedback}"`}
          </div>
          {data.activeApproval.noticeText && (
            <div className="text-[#6e6b4b]">{data.activeApproval.noticeText}</div>
          )}
        </div>
      )}

      {orderStatus !== 'CANCELLED' && (
        <form onSubmit={handleUpload} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
          <div className="sm:col-span-4">
            <label className="block font-semibold mb-1">Loại ảnh</label>
            <select
              value={mediaType}
              onChange={(e) => setMediaType(e.target.value as 'FINAL_PREVIEW' | 'DELIVERY_PROOF')}
              className="w-full bg-[#f8f3eb] border border-[#dcd2c0] rounded-lg px-2.5 py-2"
            >
              <option value="FINAL_PREVIEW">Ảnh hoa chờ khách duyệt</option>
              <option value="DELIVERY_PROOF">Ảnh xác nhận giao hàng</option>
            </select>
          </div>
          <div className="sm:col-span-5">
            <label className="block font-semibold mb-1">Chọn ảnh (JPG/PNG/WebP, ≤10MB)</label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full bg-[#f8f3eb] border border-[#dcd2c0] rounded-lg px-2 py-1.5"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="sm:col-span-3 py-2 rounded-lg bg-[#585535] hover:bg-[#464429] text-white font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
          >
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
            <span>Tải ảnh lên</span>
          </button>

          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ghi chú gửi kèm khách (không bắt buộc)..."
            className="sm:col-span-12 bg-[#f8f3eb] border border-[#dcd2c0] rounded-lg px-3 py-1.5"
          />

          {mediaType === 'FINAL_PREVIEW' ? (
            <label className="sm:col-span-12 flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={autoApprove}
                onChange={(e) => setAutoApprove(e.target.checked)}
                className="accent-[#585535]"
              />
              <span>Áp dụng tự động duyệt sau 15 phút (hệ thống sẽ hiện thông báo rõ cho khách trước khi áp dụng)</span>
            </label>
          ) : (
            <label className="sm:col-span-12 flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={completeOnProof}
                onChange={(e) => setCompleteOnProof(e.target.checked)}
                className="accent-[#585535]"
              />
              <span>Chuyển luôn đơn sang <strong>Hoàn tất</strong> sau khi tải ảnh giao hàng</span>
            </label>
          )}
        </form>
      )}

      {(data?.previewPhotos?.length > 0 || data?.deliveryProofPhotos?.length > 0) && (
        <div className="flex flex-wrap gap-2 pt-2 border-t border-[#e3dacb]">
          {[...(data.previewPhotos || []), ...(data.deliveryProofPhotos || [])].map((m: any) => (
            <div key={m.id} className="w-20 text-center space-y-1">
              <img
                src={resolveUrl(m.signedUrl)}
                alt={m.mediaType}
                className="w-20 h-20 rounded-lg object-cover border border-[#dcd2c0]"
              />
              <div className="text-[10px] text-[#6e6b4b] truncate">
                {m.mediaType === 'FINAL_PREVIEW' ? 'Chờ duyệt' : 'Đã giao'}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}