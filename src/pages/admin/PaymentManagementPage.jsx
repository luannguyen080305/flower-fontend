import { useState, useEffect, useCallback } from 'react';
import axiosClient from '../../api/axiosClient';
import {
  CreditCard,
  Search,
  RefreshCw,
  Download,
  AlertTriangle,
  CheckCircle2,
  Clock,
  RotateCcw,
  Eye,
  Webhook,
  ShieldAlert,
  Send,
  X,
} from 'lucide-react';

const formatCurrency = (val) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(val || 0));

const formatDateTime = (iso) => {
  if (!iso) return '--';
  const d = new Date(iso);
  return (
    d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) +
    ' • ' +
    d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
  );
};

const TX_STATUS_META = {
  PENDING: { label: 'Chờ thanh toán (PENDING)', badge: 'bg-amber-100 text-amber-800 border-amber-300' },
  SUCCESS: { label: 'Thành công (SUCCESS)', badge: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
  FAILED: { label: 'Thất bại / Lỗi (FAILED)', badge: 'bg-rose-100 text-rose-800 border-rose-300' },
  REFUNDED: { label: 'Đã hoàn tiền (REFUNDED)', badge: 'bg-purple-100 text-purple-800 border-purple-300' },
};

const RECON_META = {
  UNRECONCILED: { label: 'Chưa đối soát', badge: 'bg-stone-100 text-stone-700' },
  MATCHED: { label: 'Khớp số tiền', badge: 'bg-emerald-50 text-emerald-800 border border-emerald-200' },
  UNDERPAID: { label: 'Sai số tiền (Thiếu)', badge: 'bg-rose-100 text-rose-900 font-bold' },
  OVERPAID: { label: 'Sai số tiền (Chuyển dư)', badge: 'bg-orange-100 text-orange-900 font-bold' },
  UNMATCHED: { label: 'Không khớp mã đơn', badge: 'bg-rose-100 text-rose-900 font-bold' },
};

export default function PaymentManagementPage() {
  const [activeTab, setActiveTab] = useState('TRANSACTIONS'); // 'TRANSACTIONS' | 'WEBHOOK_LOGS'
  const [transactions, setTransactions] = useState([]);
  const [webhookLogs, setWebhookLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  // Bộ lọc tìm kiếm
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [reconFilter, setReconFilter] = useState('ALL');

  // Modal chi tiết thanh toán
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [detailData, setDetailData] = useState(null);

  // Modal quy trình hoàn tiền / điều chỉnh có kiểm soát
  const [adjustModalOpen, setAdjustModalOpen] = useState(false);
  const [selectedTx, setSelectedTx] = useState(null);
  const [adjustForm, setAdjustForm] = useState({
    actionType: 'REFUND',
    adjustmentAmount: 0,
    reason: '',
  });

  // Công cụ mô phỏng Webhook SePay / PayOS để kiểm thử đối soát & chống trùng
  const [simForm, setSimForm] = useState({
    provider: 'SEPAY',
    transactionCode: 'FT26327' + Math.floor(10000 + Math.random() * 90000),
    orderCode: '',
    amount: 0,
    secret: 'FLOWERCORNER_PAYMENT_WEBHOOK_2026',
  });

  const fetchPaymentData = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (keyword.trim()) params.keyword = keyword.trim();
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (reconFilter !== 'ALL') params.reconciliation = reconFilter;

      const [txRes, logRes] = await Promise.all([
        axiosClient.get('/admin/payments', { params }),
        axiosClient.get('/admin/payments/webhook-logs'),
      ]);
      setTransactions(Array.isArray(txRes.data) ? txRes.data : []);
      setWebhookLogs(Array.isArray(logRes.data) ? logRes.data : []);
    } catch (err) {
      console.error('Lỗi tải dữ liệu thanh toán:', err);
    } finally {
      setLoading(false);
    }
  }, [keyword, statusFilter, reconFilter]);

  useEffect(() => {
    fetchPaymentData();
  }, [fetchPaymentData]);

  // Xem chi tiết giao dịch + webhook + lịch sử điều chỉnh
  const handleOpenDetail = async (id) => {
    try {
      const res = await axiosClient.get(`/admin/payments/${id}`);
      setDetailData(res.data);
      setDetailModalOpen(true);
    } catch (err) {
      alert(err.response?.data?.message || 'Không thể tải chi tiết giao dịch.');
    }
  };

  // Mở modal quy trình hoàn tiền / điều chỉnh có kiểm soát
  const openAdjustModal = (tx) => {
    setSelectedTx(tx);
    const defaultAction = tx.status === 'SUCCESS' ? 'REFUND' : 'RECONCILE_CONFIRM';
    setAdjustForm({
      actionType: defaultAction,
      adjustmentAmount: tx.status === 'SUCCESS' ? tx.paidAmount : tx.expectedAmount,
      reason: '',
    });
    setAdjustModalOpen(true);
  };

  const handleAdjustSubmit = async (e) => {
    e.preventDefault();
    if (!selectedTx) return;
    try {
      await axiosClient.post(`/admin/payments/${selectedTx.id}/adjust`, {
        ...adjustForm,
        adjustmentAmount: Number(adjustForm.adjustmentAmount || 0),
      });
      setAdjustModalOpen(false);
      await fetchPaymentData();
    } catch (err) {
      alert(err.response?.data?.message || 'Không thể thực hiện quy trình điều chỉnh.');
    }
  };

  // Xuất CSV đối soát
  const handleExportCsv = async () => {
    try {
      const params = {};
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (reconFilter !== 'ALL') params.reconciliation = reconFilter;

      const res = await axiosClient.get('/admin/payments/export-csv', {
        params,
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `doi-soat-thanh-toan-${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      alert('Không thể xuất file đối soát.');
    }
  };

  // Gửi Webhook SePay / PayOS mô phỏng
  const handleSimulateWebhook = async (e) => {
    e.preventDefault();
    try {
      const res = await axiosClient.post(
        '/public/payments/webhook/sepay-payos',
        {
          provider: simForm.provider,
          transactionCode: simForm.transactionCode,
          orderCode: simForm.orderCode,
          transferContent: `Thanh toan don hoa ${simForm.orderCode}`,
          amount: Number(simForm.amount),
          bankAccountNo: '0905123456',
          status: 'PAID',
        },
        {
          headers: { 'X-Webhook-Signature': simForm.secret },
        }
      );
      alert(
        `Webhook ${simForm.provider} xử lý xong!\nTrạng thái: ${res.data.status} | Đối soát: ${res.data.reconciliationStatus}`
      );
      await fetchPaymentData();
    } catch (err) {
      alert(err.response?.data?.message || 'Webhook bị từ chối hoặc gặp lỗi.');
      await fetchPaymentData();
    }
  };

  // Tính KPI
  const successTotal = transactions
    .filter((t) => t.status === 'SUCCESS')
    .reduce((sum, t) => sum + Number(t.paidAmount || 0), 0);
  const pendingCount = transactions.filter((t) => t.status === 'PENDING').length;
  const anomalyCount = transactions.filter(
    (t) =>
      t.status === 'FAILED' ||
      t.reconciliationStatus === 'UNDERPAID' ||
      t.reconciliationStatus === 'OVERPAID' ||
      t.reconciliationStatus === 'UNMATCHED'
  ).length;
  const refundedTotal = transactions
    .filter((t) => t.status === 'REFUNDED')
    .reduce((sum, t) => sum + Number(t.refundedAmount || 0), 0);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div>
          <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#47452a]">
            Payment Management – Quản lý thanh toán & Đối soát
          </h1>
          <p className="text-xs text-[#6e6b4b] mt-1">
            Đối soát tự động SePay / PayOS Webhook • Xác thực chữ ký, chống xử lý trùng & kiểm soát quy trình hoàn tiền
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-[#efe7da] p-1 rounded-xl border border-[#dcd2c0] text-xs font-semibold">
            <button
              onClick={() => setActiveTab('TRANSACTIONS')}
              className={`px-3.5 py-1.5 rounded-lg cursor-pointer transition flex items-center gap-1.5 ${
                activeTab === 'TRANSACTIONS' ? 'bg-[#585535] text-white' : 'text-[#555236]'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" /> Giao dịch ({transactions.length})
            </button>
            <button
              onClick={() => setActiveTab('WEBHOOK_LOGS')}
              className={`px-3.5 py-1.5 rounded-lg cursor-pointer transition flex items-center gap-1.5 ${
                activeTab === 'WEBHOOK_LOGS' ? 'bg-[#585535] text-white' : 'text-[#555236]'
              }`}
            >
              <Webhook className="w-3.5 h-3.5" /> Nhật ký Webhook ({webhookLogs.length})
            </button>
          </div>
        </div>
      </div>

      {/* 4 KPI Tổng quan */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-4">
          <div className="text-xs font-semibold text-[#6e6b4b]">Đã thanh toán thành công</div>
          <div className="text-2xl font-bold text-emerald-800 mt-1">{formatCurrency(successTotal)}</div>
          <div className="text-[11px] text-[#7a7656] mt-1">Các khoản thu đã xác nhận SUCCESS</div>
        </div>

        <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-4">
          <div className="text-xs font-semibold text-[#6e6b4b]">Đang chờ thanh toán</div>
          <div className="text-2xl font-bold text-amber-800 mt-1">{pendingCount} giao dịch</div>
          <div className="text-[11px] text-[#7a7656] mt-1">Đơn QR / COD chưa hoàn tất thu tiền</div>
        </div>

        <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-4">
          <div className="text-xs font-semibold text-[#6e6b4b]">Giao dịch lỗi / Sai số tiền</div>
          <div className="text-2xl font-bold text-rose-700 mt-1">{anomalyCount} cảnh báo</div>
          <div className="text-[11px] text-[#7a7656] mt-1">Thiếu tiền, chuyển dư hoặc lệch mã đơn</div>
        </div>

        <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-4">
          <div className="text-xs font-semibold text-[#6e6b4b]">Tổng tiền đã hoàn trả</div>
          <div className="text-2xl font-bold text-purple-800 mt-1">{formatCurrency(refundedTotal)}</div>
          <div className="text-[11px] text-[#7a7656] mt-1">Qua quy trình hoàn tiền có kiểm soát</div>
        </div>
      </div>

      {activeTab === 'TRANSACTIONS' ? (
        <>
          {/* Thanh tìm kiếm & xuất đối soát */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-[#f8f3eb] p-4 rounded-2xl border border-[#e3dacb]">
            <div className="relative md:col-span-4">
              <Search className="w-4 h-4 text-[#8a8668] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm mã đơn, mã giao dịch, khách hàng..."
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="md:col-span-2 px-3 py-2 text-xs bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
            >
              <option value="ALL">Mọi trạng thái</option>
              <option value="PENDING">PENDING (Chờ)</option>
              <option value="SUCCESS">SUCCESS (Thành công)</option>
              <option value="FAILED">FAILED (Lỗi)</option>
              <option value="REFUNDED">REFUNDED (Đã hoàn)</option>
            </select>

            <select
              value={reconFilter}
              onChange={(e) => setReconFilter(e.target.value)}
              className="md:col-span-3 px-3 py-2 text-xs bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
            >
              <option value="ALL">Mọi kết quả đối soát</option>
              <option value="ANOMALY">Cảnh báo lỗi / Sai số tiền</option>
              <option value="MATCHED">Khớp số tiền (MATCHED)</option>
              <option value="UNDERPAID">Thiếu tiền (UNDERPAID)</option>
              <option value="OVERPAID">Chuyển dư tiền (OVERPAID)</option>
              <option value="UNMATCHED">Không khớp mã đơn</option>
            </select>

            <div className="md:col-span-3 flex gap-2">
              <button
                onClick={fetchPaymentData}
                className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#fcfaf6] border border-[#dcd2c0] text-xs font-semibold text-[#585535] cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Làm mới
              </button>
              <button
                onClick={handleExportCsv}
                className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#585535] text-white text-xs font-bold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Xuất CSV
              </button>
            </div>
          </div>

          {/* Bảng danh sách giao dịch */}
          <div className="bg-[#f8f3eb] rounded-2xl border border-[#e3dacb] overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#efe7da] border-b border-[#dcd2c0] text-xs font-bold text-[#47452a] uppercase">
                  <th className="py-3 px-4">Mã giao dịch & Mã đơn</th>
                  <th className="py-3 px-4">Cổng / Phương thức</th>
                  <th className="py-3 px-4">Số tiền & Chênh lệch</th>
                  <th className="py-3 px-4">Trạng thái & Đối soát</th>
                  <th className="py-3 px-4">Thời gian</th>
                  <th className="py-3 px-4 text-right">Kiểm soát</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e3dacb] text-xs bg-[#fcfaf6]">
                {transactions.map((tx) => {
                  const stMeta = TX_STATUS_META[tx.status] || TX_STATUS_META.PENDING;
                  const rcMeta = RECON_META[tx.reconciliationStatus] || RECON_META.UNRECONCILED;
                  const diff = Number(tx.discrepancyAmount || 0);

                  return (
                    <tr key={tx.id} className="hover:bg-[#f8f3eb] align-top">
                      <td className="py-3.5 px-4 space-y-1">
                        <div className="font-mono font-bold text-[#3b3922]">{tx.transactionCode}</div>
                        <div className="font-mono text-[11px] font-bold text-[#585535]">
                          Đơn: #{tx.orderCode}
                        </div>
                        <div className="text-[11px] text-[#6e6b4b]">
                          {tx.customerName} • {tx.customerPhone}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 space-y-1">
                        <span className="px-2 py-0.5 rounded bg-[#efe7da] font-bold text-[#3b3922]">
                          {tx.gateway}
                        </span>
                        <div className="text-[11px] text-[#6e6b4b]">{tx.paymentMethod}</div>
                      </td>

                      <td className="py-3.5 px-4 space-y-1">
                        <div className="text-[#555236]">
                          Cần thu: <strong>{formatCurrency(tx.expectedAmount)}</strong>
                        </div>
                        <div className="font-bold text-[#3b3922]">
                          Thực nhận: {formatCurrency(tx.paidAmount)}
                        </div>
                        {tx.status !== 'PENDING' && diff !== 0 && (
                          <div className="text-[11px] font-bold text-rose-700">
                            Lệch: {diff > 0 ? `+${formatCurrency(diff)}` : formatCurrency(diff)}
                          </div>
                        )}
                        {Number(tx.refundedAmount) > 0 && (
                          <div className="text-[11px] font-semibold text-purple-800">
                            Đã hoàn: {formatCurrency(tx.refundedAmount)}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 space-y-1.5">
                        <div>
                          <span className={`inline-flex px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${stMeta.badge}`}>
                            {stMeta.label}
                          </span>
                        </div>
                        <div>
                          <span className={`inline-flex px-2 py-0.5 rounded text-[11px] ${rcMeta.badge}`}>
                            {rcMeta.label}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-[11px] text-[#6e6b4b]">
                        {formatDateTime(tx.paidAt || tx.createdAt)}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenDetail(tx.id)}
                            title="Xem chi tiết & Webhook"
                            className="p-2 rounded-xl bg-[#efe7da] hover:bg-[#e3d8c3] text-[#3b3922] cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => openAdjustModal(tx)}
                            className="px-2.5 py-1.5 rounded-xl bg-[#585535] hover:bg-[#464429] text-white font-semibold cursor-pointer"
                          >
                            {tx.status === 'SUCCESS' ? 'Hoàn tiền' : 'Đối soát'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {transactions.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-[#7a7656]">
                      Không tìm thấy giao dịch thanh toán nào phù hợp.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Hộp mô phỏng Webhook SePay / PayOS để kiểm thử đối soát tự động & chống trùng */}
          <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-4 space-y-3 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-[#3b3922]">
              <Webhook className="w-4 h-4 text-[#585535]" />
              <span>Mô phỏng Webhook SePay / PayOS (Kiểm thử đối soát tự động, xác thực chữ ký & chống trùng)</span>
            </div>
            <form onSubmit={handleSimulateWebhook} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <select
                value={simForm.provider}
                onChange={(e) => setSimForm({ ...simForm, provider: e.target.value })}
                className="sm:col-span-2 px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl font-bold"
              >
                <option value="SEPAY">SePay Webhook</option>
                <option value="PAYOS">PayOS Webhook</option>
              </select>
              <input
                required
                type="text"
                value={simForm.transactionCode}
                onChange={(e) => setSimForm({ ...simForm, transactionCode: e.target.value })}
                placeholder="Mã GD ngân hàng (duy nhất)"
                className="sm:col-span-3 px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl font-mono"
              />
              <input
                required
                type="text"
                value={simForm.orderCode}
                onChange={(e) => setSimForm({ ...simForm, orderCode: e.target.value.toUpperCase() })}
                placeholder="Mã đơn (VD: FC...)"
                className="sm:col-span-2 px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl font-mono uppercase"
              />
              <input
                required
                type="number"
                min="0"
                value={simForm.amount}
                onChange={(e) => setSimForm({ ...simForm, amount: e.target.value })}
                placeholder="Số tiền chuyển (VNĐ)"
                className="sm:col-span-2 px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl font-bold"
              />
              <button
                type="submit"
                className="sm:col-span-3 py-2 rounded-xl bg-[#585535] text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" /> Gửi Webhook đối soát
              </button>
            </form>
          </div>
        </>
      ) : (
        /* ==================== TAB 2: NHẬT KÝ WEBHOOK SEPAY / PAYOS ==================== */
        <div className="bg-[#f8f3eb] rounded-2xl border border-[#e3dacb] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#efe7da] border-b border-[#dcd2c0] text-xs font-bold text-[#47452a] uppercase">
                <th className="py-3 px-4">Thời gian nhận</th>
                <th className="py-3 px-4">Cổng</th>
                <th className="py-3 px-4">Mã GD / Mã đơn</th>
                <th className="py-3 px-4">Số tiền</th>
                <th className="py-3 px-4">Kết quả xử lý & Bảo mật</th>
                <th className="py-3 px-4">Ghi chú</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e3dacb] text-xs bg-[#fcfaf6]">
              {webhookLogs.map((log) => (
                <tr key={log.id} className="hover:bg-[#f8f3eb]">
                  <td className="py-3 px-4 text-[11px] text-[#6e6b4b]">{formatDateTime(log.receivedAt)}</td>
                  <td className="py-3 px-4 font-bold">{log.provider}</td>
                  <td className="py-3 px-4 font-mono">
                    <div>{log.transactionCode || '--'}</div>
                    <div className="text-[11px] text-[#585535]">Đơn: {log.extractedOrderCode || '--'}</div>
                  </td>
                  <td className="py-3 px-4 font-bold">{formatCurrency(log.receivedAmount)}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded font-bold text-[11px] ${
                        log.processStatus === 'PROCESSED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : log.processStatus === 'DUPLICATE_IGNORED'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {log.processStatus}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-[#555236]">{log.message}</td>
                </tr>
              ))}
              {webhookLogs.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#7a7656]">
                    Chưa có log webhook nào được ghi nhận.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ==================== MODAL CHI TIẾT THANH TOÁN ==================== */}
      {detailModalOpen && detailData && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-[#f8f3eb] border border-[#dcd2c0] rounded-2xl max-w-2xl w-full max-h-[88vh] overflow-y-auto p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b border-[#e3dacb] pb-3">
              <h2 className="font-serif-editorial text-xl font-bold text-[#3b3922]">
                Chi tiết giao dịch {detailData.transaction.transactionCode}
              </h2>
              <button
                onClick={() => setDetailModalOpen(false)}
                className="p-1.5 rounded-lg bg-[#efe7da] text-[#47452a] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 bg-[#fcfaf6] p-4 rounded-xl border border-[#e3dacb]">
              <div>Mã đơn hàng: <strong>#{detailData.transaction.orderCode}</strong></div>
              <div>Cổng thanh toán: <strong>{detailData.transaction.gateway}</strong></div>
              <div>Số tiền cần thu: <strong>{formatCurrency(detailData.transaction.expectedAmount)}</strong></div>
              <div>Số tiền thực nhận: <strong>{formatCurrency(detailData.transaction.paidAmount)}</strong></div>
              <div>Trạng thái: <strong>{detailData.transaction.status}</strong></div>
              <div>Kết quả đối soát: <strong>{detailData.transaction.reconciliationStatus}</strong></div>
            </div>

            <div className="space-y-2">
              <div className="font-bold text-[#47452a]">Lịch sử Hoàn tiền / Điều chỉnh có kiểm soát:</div>
              {(detailData.adjustmentLogs || []).map((a) => (
                <div key={a.id} className="bg-[#fcfaf6] border border-[#e3dacb] rounded-xl p-3">
                  <div className="font-bold text-[#3b3922]">
                    [{a.actionType}] {a.previousStatus} → {a.newStatus} ({formatCurrency(a.adjustmentAmount)})
                  </div>
                  <div className="text-[#555236] mt-0.5">Lý do: {a.reason}</div>
                  <div className="text-[11px] text-[#6e6b4b] mt-0.5">
                    Bởi: {a.performedBy} • {formatDateTime(a.createdAt)}
                  </div>
                </div>
              ))}
              {(!detailData.adjustmentLogs || detailData.adjustmentLogs.length === 0) && (
                <div className="text-[#7a7656]">Chưa có điều chỉnh thủ công nào trên giao dịch này.</div>
              )}
            </div>

            <div className="space-y-2">
              <div className="font-bold text-[#47452a]">Payload Webhook liên quan:</div>
              {(detailData.webhookLogs || []).map((w) => (
                <div key={w.id} className="bg-[#fcfaf6] border border-[#e3dacb] rounded-xl p-3 space-y-1">
                  <div className="font-bold">{w.provider} • {w.processStatus} • {formatDateTime(w.receivedAt)}</div>
                  <div className="text-[#555236]">{w.message}</div>
                  {w.rawPayload && (
                    <pre className="bg-[#efe7da] p-2 rounded text-[10.5px] overflow-x-auto">
                      {w.rawPayload}
                    </pre>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL QUY TRÌNH HOÀN TIỀN / ĐIỀU CHỈNH CÓ KIỂM SOÁT ==================== */}
      {adjustModalOpen && selectedTx && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleAdjustSubmit}
            className="bg-[#f8f3eb] border border-[#dcd2c0] rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#e3dacb] pb-3">
              <h2 className="font-serif-editorial text-xl font-bold text-[#3b3922]">
                Quy trình kiểm soát giao dịch #{selectedTx.orderCode}
              </h2>
              <button
                type="button"
                onClick={() => setAdjustModalOpen(false)}
                className="p-1.5 rounded-lg bg-[#efe7da] text-[#47452a] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-amber-900 flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Hệ thống khóa chức năng sửa trực tiếp giao dịch đã xác nhận. Mọi thao tác hoàn tiền hoặc xác nhận đối soát bổ sung đều được lưu vết kiểm toán.
              </span>
            </div>

            <div>
              <label className="block font-bold text-[#47452a] mb-1">Nghiệp vụ kiểm soát</label>
              <select
                value={adjustForm.actionType}
                onChange={(e) => setAdjustForm({ ...adjustForm, actionType: e.target.value })}
                className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl font-bold"
              >
                {selectedTx.status === 'SUCCESS' ? (
                  <option value="REFUND">Hoàn tiền cho khách hàng (REFUND)</option>
                ) : (
                  <>
                    <option value="RECONCILE_CONFIRM">Xác nhận đã thu đủ tiền & Khớp đối soát</option>
                    <option value="MARK_FAILED">Đánh dấu giao dịch thất bại (FAILED)</option>
                  </>
                )}
              </select>
            </div>

            <div>
              <label className="block font-bold text-[#47452a] mb-1">Số tiền xử lý (VNĐ)</label>
              <input
                required
                type="number"
                min="0"
                value={adjustForm.adjustmentAmount}
                onChange={(e) => setAdjustForm({ ...adjustForm, adjustmentAmount: e.target.value })}
                className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl font-bold"
              />
            </div>

            <div>
              <label className="block font-bold text-[#47452a] mb-1">Lý do & Chứng từ đối soát (Bắt buộc) *</label>
              <textarea
                required
                rows={3}
                value={adjustForm.reason}
                onChange={(e) => setAdjustForm({ ...adjustForm, reason: e.target.value })}
                placeholder="Ghi rõ lý do hoàn tiền / mã giao dịch thu bù tiền mặt..."
                className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAdjustModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#efe7da] text-[#47452a] font-semibold cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#585535] text-white font-bold cursor-pointer"
              >
                Xác nhận & Lưu nhật ký
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}