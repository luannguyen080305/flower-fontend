import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  TrendingUp,
  ShoppingBag,
  Clock,
  Loader,
  CheckCircle2,
  AlertTriangle,
  CreditCard,
  Boxes,
  Calendar,
  ArrowUpRight,
  RefreshCw,
  Eye,
  X,
  Phone,
  User,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';

const formatVND = (amount) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(amount || 0));

const toISODate = (date) => date.toISOString().split('T')[0];

const STATUS_LABELS = {
  PENDING: { text: 'Chờ xác nhận', badge: 'bg-amber-100 text-amber-800 border-amber-200' },
  CONFIRMED: { text: 'Đã xác nhận', badge: 'bg-blue-100 text-blue-800 border-blue-200' },
  PREPARING: { text: 'Đang cắm hoa', badge: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  PROCESSING: { text: 'Đang xử lý', badge: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  DELIVERING: { text: 'Đang giao hoa', badge: 'bg-purple-100 text-purple-800 border-purple-200' },
  COMPLETED: { text: 'Hoàn thành', badge: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  DELIVERED: { text: 'Đã giao', badge: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  CANCELLED: { text: 'Đã hủy', badge: 'bg-red-100 text-red-800 border-red-200' },
};

const DONUT_COLORS = {
  PENDING: '#d97706',
  PROCESSING: '#585535',
  COMPLETED: '#2e7d5b',
  CANCELLED: '#c2594f',
};

export default function AdminDashboardPage() {
  const navigate = useNavigate();

  const today = new Date();
  const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

  const [preset, setPreset] = useState('MONTH'); // 'TODAY' | '7DAYS' | 'MONTH' | 'CUSTOM'
  const [startDate, setStartDate] = useState(toISODate(firstDayOfMonth));
  const [endDate, setEndDate] = useState(toISODate(today));
  const [groupBy, setGroupBy] = useState('DAY'); // 'DAY' | 'MONTH'

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hoveredBarIdx, setHoveredBarIdx] = useState(null);

  // Modal mở nhanh đơn hàng có cảnh báo / đơn mới
  const [selectedAlertOrder, setSelectedAlertOrder] = useState(null);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axiosClient.get('/admin/dashboard', {
        params: { startDate, endDate, groupBy },
      });
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể tải dữ liệu thống kê Dashboard.');
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, groupBy]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  // Áp dụng các mốc thời gian nhanh
  const handleSelectPreset = (type) => {
    setPreset(type);
    const now = new Date();
    if (type === 'TODAY') {
      const d = toISODate(now);
      setStartDate(d);
      setEndDate(d);
      setGroupBy('DAY');
    } else if (type === '7DAYS') {
      const past = new Date();
      past.setDate(now.getDate() - 6);
      setStartDate(toISODate(past));
      setEndDate(toISODate(now));
      setGroupBy('DAY');
    } else if (type === 'MONTH') {
      const first = new Date(now.getFullYear(), now.getMonth(), 1);
      setStartDate(toISODate(first));
      setEndDate(toISODate(now));
      setGroupBy('DAY');
    }
  };

  // Điều hướng khi nhấn vào thẻ KPI
  const openOrdersWithFilter = (status = '') => {
    const query = new URLSearchParams();
    if (status) query.set('status', status);
    query.set('startDate', startDate);
    query.set('endDate', endDate);
    navigate(`/admin/orders?${query.toString()}`);
  };

  const chartPoints = data?.revenueChart || [];
  const maxRevenue = Math.max(...chartPoints.map((p) => Number(p.revenue || 0)), 1);

  const statusList = data?.statusDistribution || [];
  const totalStatusCount = statusList.reduce((acc, s) => acc + (s.count || 0), 0);

  // Tính góc conic-gradient cho biểu đồ trạng thái đơn hàng
  const buildConicGradient = () => {
    if (totalStatusCount === 0) return 'conic-gradient(#e3dacb 0deg 360deg)';
    let currentDeg = 0;
    const segments = statusList.map((item) => {
      const deg = (item.count / totalStatusCount) * 360;
      const color = DONUT_COLORS[item.status] || '#8a8668';
      const seg = `${color} ${currentDeg}deg ${currentDeg + deg}deg`;
      currentDeg += deg;
      return seg;
    });
    return `conic-gradient(${segments.join(', ')})`;
  };

  const lateAlerts = data?.alerts?.lateRiskOrders || [];
  const paymentAlerts = data?.alerts?.unconfirmedPayments || [];
  const stockAlerts = data?.alerts?.lowStockMaterials || [];

  return (
    <div className="space-y-6">
      {/* HEADER & BỘ LỌC THỜI GIAN */}
      <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4 shadow-xs">
        <div>
          <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#47452a]">
            Tổng quan vận hành cửa hàng
          </h1>
          <p className="text-xs sm:text-[13px] text-[#6e6b4b] mt-1">
            Số liệu doanh thu & đơn hàng được đồng bộ trực tiếp từ hệ thống xử lý trung tâm
          </p>
        </div>

        {/* Thanh công cụ lọc thời gian */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-[#efe7da] p-1 rounded-xl border border-[#dcd2c0]">
            {[
              { id: 'TODAY', label: 'Hôm nay' },
              { id: '7DAYS', label: '7 ngày' },
              { id: 'MONTH', label: 'Tháng này' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => handleSelectPreset(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                  preset === tab.id
                    ? 'bg-[#585535] text-white shadow-2xs'
                    : 'text-[#555236] hover:text-[#3b3922]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Chọn khoảng ngày tùy chỉnh */}
          <div className="flex items-center gap-1.5 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl px-2.5 py-1.5 text-xs">
            <Calendar className="w-3.5 h-3.5 text-[#6e6b4b]" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setPreset('CUSTOM');
                setStartDate(e.target.value);
              }}
              className="bg-transparent text-[#3b3922] outline-none"
            />
            <span className="text-[#8a8668]">→</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setPreset('CUSTOM');
                setEndDate(e.target.value);
              }}
              className="bg-transparent text-[#3b3922] outline-none"
            />
          </div>

          <button
            onClick={fetchDashboard}
            disabled={loading}
            title="Làm mới dữ liệu"
            className="p-2 rounded-xl bg-[#fcfaf6] hover:bg-[#efe7da] border border-[#dcd2c0] text-[#585535] transition cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-xs px-4 py-3 rounded-xl">
          {error}
        </div>
      )}

      {/* HÀNG 1: DOANH THU HÔM NAY & DOANH THU THÁNG */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#585535] text-white rounded-2xl p-5 sm:p-6 shadow-sm relative overflow-hidden">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#e2dcc8]">Doanh thu hôm nay</p>
              <p className="text-2xl sm:text-3xl font-bold mt-2 tracking-tight">
                {formatVND(data?.todayRevenue)}
              </p>
              <p className="text-xs text-[#d6ceb4] mt-2">
                Tính trên các đơn hợp lệ phát sinh trong ngày
              </p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-white/12 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-[#f3ede0]" />
            </div>
          </div>
        </div>

        <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 sm:p-6 shadow-xs flex items-start justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-[#6e6b4b]">
              Doanh thu tháng này / Kỳ lọc
            </p>
            <div className="flex flex-wrap items-baseline gap-3 mt-2">
              <p className="text-2xl sm:text-3xl font-bold text-[#47452a] tracking-tight">
                {formatVND(data?.monthRevenue)}
              </p>
              {preset !== 'MONTH' && (
                <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-[#efe7da] text-[#585535] border border-[#dcd2c0]">
                  Kỳ lọc: {formatVND(data?.filteredRevenue)}
                </span>
              )}
            </div>
            <p className="text-xs text-[#6e6b4b] mt-2">
              Đã loại trừ các đơn hàng hủy & đồng bộ Backend
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-[#efe7da] border border-[#dcd2c0] flex items-center justify-center text-[#585535]">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* HÀNG 2: 4 THẺ KPI ĐƠN HÀNG (NHẤN ĐỂ MỞ DANH SÁCH ĐƠN TƯƠNG ỨNG) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          {
            label: 'Tổng đơn hàng',
            value: data?.totalOrders ?? 0,
            sub: 'Xem tất cả đơn trong kỳ',
            statusFilter: '',
            icon: ShoppingBag,
            accent: 'text-[#585535] bg-[#efe7da]',
          },
          {
            label: 'Đơn chờ xác nhận',
            value: data?.pendingOrders ?? 0,
            sub: 'Cần duyệt & phân công ngay',
            statusFilter: 'PENDING',
            icon: Clock,
            accent: 'text-amber-700 bg-amber-100/80',
          },
          {
            label: 'Đơn đang xử lý',
            value: data?.processingOrders ?? 0,
            sub: 'Đang cắm hoa & giao hàng',
            statusFilter: 'PROCESSING',
            icon: Loader,
            accent: 'text-indigo-700 bg-indigo-100/80',
          },
          {
            label: 'Đơn hoàn thành',
            value: data?.completedOrders ?? 0,
            sub: 'Đã giao thành công',
            statusFilter: 'COMPLETED',
            icon: CheckCircle2,
            accent: 'text-emerald-700 bg-emerald-100/80',
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              onClick={() => openOrdersWithFilter(kpi.statusFilter)}
              className="text-left bg-[#f8f3eb] hover:bg-[#fcfaf6] border border-[#e3dacb] hover:border-[#585535] rounded-2xl p-5 transition group cursor-pointer shadow-2xs"
            >
              <div className="flex items-center justify-between">
                <span className={`w-10 h-10 rounded-xl flex items-center justify-center ${kpi.accent}`}>
                  <Icon className="w-5 h-5" />
                </span>
                <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#6e6b4b] group-hover:text-[#585535]">
                  Mở danh sách <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </div>
              <p className="text-2xl font-bold text-[#3b3922] mt-3.5">{kpi.value}</p>
              <p className="text-sm font-semibold text-[#47452a] mt-0.5">{kpi.label}</p>
              <p className="text-[11.5px] text-[#7a7656] mt-1">{kpi.sub}</p>
            </button>
          );
        })}
      </div>

      {/* HÀNG 3: BIỂU ĐỒ DOANH THU & BIỂU ĐỒ TRẠNG THÁI ĐƠN HÀNG */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Biểu đồ doanh thu theo ngày / tháng */}
        <div className="lg:col-span-2 bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="font-serif-editorial text-xl font-bold text-[#47452a]">
                Biểu đồ doanh thu
              </h2>
              <p className="text-xs text-[#6e6b4b]">
                Di chuột vào từng cột để xem doanh thu và số lượng đơn chi tiết
              </p>
            </div>

            <div className="inline-flex bg-[#efe7da] p-1 rounded-xl border border-[#dcd2c0] text-xs">
              <button
                onClick={() => setGroupBy('DAY')}
                className={`px-3 py-1 rounded-lg font-medium transition cursor-pointer ${
                  groupBy === 'DAY' ? 'bg-[#585535] text-white' : 'text-[#555236]'
                }`}
              >
                Theo ngày
              </button>
              <button
                onClick={() => setGroupBy('MONTH')}
                className={`px-3 py-1 rounded-lg font-medium transition cursor-pointer ${
                  groupBy === 'MONTH' ? 'bg-[#585535] text-white' : 'text-[#555236]'
                }`}
              >
                Theo tháng
              </button>
            </div>
          </div>

          {chartPoints.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-[#7a7656]">
              Chưa có dữ liệu doanh thu trong khoảng thời gian đã chọn.
            </div>
          ) : (
            <div className="relative pt-8">
              <div className="h-52 flex items-end gap-2 sm:gap-3 border-b border-[#dcd2c0] pb-2 overflow-x-auto">
                {chartPoints.map((point, idx) => {
                  const val = Number(point.revenue || 0);
                  const heightPct = Math.max(Math.round((val / maxRevenue) * 100), val > 0 ? 6 : 2);
                  const isHovered = hoveredBarIdx === idx;

                  return (
                    <div
                      key={point.dateKey}
                      onMouseEnter={() => setHoveredBarIdx(idx)}
                      onMouseLeave={() => setHoveredBarIdx(null)}
                      className="flex-1 min-w-[28px] h-full flex flex-col justify-end items-center relative group"
                    >
                      {/* Tooltip nổi khi hover */}
                      {isHovered && (
                        <div className="absolute -top-9 z-20 bg-[#3b3922] text-white text-[11px] rounded-lg px-2.5 py-1 whitespace-nowrap shadow-md pointer-events-none">
                          <span className="font-semibold">{formatVND(val)}</span> ({point.orderCount} đơn)
                        </div>
                      )}

                      <div
                        style={{ height: `${heightPct}%` }}
                        className={`w-full max-w-[34px] rounded-t-lg transition-all duration-300 ${
                          val === 0
                            ? 'bg-[#e3dacb]'
                            : isHovered
                            ? 'bg-[#3f3d24]'
                            : 'bg-[#585535]'
                        }`}
                      />
                    </div>
                  );
                })}
              </div>

              {/* Nhãn trục X */}
              <div className="flex items-center gap-2 sm:gap-3 pt-2 overflow-x-auto">
                {chartPoints.map((point) => (
                  <div
                    key={point.dateKey}
                    className="flex-1 min-w-[28px] text-center text-[10.5px] text-[#6e6b4b] truncate"
                  >
                    {point.label}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Biểu đồ trạng thái đơn hàng */}
        <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-serif-editorial text-xl font-bold text-[#47452a]">
              Trạng thái đơn hàng
            </h2>
            <p className="text-xs text-[#6e6b4b]">Tỷ trọng xử lý đơn trong kỳ lọc</p>
          </div>

          {/* Donut Chart */}
          <div className="my-5 flex items-center justify-center">
            <div
              className="w-40 h-40 rounded-full flex items-center justify-center relative shadow-inner"
              style={{ background: buildConicGradient() }}
            >
              <div className="w-24 h-24 rounded-full bg-[#f8f3eb] flex flex-col items-center justify-center border border-[#e3dacb]">
                <span className="text-xl font-bold text-[#3b3922]">{totalStatusCount}</span>
                <span className="text-[10.5px] text-[#6e6b4b]">Tổng đơn</span>
              </div>
            </div>
          </div>

          {/* Chú thích */}
          <div className="space-y-2">
            {statusList.map((item) => (
              <button
                key={item.status}
                onClick={() => openOrdersWithFilter(item.status)}
                className="w-full flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg hover:bg-[#efe7da] transition cursor-pointer"
              >
                <span className="flex items-center gap-2 text-[#47452a] font-medium">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: DONUT_COLORS[item.status] || '#8a8668' }}
                  />
                  {item.label}
                </span>
                <span className="text-[#6e6b4b]">
                  <strong className="text-[#3b3922]">{item.count}</strong> ({item.percentage}%)
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* HÀNG 4: TOP SẢN PHẨM BÁN CHẠY & CẢNH BÁO VẬN HÀNH */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Top sản phẩm bán chạy (5 cột) */}
        <div className="lg:col-span-5 bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-serif-editorial text-xl font-bold text-[#47452a]">
                Top sản phẩm bán chạy
              </h2>
              <p className="text-xs text-[#6e6b4b]">Xếp hạng theo số lượng bán ra trong kỳ</p>
            </div>
          </div>

          {!data?.topProducts?.length ? (
            <p className="text-xs text-[#7a7656] py-10 text-center">
              Chưa có dữ liệu sản phẩm bán ra trong kỳ này.
            </p>
          ) : (
            <div className="space-y-3">
              {data.topProducts.map((prod, index) => (
                <div
                  key={prod.productId}
                  className="flex items-center gap-3 bg-[#fcfaf6] border border-[#e3dacb] rounded-xl p-2.5"
                >
                  <span className="w-6 h-6 rounded-lg bg-[#efe7da] text-[#585535] text-xs font-bold flex items-center justify-center shrink-0">
                    #{index + 1}
                  </span>
                  <img
                    src={prod.imageUrl || '/images/bouquet-login.jpg'}
                    alt={prod.productName}
                    className="w-11 h-11 rounded-lg object-cover border border-[#e3dacb] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-[13px] font-semibold text-[#3b3922] truncate">
                      {prod.productName}
                    </p>
                    <p className="text-[11.5px] text-[#6e6b4b]">
                      Đã bán: <strong className="text-[#585535]">{prod.soldQuantity}</strong> bó
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-bold text-[#47452a]">{formatVND(prod.revenue)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Trung tâm Cảnh báo vận hành (7 cột) */}
        <div className="lg:col-span-7 bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="font-serif-editorial text-xl font-bold text-[#47452a]">
              Cảnh báo vận hành cần xử lý
            </h2>
            <p className="text-xs text-[#6e6b4b]">
              Nhấn vào từng cảnh báo để mở nhanh đơn hàng hoặc kiểm tra kho
            </p>
          </div>

          {/* 1. Cảnh báo đơn sắp trễ */}
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 mb-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Đơn sắp trễ / Quá giờ giao ({lateAlerts.length})</span>
            </div>
            {lateAlerts.length === 0 ? (
              <p className="text-xs text-[#7a7656] bg-[#fcfaf6] border border-[#e3dacb] rounded-xl px-3.5 py-2.5">
                Không có đơn hàng nào có nguy cơ trễ hẹn giao.
              </p>
            ) : (
              <div className="space-y-2">
                {lateAlerts.map((item) => (
                  <div
                    key={item.orderId}
                    className="flex items-center justify-between gap-3 bg-amber-50/70 border border-amber-200/80 rounded-xl px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#3b3922]">
                        {item.orderCode} • {item.customerName}
                      </p>
                      <p className="text-[11px] text-amber-800 mt-0.5">{item.alertNote}</p>
                    </div>
                    <button
                      onClick={() => setSelectedAlertOrder(item)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#585535] hover:bg-[#464429] text-white text-xs font-medium shrink-0 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" /> Mở nhanh
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 2. Cảnh báo thanh toán chưa xác nhận */}
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#585535] mb-2">
              <CreditCard className="w-4 h-4" />
              <span>Thanh toán chưa xác nhận ({paymentAlerts.length})</span>
            </div>
            {paymentAlerts.length === 0 ? (
              <p className="text-xs text-[#7a7656] bg-[#fcfaf6] border border-[#e3dacb] rounded-xl px-3.5 py-2.5">
                Tất cả giao dịch thanh toán đã được đối soát.
              </p>
            ) : (
              <div className="space-y-2">
                {paymentAlerts.map((item) => (
                  <div
                    key={item.orderId}
                    className="flex items-center justify-between gap-3 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#3b3922]">
                        {item.orderCode} • {formatVND(item.totalAmount)}
                      </p>
                      <p className="text-[11px] text-[#6e6b4b] mt-0.5">
                        Khách: {item.customerName} ({item.paymentMethod})
                      </p>
                    </div>
                    <button
                      onClick={() => setSelectedAlertOrder(item)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#efe7da] hover:bg-[#e3d8c3] border border-[#cfc3ad] text-[#3b3922] text-xs font-medium shrink-0 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" /> Kiểm tra
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 3. Cảnh báo nguyên liệu / hoa sắp hết */}
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-red-800 mb-2">
              <Boxes className="w-4 h-4 text-red-600" />
              <span>Hoa & Nguyên liệu sắp hết kho ({stockAlerts.length})</span>
            </div>
            {stockAlerts.length === 0 ? (
              <p className="text-xs text-[#7a7656] bg-[#fcfaf6] border border-[#e3dacb] rounded-xl px-3.5 py-2.5">
                Tồn kho hoa tươi và phụ kiện đang ở mức an toàn.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {stockAlerts.map((mat) => (
                  <div
                    key={mat.id}
                    onClick={() => navigate('/admin/inventory')}
                    className="flex items-center justify-between bg-red-50/70 hover:bg-red-50 border border-red-200/80 rounded-xl px-3.5 py-2 cursor-pointer transition"
                  >
                    <span className="text-xs font-medium text-[#3b3922] truncate pr-2">
                      {mat.name}
                    </span>
                    <span className="text-[11px] font-bold text-red-700 bg-white px-2 py-0.5 rounded-md border border-red-200 shrink-0">
                      Còn {mat.currentStock}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MODAL MỞ NHANH ĐƠN HÀNG TỪ CẢNH BÁO */}
      {selectedAlertOrder && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#f8f3eb] border border-[#dcd2c0] rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#e3dacb] pb-3">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-[#6e6b4b]">
                  Xem nhanh đơn hàng
                </span>
                <h3 className="text-lg font-bold text-[#3b3922]">
                  {selectedAlertOrder.orderCode}
                </h3>
              </div>
              <button
                onClick={() => setSelectedAlertOrder(null)}
                className="p-1.5 rounded-lg hover:bg-[#efe7da] text-[#585535] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs text-[#47452a]">
              <div className="flex items-center justify-between bg-[#fcfaf6] p-3 rounded-xl border border-[#e3dacb]">
                <span className="flex items-center gap-1.5 text-[#6e6b4b]">
                  <User className="w-3.5 h-3.5" /> Người nhận:
                </span>
                <strong>{selectedAlertOrder.customerName}</strong>
              </div>

              <div className="flex items-center justify-between bg-[#fcfaf6] p-3 rounded-xl border border-[#e3dacb]">
                <span className="flex items-center gap-1.5 text-[#6e6b4b]">
                  <Phone className="w-3.5 h-3.5" /> Số điện thoại:
                </span>
                <strong>{selectedAlertOrder.customerPhone || 'Chưa cập nhật'}</strong>
              </div>

              <div className="flex items-center justify-between bg-[#fcfaf6] p-3 rounded-xl border border-[#e3dacb]">
                <span className="text-[#6e6b4b]">Tổng thanh toán:</span>
                <strong className="text-sm text-[#585535]">
                  {formatVND(selectedAlertOrder.totalAmount)}
                </strong>
              </div>

              <div className="flex items-center justify-between bg-[#fcfaf6] p-3 rounded-xl border border-[#e3dacb]">
                <span className="text-[#6e6b4b]">Trạng thái hiện tại:</span>
                <span
                  className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${
                    STATUS_LABELS[selectedAlertOrder.status]?.badge || 'bg-stone-100 text-stone-700'
                  }`}
                >
                  {STATUS_LABELS[selectedAlertOrder.status]?.text || selectedAlertOrder.status}
                </span>
              </div>

              <div className="bg-amber-50 border border-amber-200 text-amber-900 p-3 rounded-xl">
                <strong>Ghi chú cảnh báo:</strong> {selectedAlertOrder.alertNote}
              </div>
            </div>

            <div className="flex items-center gap-2.5 pt-2">
              <button
                onClick={() => setSelectedAlertOrder(null)}
                className="flex-1 py-2.5 rounded-xl border border-[#d6ccb9] bg-[#fcfaf6] text-xs font-medium text-[#585535] hover:bg-[#efe7da] cursor-pointer"
              >
                Đóng
              </button>
              <button
                onClick={() => {
                  const id = selectedAlertOrder.orderId;
                  setSelectedAlertOrder(null);
                  navigate(`/admin/orders?highlight=${id}`);
                }}
                className="flex-1 py-2.5 rounded-xl bg-[#585535] hover:bg-[#464429] text-white text-xs font-medium cursor-pointer"
              >
                Đi tới xử lý đơn này
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}