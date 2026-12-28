import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BellOff, CheckCircle2, AlertTriangle } from 'lucide-react';
import axiosClient from '../../api/axiosClient';

export default function UnsubscribeOccasionsPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [status, setStatus] = useState('IDLE'); // IDLE | LOADING | DONE | ERROR
  const [message, setMessage] = useState('');

  const handleConfirm = async () => {
    setStatus('LOADING');
    try {
      const res = await axiosClient.post('/storefront/occasions/unsubscribe', { token });
      setStatus('DONE');
      setMessage(res.data?.message || 'Đã hủy nhận thông báo nhắc lịch thành công.');
    } catch (err) {
      setStatus('ERROR');
      setMessage(err.response?.data?.message || 'Liên kết không hợp lệ hoặc đã hết hiệu lực.');
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-5">
      <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl p-8 space-y-4">
        {status === 'DONE' ? (
          <>
            <CheckCircle2 className="w-10 h-10 text-[#4C5A2B] mx-auto" />
            <h1 className="font-doflorist text-3xl font-bold text-[#393A27]">Đã hủy đăng ký</h1>
            <p className="text-xs text-[#393A27]/80 leading-relaxed">{message}</p>
            <Link to="/" className="inline-block bg-[#555638] text-[#F5EFE3] text-xs px-5 py-2.5 rounded-full">
              Về trang chủ
            </Link>
          </>
        ) : (
          <>
            <BellOff className="w-10 h-10 text-[#555638] mx-auto" />
            <h1 className="font-doflorist text-3xl font-bold text-[#393A27]">
              Hủy nhận nhắc lịch dịp đặc biệt
            </h1>
            <p className="text-xs text-[#77775A] leading-relaxed">
              Nhấn xác nhận bên dưới để ngừng toàn bộ email nhắc lịch mua hoa từ Do Florist. Bạn có thể bật lại hoặc xóa toàn bộ dữ liệu trong mục Sổ nhắc lịch bất kỳ lúc nào.
            </p>
            {status === 'ERROR' && (
              <div className="text-xs text-[#9E2A2B] bg-[#FCEAEA] rounded-xl px-3 py-2 flex items-center justify-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{message}</span>
              </div>
            )}
            <button
              type="button"
              disabled={!token || status === 'LOADING'}
              onClick={handleConfirm}
              className="bg-[#555638] hover:bg-[#393A27] text-[#F5EFE3] text-xs font-medium px-6 py-2.5 rounded-full cursor-pointer disabled:opacity-50"
            >
              {status === 'LOADING' ? 'Đang xử lý...' : 'Xác nhận hủy nhận thông báo'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}