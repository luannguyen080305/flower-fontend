import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Loader2, Package, Search, AlertCircle, Gift } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import OrderTrackingPanel from '../../components/OrderTrackingPanel';

export default function MyOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [detailBusy, setDetailBusy] = useState(false);

  const fetchList = useCallback(async (kw = '') => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await axiosClient.get('/account/orders', {
        params: kw.trim() ? { keyword: kw.trim() } : {},
      });
      setOrders(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Vui lòng đăng nhập để xem danh sách đơn hàng của bạn.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchList('');
  }, [fetchList]);

  const openOrder = async (orderId) => {
    setDetailBusy(true);
    setErrorMsg('');
    try {
      const res = await axiosClient.get(`/account/orders/${orderId}`);
      setSelectedOrder(res.data);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Không thể mở chi tiết đơn hàng.');
    } finally {
      setDetailBusy(false);
    }
  };

  const handleApprove = async (approvalId, feedback) => {
    if (!selectedOrder) return;
    setDetailBusy(true);
    try {
      const res = await axiosClient.post(`/account/orders/${selectedOrder.id}/approve-photo`, {
        approvalId,
        feedback,
      });
      setSelectedOrder(res.data);
      fetchList(keyword);
    } finally {
      setDetailBusy(false);
    }
  };

  const handleRevision = async (approvalId, feedback) => {
    if (!selectedOrder) return;
    setDetailBusy(true);
    try {
      const res = await axiosClient.post(`/account/orders/${selectedOrder.id}/request-revision`, {
        approvalId,
        feedback,
      });
      setSelectedOrder(res.data);
      fetchList(keyword);
    } finally {
      setDetailBusy(false);
    }
  };

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-doflorist text-3xl font-bold text-[#393A27]">Đơn hàng của tôi</h1>
          <p className="text-xs text-[#77775A]">
            Theo dõi hành trình đơn, xem ảnh hoa thực tế và duyệt mẫu trước khi giao.
          </p>
        </div>
        {selectedOrder ? (
          <button
            type="button"
            onClick={() => setSelectedOrder(null)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#555638] hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại danh sách đơn</span>
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/occasions"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#555638] hover:bg-[#393A27] text-[#F5EFE3] text-xs font-semibold transition"
            >
              <Gift className="w-3.5 h-3.5" />
              <span>Sổ nhắc lịch</span>
            </Link>
            <Link to="/track-order" className="text-xs font-semibold text-[#555638] hover:underline">
              Tra cứu đơn khác bằng mã + SĐT →
            </Link>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl p-3 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {selectedOrder ? (
        <OrderTrackingPanel
          order={selectedOrder}
          busy={detailBusy}
          onRefresh={() => openOrder(selectedOrder.id)}
          onApprove={handleApprove}
          onRequestRevision={handleRevision}
        />
      ) : (
        <div className="space-y-4">
          <Link
            to="/occasions"
            className="flex flex-wrap items-center justify-between gap-3 bg-[#FAF6EE] hover:bg-[#EFE7D8]/70 border border-[#E8DDCA] rounded-2xl px-4 py-3.5 transition"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-[#EFE7D8] text-[#555638] flex items-center justify-center shrink-0">
                <Gift className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-[#393A27]">
                  Sổ nhắc lịch dịp đặc biệt
                </div>
                <div className="text-[11.5px] text-[#77775A]">
                  Lưu sinh nhật, kỷ niệm, khai trương để được nhắc đặt hoa trước 3 ngày kèm ưu đãi.
                </div>
              </div>
            </div>
            <span className="text-xs font-semibold text-[#555638] shrink-0">
              Quản lý lịch →
            </span>
          </Link>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchList(keyword);
            }}
            className="flex gap-2 max-w-md"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#77775A] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm mã đơn hoặc số điện thoại..."
                className="w-full bg-[#FAF6EE] border border-[#E8DDCA] rounded-full py-2 pl-9 pr-3 text-xs outline-none focus:border-[#555638]"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2 rounded-full bg-[#555638] text-[#F5EFE3] text-xs font-semibold cursor-pointer"
            >
              Tìm
            </button>
          </form>

          {loading ? (
            <div className="text-xs text-[#77775A] flex items-center gap-2 py-8">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Đang tải đơn hàng...</span>
            </div>
          ) : orders.length === 0 ? (
            <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl p-10 text-center space-y-2 text-xs">
              <Package className="w-10 h-10 text-[#77775A] mx-auto stroke-[1.3]" />
              <p className="font-semibold text-[#393A27]">Chưa tìm thấy đơn hàng nào.</p>
              <Link to="/products" className="text-[#555638] font-semibold hover:underline">
                Xem bộ sưu tập hoa →
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {orders.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => openOrder(o.id)}
                  className="text-left bg-[#FAF6EE] hover:bg-[#EFE7D8]/70 border border-[#E8DDCA] rounded-2xl p-4 space-y-2 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-[#393A27]">#{o.orderCode}</span>
                    {o.waitingMyApproval ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-amber-100 text-amber-800">
                        Chờ bạn duyệt ảnh
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold bg-[#EFE7D8] text-[#555638]">
                        {o.statusLabel}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[#77775A] line-clamp-1">{o.itemsSummary}</div>
                  <div className="flex items-center justify-between text-xs pt-1 border-t border-[#E8DDCA]">
                    <span className="text-[#393A27]/85">Nhận: {o.receiverName}</span>
                    <span className="font-bold text-[#B85D3B]">
                      {Number(o.finalAmount || 0).toLocaleString('vi-VN')}đ
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}