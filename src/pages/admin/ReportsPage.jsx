import { useState, useEffect, useCallback } from 'react';
import axiosClient from '../../api/axiosClient';
import {
  BarChart3,
  FileSpreadsheet,
  FileText,
  TrendingUp,
  TrendingDown,
  Calendar,
  ShoppingBag,
  Users,
  Flower2,
  Plus,
  Trash2,
  Eye,
  ShieldCheck,
  X,
} from 'lucide-react';

const formatCurrency = (val) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(val || 0));

const formatCompact = (val) => {
  const n = Number(val || 0);
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}tr`;
  if (Math.abs(n) >= 1_000) return `${Math.round(n / 1_000)}k`;
  return `${n}đ`;
};

const toIsoDate = (d) => d.toISOString().slice(0, 10);

export default function ReportsPage() {
  const today = new Date();
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(today.getDate() - 29);

  const [startDate, setStartDate] = useState(toIsoDate(thirtyDaysAgo));
  const [endDate, setEndDate] = useState(toIsoDate(today));
  const [groupBy, setGroupBy] = useState('DAILY'); // 'DAILY' | 'MONTHLY'
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);

  // Modal xem chi tiết đơn hàng liên quan (Drill-down)
  const [drilldownModal, setDrilldownModal] = useState({ open: false, title: '', orders: [] });

  // Form thêm chi phí nguyên liệu
  const [expenseForm, setExpenseForm] = useState({
    expenseDate: toIsoDate(today),
    categoryName: 'Hoa tươi & Lá phụ',
    description: '',
    amount: '',
  });

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get('/admin/reports/summary', {
        params: { startDate, endDate, groupBy },
      });
      setReport(res.data);
    } catch (err) {
      console.error('Lỗi tải báo cáo thống kê:', err);
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, groupBy]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  // Chọn nhanh khoảng thời gian
  const applyPreset = (preset) => {
    const now = new Date();
    if (preset === 'TODAY') {
      setStartDate(toIsoDate(now));
      setEndDate(toIsoDate(now));
      setGroupBy('DAILY');
    } else if (preset === '7D') {
      const s = new Date();
      s.setDate(now.getDate() - 6);
      setStartDate(toIsoDate(s));
      setEndDate(toIsoDate(now));
      setGroupBy('DAILY');
    } else if (preset === 'THIS_MONTH') {
      const s = new Date(now.getFullYear(), now.getMonth(), 1);
      setStartDate(toIsoDate(s));
      setEndDate(toIsoDate(now));
      setGroupBy('DAILY');
    } else if (preset === 'LAST_MONTH') {
      const s = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const e = new Date(now.getFullYear(), now.getMonth(), 0);
      setStartDate(toIsoDate(s));
      setEndDate(toIsoDate(e));
      setGroupBy('DAILY');
    } else if (preset === 'YEAR_MONTHLY') {
      const s = new Date(now.getFullYear(), 0, 1);
      setStartDate(toIsoDate(s));
      setEndDate(toIsoDate(now));
      setGroupBy('MONTHLY');
    }
  };

  // Xuất Excel / PDF chỉ với 1 thao tác
  const handleExport = async (type) => {
    try {
      const endpoint = type === 'EXCEL' ? '/admin/reports/export/excel' : '/admin/reports/export/pdf';
      const filename =
        type === 'EXCEL'
          ? `bao-cao-tai-chinh-${startDate}-den-${endDate}.xlsx`
          : `bao-cao-tai-chinh-${startDate}-den-${endDate}.pdf`;

      const res = await axiosClient.get(endpoint, {
        params: { startDate, endDate, groupBy },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      await fetchReport(); // Cập nhật nhật ký xuất báo cáo
    } catch {
      alert('Không thể xuất báo cáo tài chính.');
    }
  };

  // Ghi nhận phiếu chi nguyên liệu
  const handleAddExpense = async (e) => {
    e.preventDefault();
    try {
      await axiosClient.post('/admin/reports/expenses', {
        ...expenseForm,
        amount: Number(expenseForm.amount),
      });
      setExpenseForm({ ...expenseForm, description: '', amount: '' });
      await fetchReport();
    } catch (err) {
      alert(err.response?.data?.message || 'Không thể lưu chi phí nguyên liệu.');
    }
  };

  const handleDeleteExpense = async (id) => {
    if (!window.confirm('Xóa khoản chi phí nguyên liệu này?')) return;
    await axiosClient.delete(`/admin/reports/expenses/${id}`);
    await fetchReport();
  };

  // Mở modal chi tiết đơn hàng theo điều kiện lọc
  const openOrdersDrilldown = (title, filterFn) => {
    const list = (report?.periodOrders || []).filter(filterFn);
    setDrilldownModal({ open: true, title, orders: list });
  };

  const fin = report?.financial || {};
  const ops = report?.operations || {};
  const cust = report?.customers || {};
  const series = report?.timeSeries || [];

  const maxChartVal = Math.max(
    1,
    ...series.map((s) => Math.max(Number(s.grossRevenue || 0), Number(s.netRevenue || 0)))
  );

  const renderGrowthBadge = (pct) => {
    const val = Number(pct || 0);
    const positive = val >= 0;
    return (
      <span
        className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-bold ${
          positive ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
        }`}
      >
        {positive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
        {positive ? `+${val}%` : `${val}%`}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & Nút xuất Excel/PDF 1-click */}
      <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div>
          <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#47452a]">
            Reports – Báo cáo & Thống kê Kinh doanh
          </h1>
          <p className="text-xs text-[#6e6b4b] mt-1">
            Phân tách doanh thu gộp, tiền thực nhận, doanh thu thuần & lợi nhuận • So sánh giai đoạn & kiểm toán xuất báo cáo
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => handleExport('EXCEL')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold shadow-xs cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" /> Xuất Excel
          </button>
          <button
            onClick={() => handleExport('PDF')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#585535] hover:bg-[#464429] text-white text-xs font-bold shadow-xs cursor-pointer"
          >
            <FileText className="w-4 h-4" /> Xuất PDF
          </button>
        </div>
      </div>

      {/* Bộ lọc thời gian & So sánh giai đoạn */}
      <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-bold text-[#47452a] mr-1 inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> Chọn nhanh:
            </span>
            {[
              { id: 'TODAY', label: 'Hôm nay' },
              { id: '7D', label: '7 ngày qua' },
              { id: 'THIS_MONTH', label: 'Tháng này' },
              { id: 'LAST_MONTH', label: 'Tháng trước' },
              { id: 'YEAR_MONTHLY', label: 'Cả năm (Theo tháng)' },
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => applyPreset(p.id)}
                className="px-3 py-1.5 rounded-lg bg-[#efe7da] hover:bg-[#e2d7c3] text-[#3b3922] font-semibold cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-3 py-1.5 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl font-semibold"
            />
            <span className="text-[#6e6b4b]">đến</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-3 py-1.5 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl font-semibold"
            />
            <select
              value={groupBy}
              onChange={(e) => setGroupBy(e.target.value)}
              className="px-3 py-1.5 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl font-bold text-[#3b3922]"
            >
              <option value="DAILY">Nhóm theo Ngày</option>
              <option value="MONTHLY">Nhóm theo Tháng</option>
            </select>
          </div>
        </div>

        {report && (
          <div className="text-[11px] text-[#6e6b4b] flex items-center gap-1.5 pt-1 border-t border-[#e3dacb]">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
            <span>
              Đang so sánh tăng trưởng giai đoạn <strong>{report.startDate} → {report.endDate}</strong> với kỳ liền kề{' '}
              <strong>{report.prevStartDate} → {report.prevEndDate}</strong>.
            </span>
          </div>
        )}
      </div>

      {/* 4 THẺ PHÂN TÁCH CHỈ SỐ TÀI CHÍNH CỐT LÕI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#6e6b4b]">1. Doanh thu gộp (Gross)</span>
            {renderGrowthBadge(fin.grossRevenueGrowthPct)}
          </div>
          <div className="text-2xl font-bold text-[#3b3922]">{formatCurrency(fin.grossRevenue)}</div>
          <div className="text-[11px] text-[#7a7656]">Tổng giá trị đơn + phí giao trước giảm giá</div>
        </div>

        <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#6e6b4b]">2. Tiền thực nhận (Cash)</span>
            {renderGrowthBadge(fin.actualCollectedGrowthPct)}
          </div>
          <div className="text-2xl font-bold text-sky-900">{formatCurrency(fin.actualCollected)}</div>
          <div className="text-[11px] text-[#7a7656]">Tiền đã thu thực tế qua VietQR / SePay / COD</div>
        </div>

        <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#6e6b4b]">3. Doanh thu thuần (Net)</span>
            {renderGrowthBadge(fin.netRevenueGrowthPct)}
          </div>
          <div className="text-2xl font-bold text-[#585535]">{formatCurrency(fin.netRevenue)}</div>
          <div className="text-[11px] text-[#7a7656]">Doanh thu gộp trừ Giảm giá & Hoàn tiền</div>
        </div>

        <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#6e6b4b]">4. Lợi nhuận ròng (Profit)</span>
            {renderGrowthBadge(fin.netProfitGrowthPct)}
          </div>
          <div className={`text-2xl font-bold ${Number(fin.netProfit) >= 0 ? 'text-emerald-800' : 'text-rose-700'}`}>
            {formatCurrency(fin.netProfit)}
          </div>
          <div className="text-[11px] text-[#7a7656]">
            Biên lợi nhuận: <strong>{fin.profitMarginPercent || 0}%</strong> (Sau giá vốn & phí giao)
          </div>
        </div>
      </div>

      {/* VẬN HÀNH ĐƠN HÀNG & PHÂN KHÚC KHÁCH HÀNG */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Khối Vận hành đơn hàng */}
        <div className="lg:col-span-6 bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-editorial text-lg font-bold text-[#3b3922] flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-[#585535]" /> Hiệu quả vận hành đơn hàng
            </h2>
            <button
              onClick={() => openOrdersDrilldown('Tất cả đơn hàng trong kỳ báo cáo', () => true)}
              className="text-xs font-bold text-[#585535] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" /> Xem chi tiết ({ops.totalOrders || 0})
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div
              onClick={() => openOrdersDrilldown('Đơn hàng thành công', (o) => o.status === 'COMPLETED' || o.status === 'DELIVERED' || o.paymentStatus === 'PAID')}
              className="bg-[#fcfaf6] border border-[#e3dacb] rounded-xl p-3 cursor-pointer hover:border-[#585535]"
            >
              <div className="text-[#6e6b4b]">Đơn thành công</div>
              <div className="text-xl font-bold text-emerald-800 mt-1">{ops.successOrders || 0}</div>
              <div className="mt-1">{renderGrowthBadge(fin.successOrdersGrowthPct)}</div>
            </div>

            <div
              onClick={() => openOrdersDrilldown('Đơn hàng đã hủy', (o) => o.status === 'CANCELLED')}
              className="bg-[#fcfaf6] border border-[#e3dacb] rounded-xl p-3 cursor-pointer hover:border-rose-500"
            >
              <div className="text-[#6e6b4b]">Đơn đã hủy</div>
              <div className="text-xl font-bold text-rose-700 mt-1">{ops.cancelledOrders || 0}</div>
              <div className="text-[11px] text-[#7a7656] mt-1">Tỷ lệ hủy: {ops.cancellationRatePercent || 0}%</div>
            </div>

            <div className="bg-[#fcfaf6] border border-[#e3dacb] rounded-xl p-3">
              <div className="text-[#6e6b4b]">Đang xử lý</div>
              <div className="text-xl font-bold text-amber-800 mt-1">{ops.inProgressOrders || 0}</div>
              <div className="text-[11px] text-[#7a7656] mt-1">Chờ cắm / Đang giao</div>
            </div>

            <div className="bg-[#fcfaf6] border border-[#e3dacb] rounded-xl p-3">
              <div className="text-[#6e6b4b]">Hoàn thành đúng giờ</div>
              <div className="text-xl font-bold text-[#585535] mt-1">{ops.onTimeDeliveryRatePercent || 0}%</div>
              <div className="text-[11px] text-[#7a7656] mt-1">Đạt cam kết giờ giao</div>
            </div>
          </div>
        </div>

        {/* Khối Phân khúc Khách hàng */}
        <div className="lg:col-span-6 bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-editorial text-lg font-bold text-[#3b3922] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#585535]" /> Phân khúc khách hàng trong kỳ
            </h2>
            <span className="text-xs font-semibold text-[#6e6b4b]">
              Tổng: {cust.totalActiveCustomers || 0} khách đặt hàng
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="bg-[#fcfaf6] border border-[#e3dacb] rounded-xl p-3">
              <div className="text-[#6e6b4b]">Khách hàng mới</div>
              <div className="text-xl font-bold text-sky-800 mt-1">{cust.newCustomers || 0}</div>
              <div className="text-[11px] text-[#7a7656] mt-1">Đặt đơn đầu tiên</div>
            </div>

            <div className="bg-[#fcfaf6] border border-[#e3dacb] rounded-xl p-3">
              <div className="text-[#6e6b4b]">Khách quay lại</div>
              <div className="text-xl font-bold text-emerald-800 mt-1">{cust.returningCustomers || 0}</div>
              <div className="text-[11px] text-[#7a7656] mt-1">Mua lặp lại nhiều lần</div>
            </div>

            <div className="bg-[#fcfaf6] border border-[#e3dacb] rounded-xl p-3">
              <div className="text-[#6e6b4b]">Khách hàng VIP</div>
              <div className="text-xl font-bold text-amber-800 mt-1">{cust.vipCustomers || 0}</div>
              <div className="text-[11px] text-[#7a7656] mt-1">Tích lũy ≥ 3tr hoặc ≥ 3 đơn</div>
            </div>
          </div>
        </div>
      </div>

      {/* BIỂU ĐỒ DOANH THU & LỢI NHUẬN THEO NGÀY / THÁNG */}
      <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif-editorial text-lg font-bold text-[#3b3922] flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#585535]" />
            Biểu đồ Doanh thu gộp, Doanh thu thuần & Lợi nhuận ({groupBy === 'MONTHLY' ? 'Theo Tháng' : 'Theo Ngày'})
          </h2>
          <div className="flex items-center gap-4 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-[#d5c8b0]" /> Doanh thu gộp
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-[#585535]" /> Doanh thu thuần
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-emerald-600" /> Lợi nhuận
            </span>
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-[#6e6b4b]">Đang tổng hợp dữ liệu báo cáo...</div>
        ) : (
          <div className="overflow-x-auto pb-2">
            <div className="min-w-[640px] h-56 flex items-end gap-2 pt-6 px-2 bg-[#fcfaf6] rounded-xl border border-[#e3dacb]">
              {series.map((pt) => {
                const grossPct = Math.round((Number(pt.grossRevenue || 0) / maxChartVal) * 100);
                const netPct = Math.round((Number(pt.netRevenue || 0) / maxChartVal) * 100);
                const profitPct = Math.max(0, Math.round((Number(pt.netProfit || 0) / maxChartVal) * 100));

                return (
                  <div
                    key={pt.periodKey}
                    onClick={() =>
                      openOrdersDrilldown(`Đơn hàng thuộc mốc ${pt.label}`, (o) =>
                        (o.createdAt || '').startsWith(pt.periodKey)
                      )
                    }
                    title={`${pt.label}: Gộp ${formatCurrency(pt.grossRevenue)} | Thuần ${formatCurrency(pt.netRevenue)} | Lợi nhuận ${formatCurrency(pt.netProfit)} (Bấm để xem đơn)`}
                    className="flex-1 min-w-[34px] flex flex-col items-center gap-1.5 cursor-pointer group"
                  >
                    <span className="text-[9.5px] font-bold text-[#555236] opacity-80 group-hover:opacity-100">
                      {Number(pt.netRevenue) > 0 ? formatCompact(pt.netRevenue) : ''}
                    </span>
                    <div className="w-full h-36 flex items-end justify-center gap-0.5 px-0.5">
                      <div
                        style={{ height: `${Math.max(grossPct, Number(pt.grossRevenue) > 0 ? 6 : 2)}%` }}
                        className="w-2.5 rounded-t bg-[#d5c8b0] transition-all"
                      />
                      <div
                        style={{ height: `${Math.max(netPct, Number(pt.netRevenue) > 0 ? 6 : 2)}%` }}
                        className="w-2.5 rounded-t bg-[#585535] transition-all"
                      />
                      <div
                        style={{ height: `${Math.max(profitPct, Number(pt.netProfit) > 0 ? 6 : 2)}%` }}
                        className="w-2.5 rounded-t bg-emerald-600 transition-all"
                      />
                    </div>
                    <span className="text-[10px] text-[#6e6b4b] font-medium truncate max-w-full">
                      {pt.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* BÓC TÁCH CHI PHÍ NGUYÊN LIỆU, PHÍ GIAO, GIẢM GIÁ & HOÀN TIỀN */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 space-y-4">
          <h2 className="font-serif-editorial text-lg font-bold text-[#3b3922]">
            Bóc tách Chi phí & Khấu trừ tài chính
          </h2>

          <div className="space-y-2.5 text-xs bg-[#fcfaf6] p-4 rounded-xl border border-[#e3dacb]">
            <div className="flex justify-between py-1 border-b border-[#efe7da]">
              <span className="text-[#555236]">
                Chi phí nguyên liệu (COGS){' '}
                {fin.materialCostEstimated && (
                  <em className="text-[10.5px] text-amber-700">(Ước tính định mức 40%)</em>
                )}
              </span>
              <strong className="text-rose-800">{formatCurrency(fin.materialCost)}</strong>
            </div>
            <div className="flex justify-between py-1 border-b border-[#efe7da]">
              <span className="text-[#555236]">Chi phí giao hàng vận chuyển</span>
              <strong className="text-[#3b3922]">{formatCurrency(fin.shippingCost)}</strong>
            </div>
            <div className="flex justify-between py-1 border-b border-[#efe7da]">
              <span className="text-[#555236]">Giảm giá / Khuyến mãi Voucher</span>
              <strong className="text-amber-800">{formatCurrency(fin.discountCost)}</strong>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-[#555236]">Hoàn tiền khách hàng (Refund)</span>
              <strong className="text-purple-800">{formatCurrency(fin.refundCost)}</strong>
            </div>
          </div>

          {/* Ghi nhận nhanh phiếu chi nguyên liệu hoa */}
          <form onSubmit={handleAddExpense} className="space-y-2 text-xs pt-2 border-t border-[#e3dacb]">
            <div className="font-bold text-[#47452a]">Ghi nhận phiếu chi nhập hoa / nguyên liệu:</div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                required
                value={expenseForm.expenseDate}
                onChange={(e) => setExpenseForm({ ...expenseForm, expenseDate: e.target.value })}
                className="px-3 py-1.5 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
              />
              <input
                type="number"
                required
                min="1000"
                placeholder="Số tiền chi (VNĐ)"
                value={expenseForm.amount}
                onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                className="px-3 py-1.5 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl font-bold"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                required
                placeholder="Nội dung nhập hoa, giấy gói, phụ kiện..."
                value={expenseForm.description}
                onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
                className="flex-1 px-3 py-1.5 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
              />
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-xl bg-[#585535] text-white font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Lưu chi
              </button>
            </div>
          </form>

          {/* Danh sách phiếu chi gần đây */}
          <div className="space-y-1.5 max-h-40 overflow-y-auto text-xs">
            {(report?.materialExpenses || []).map((ex) => (
              <div
                key={ex.id}
                className="flex items-center justify-between bg-[#fcfaf6] px-3 py-2 rounded-lg border border-[#e3dacb]"
              >
                <div>
                  <div className="font-semibold text-[#3b3922]">{ex.description}</div>
                  <div className="text-[10.5px] text-[#6e6b4b]">{ex.expenseDate} • {ex.categoryName}</div>
                </div>
                <div className="flex items-center gap-2">
                  <strong className="text-rose-800">{formatCurrency(ex.amount)}</strong>
                  <button
                    onClick={() => handleDeleteExpense(ex.id)}
                    className="text-rose-600 hover:text-rose-800 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* TOP SẢN PHẨM BÁN CHẠY & DOANH THU THEO DANH MỤC */}
        <div className="lg:col-span-7 space-y-4">
          {/* Top sản phẩm */}
          <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 space-y-3">
            <h2 className="font-serif-editorial text-lg font-bold text-[#3b3922] flex items-center gap-2">
              <Flower2 className="w-4 h-4 text-[#585535]" /> Top sản phẩm bán chạy
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#dcd2c0] text-[#6e6b4b]">
                    <th className="py-2">Sản phẩm</th>
                    <th className="py-2">Danh mục</th>
                    <th className="py-2 text-right">SL bán</th>
                    <th className="py-2 text-right">Doanh thu</th>
                    <th className="py-2 text-right">Tỷ trọng</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e3dacb]">
                  {(report?.topProducts || []).map((p, idx) => (
                    <tr key={idx} className="hover:bg-[#fcfaf6]">
                      <td className="py-2.5 font-bold text-[#3b3922]">
                        #{idx + 1} {p.productName}
                      </td>
                      <td className="py-2.5 text-[#6e6b4b]">{p.categoryName}</td>
                      <td className="py-2.5 text-right font-semibold">{p.quantitySold}</td>
                      <td className="py-2.5 text-right font-bold text-[#585535]">
                        {formatCurrency(p.grossRevenue)}
                      </td>
                      <td className="py-2.5 text-right text-[#6e6b4b]">{p.revenueSharePercent}%</td>
                    </tr>
                  ))}
                  {(!report?.topProducts || report.topProducts.length === 0) && (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-[#7a7656]">
                        Chưa có dữ liệu bán hàng trong giai đoạn này.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Doanh thu theo danh mục */}
          <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 space-y-3">
            <h2 className="font-serif-editorial text-lg font-bold text-[#3b3922]">
              Doanh thu theo danh mục
            </h2>
            <div className="space-y-2.5 text-xs">
              {(report?.categoryRevenues || []).map((c, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between font-semibold">
                    <span className="text-[#3b3922]">
                      {c.categoryName} ({c.quantitySold} SP • {c.orderCount} đơn)
                    </span>
                    <span className="text-[#585535]">
                      {formatCurrency(c.grossRevenue)} ({c.revenueSharePercent}%)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-[#e3dacb] rounded-full overflow-hidden">
                    <div
                      style={{ width: `${Math.min(100, c.revenueSharePercent)}%` }}
                      className="h-full bg-[#585535] rounded-full"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* NHẬT KÝ KIỂM TOÁN XUẤT BÁO CÁO TÀI CHÍNH */}
      <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-4 text-xs space-y-2">
        <div className="font-bold text-[#47452a] flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-700" />
          <span>Nhật ký kiểm soát truy cập & xuất báo cáo tài chính</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {(report?.exportLogs || []).slice(0, 6).map((l) => (
            <span
              key={l.id}
              className="px-3 py-1.5 rounded-xl bg-[#fcfaf6] border border-[#e3dacb] text-[11px] text-[#555236]"
            >
              <strong>[{l.exportFormat}]</strong> {l.dateRange} • Bởi <strong>{l.performedBy}</strong>
            </span>
          ))}
          {(!report?.exportLogs || report.exportLogs.length === 0) && (
            <span className="text-[#7a7656]">Chưa có lượt xuất báo cáo Excel/PDF nào.</span>
          )}
        </div>
      </div>

      {/* MODAL XEM CHI TIẾT ĐƠN HÀNG CẤU THÀNH (DRILL-DOWN) */}
      {drilldownModal.open && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-[#f8f3eb] border border-[#dcd2c0] rounded-2xl max-w-3xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b border-[#e3dacb] pb-3">
              <h2 className="font-serif-editorial text-xl font-bold text-[#3b3922]">
                {drilldownModal.title} ({drilldownModal.orders.length} đơn)
              </h2>
              <button
                onClick={() => setDrilldownModal({ open: false, title: '', orders: [] })}
                className="p-1.5 rounded-lg bg-[#efe7da] text-[#47452a] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-[#efe7da] text-[#47452a]">
                    <th className="py-2 px-3">Mã đơn</th>
                    <th className="py-2 px-3">Khách hàng</th>
                    <th className="py-2 px-3">Trạng thái</th>
                    <th className="py-2 px-3 text-right">Tiền hàng</th>
                    <th className="py-2 px-3 text-right">Giảm giá</th>
                    <th className="py-2 px-3 text-right">Tổng cuối</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e3dacb] bg-[#fcfaf6]">
                  {drilldownModal.orders.map((o) => (
                    <tr key={o.id}>
                      <td className="py-2.5 px-3 font-mono font-bold">#{o.orderCode}</td>
                      <td className="py-2.5 px-3">
                        {o.customerName} ({o.customerPhone})
                      </td>
                      <td className="py-2.5 px-3">{o.status}</td>
                      <td className="py-2.5 px-3 text-right">{formatCurrency(o.totalAmount)}</td>
                      <td className="py-2.5 px-3 text-right text-amber-800">
                        -{formatCurrency(o.discountAmount)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-[#585535]">
                        {formatCurrency(o.finalAmount)}
                      </td>
                    </tr>
                  ))}
                  {drilldownModal.orders.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-[#7a7656]">
                        Không có đơn hàng nào trong nhóm này.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}