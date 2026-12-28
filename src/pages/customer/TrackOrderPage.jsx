import { useState } from 'react';
import { AlertCircle, Loader2, Search, ShieldCheck } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import OrderTrackingPanel from '../../components/OrderTrackingPanel';

export default function TrackOrderPage() {
  const [orderCode, setOrderCode] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [order, setOrder] = useState(null);

  const normalizePhone = (raw) => {
    const cleaned = String(raw || '').replace(/[\s.\-()]/g, '');
    return cleaned.startsWith('+84') ? '0' + cleaned.slice(3) : cleaned;
  };

  const fetchGuestOrder = async (codeVal = orderCode, phoneVal = phone) => {
    const cleanCode = codeVal.trim().toUpperCase();
    const cleanPhone = normalizePhone(phoneVal);
    if (!cleanCode || cleanPhone.length < 9) {
      setErrorMsg('Vui lòng nhập đầy đủ mã đơn hàng và số điện thoại đặt hàng.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    try {
      const res = await axiosClient.get('/storefront/orders/lookup', {
        params: { orderCode: cleanCode, phone: cleanPhone },
      });
      setOrder(res.data);
    } catch (err) {
      setOrder(null);
      setErrorMsg(err.response?.data?.message || 'Không tìm thấy đơn hàng hoặc số điện thoại không khớp.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    fetchGuestOrder();
  };

  const handleApprove = async (approvalId, feedback) => {
    setLoading(true);
    try {
      const res = await axiosClient.post('/storefront/orders/approve-photo', {
        orderCode: orderCode.trim().toUpperCase(),
        phone: normalizePhone(phone),
        approvalId,
        feedback,
      });
      setOrder(res.data);
    } finally {
      setLoading(false);
    }
  };

  const handleRevision = async (approvalId, feedback) => {
    setLoading(true);
    try {
      const res = await axiosClient.post('/storefront/orders/request-revision', {
        orderCode: orderCode.trim().toUpperCase(),
        phone: normalizePhone(phone),
        approvalId,
        feedback,
      });
      setOrder(res.data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[1000px] mx-auto px-4 sm:px-8 py-8 space-y-6">
      <div className="space-y-1">
        <h1 className="font-doflorist text-3xl font-bold text-[#393A27]">Tra cứu đơn hàng & Duyệt ảnh</h1>
        <p className="text-xs text-[#77775A] flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>
            Để bảo vệ thông tin riêng tư, khách không có tài khoản vui lòng nhập đúng <strong>mã đơn</strong> và <strong>số điện thoại đặt hàng</strong>.
          </span>
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end text-xs"
      >
        <div className="sm:col-span-5">
          <label className="block font-semibold mb-1">Mã đơn hàng *</label>
          <input
            type="text"
            required
            value={orderCode}
            onChange={(e) => setOrderCode(e.target.value.toUpperCase())}
            placeholder="VD: DF261224-2313"
            className="w-full bg-[#F5EFE3] border border-[#E8DDCA] rounded-xl px-3.5 py-2.5 outline-none focus:border-[#555638]"
          />
        </div>
        <div className="sm:col-span-4">
          <label className="block font-semibold mb-1">Số điện thoại người đặt *</label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="VD: 0901234567"
            className="w-full bg-[#F5EFE3] border border-[#E8DDCA] rounded-xl px-3.5 py-2.5 outline-none focus:border-[#555638]"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="sm:col-span-3 py-2.5 rounded-full bg-[#555638] hover:bg-[#393A27] text-[#F5EFE3] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          <span>Tra cứu</span>
        </button>
      </form>

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl p-3 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {order && (
        <OrderTrackingPanel
          order={order}
          busy={loading}
          onRefresh={() => fetchGuestOrder(order.orderCode, phone)}
          onApprove={handleApprove}
          onRequestRevision={handleRevision}
        />
      )}
    </div>
  );
}