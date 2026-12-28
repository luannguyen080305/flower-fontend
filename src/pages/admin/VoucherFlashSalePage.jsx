import { useState, useEffect, useCallback } from 'react';
import axiosClient from '../../api/axiosClient';
import {
  Ticket,
  Zap,
  History,
  Plus,
  Search,
  RefreshCw,
  Power,
  Edit3,
  Clock,
  Calendar,
  Tag,
  X,
  Trash2,
  ShieldCheck,
} from 'lucide-react';

const formatCurrency = (val) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(val || 0));

const formatDateTime = (iso) => {
  if (!iso) return 'Không giới hạn';
  const d = new Date(iso);
  return (
    d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) +
    ' • ' +
    d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
  );
};

const toInputDateTime = (iso) => {
  if (!iso) return '';
  return iso.slice(0, 16);
};

const WEEK_DAYS = [
  { code: 'MONDAY', label: 'T2' },
  { code: 'TUESDAY', label: 'T3' },
  { code: 'WEDNESDAY', label: 'T4' },
  { code: 'THURSDAY', label: 'T5' },
  { code: 'FRIDAY', label: 'T6' },
  { code: 'SATURDAY', label: 'T7' },
  { code: 'SUNDAY', label: 'CN' },
];

const RUNTIME_BADGE = {
  ACTIVE_NOW: { label: 'Đang hoạt động', badge: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
  LIVE_NOW: { label: 'Đang chạy Flash Sale', badge: 'bg-rose-100 text-rose-800 border-rose-300' },
  SCHEDULED: { label: 'Chờ đến lịch chạy', badge: 'bg-amber-100 text-amber-800 border-amber-300' },
  OUTSIDE_WINDOW: { label: 'Ngoài khung giờ lặp', badge: 'bg-blue-100 text-blue-800 border-blue-300' },
  EXPIRED: { label: 'Đã hết hạn', badge: 'bg-stone-200 text-stone-700 border-stone-300' },
  ENDED: { label: 'Đã kết thúc', badge: 'bg-stone-200 text-stone-700 border-stone-300' },
  EXHAUSTED: { label: 'Hết lượt dùng', badge: 'bg-orange-100 text-orange-800 border-orange-300' },
  DISABLED: { label: 'Đang tắt', badge: 'bg-stone-200 text-stone-600 border-stone-300' },
};

const emptyVoucherForm = {
  code: '',
  description: '',
  discountType: 'FIXED_AMOUNT',
  discountValue: 50000,
  maxDiscountAmount: '',
  minOrderValue: 300000,
  usageLimit: 100,
  startsAt: '',
  expiredAt: '',
  recurrenceType: 'NONE',
  recurrenceDays: [],
  startTimeOfDay: '08:00',
  endTimeOfDay: '22:00',
  isActive: true,
};

const emptyFlashSaleForm = {
  name: '',
  description: '',
  discountType: 'PERCENTAGE',
  discountValue: 20,
  maxDiscountAmount: 150000,
  startsAt: '',
  endsAt: '',
  recurrenceType: 'NONE',
  recurrenceDays: [],
  startTimeOfDay: '11:00',
  endTimeOfDay: '14:00',
  isActive: true,
  items: [],
};

export default function VoucherFlashSalePage() {
  const [activeTab, setActiveTab] = useState('VOUCHERS'); // 'VOUCHERS' | 'FLASH_SALES' | 'USAGE_LOGS'
  const [vouchers, setVouchers] = useState([]);
  const [flashSales, setFlashSales] = useState([]);
  const [usageLogs, setUsageLogs] = useState([]);
  const [targets, setTargets] = useState([]);
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(false);

  // Modal Voucher
  const [voucherModalOpen, setVoucherModalOpen] = useState(false);
  const [editingVoucherId, setEditingVoucherId] = useState(null);
  const [voucherForm, setVoucherForm] = useState(emptyVoucherForm);

  // Modal Flash Sale
  const [flashModalOpen, setFlashModalOpen] = useState(false);
  const [editingFlashId, setEditingFlashId] = useState(null);
  const [flashForm, setFlashForm] = useState(emptyFlashSaleForm);
  const [selectedTargetIdx, setSelectedTargetIdx] = useState('');
  const [itemStockLimit, setItemStockLimit] = useState('');

  // Công cụ kiểm tra thử giảm giá phía Backend
  const [testCode, setTestCode] = useState('');
  const [testSubtotal, setTestSubtotal] = useState(500000);
  const [testResult, setTestResult] = useState(null);

  const fetchAllPromotions = useCallback(async () => {
    setLoading(true);
    try {
      const [vRes, fRes, lRes, tRes] = await Promise.all([
        axiosClient.get('/admin/promotions/vouchers', {
          params: keyword.trim() ? { keyword: keyword.trim() } : {},
        }),
        axiosClient.get('/admin/promotions/flash-sales'),
        axiosClient.get('/admin/promotions/vouchers/usage-logs'),
        axiosClient.get('/admin/promotions/flash-sales/targets'),
      ]);
      setVouchers(Array.isArray(vRes.data) ? vRes.data : []);
      setFlashSales(Array.isArray(fRes.data) ? fRes.data : []);
      setUsageLogs(Array.isArray(lRes.data) ? lRes.data : []);
      setTargets(Array.isArray(tRes.data) ? tRes.data : []);
    } catch (err) {
      console.error('Lỗi tải dữ liệu khuyến mãi:', err);
    } finally {
      setLoading(false);
    }
  }, [keyword]);

  useEffect(() => {
    fetchAllPromotions();
  }, [fetchAllPromotions]);

  // --- VOUCHER HANDLERS ---
  const openCreateVoucher = () => {
    setEditingVoucherId(null);
    setVoucherForm(emptyVoucherForm);
    setVoucherModalOpen(true);
  };

  const openEditVoucher = (v) => {
    setEditingVoucherId(v.id);
    setVoucherForm({
      code: v.code,
      description: v.description || '',
      discountType: v.discountType,
      discountValue: v.discountValue,
      maxDiscountAmount: v.maxDiscountAmount || '',
      minOrderValue: v.minOrderValue || 0,
      usageLimit: v.usageLimit || 100,
      startsAt: toInputDateTime(v.startsAt),
      expiredAt: toInputDateTime(v.expiredAt),
      recurrenceType: v.recurrenceType || 'NONE',
      recurrenceDays: v.recurrenceDays ? v.recurrenceDays.split(',').map((s) => s.trim()) : [],
      startTimeOfDay: v.startTimeOfDay || '08:00',
      endTimeOfDay: v.endTimeOfDay || '22:00',
      isActive: Boolean(v.isActive),
    });
    setVoucherModalOpen(true);
  };

  const handleSaveVoucher = async (e) => {
    e.preventDefault();
    const payload = {
      ...voucherForm,
      discountValue: Number(voucherForm.discountValue),
      maxDiscountAmount: voucherForm.maxDiscountAmount ? Number(voucherForm.maxDiscountAmount) : null,
      minOrderValue: Number(voucherForm.minOrderValue || 0),
      usageLimit: Number(voucherForm.usageLimit || 100),
      startsAt: voucherForm.startsAt ? voucherForm.startsAt + ':00' : null,
      expiredAt: voucherForm.expiredAt ? voucherForm.expiredAt + ':00' : null,
      recurrenceDays:
        voucherForm.recurrenceType === 'WEEKLY' ? voucherForm.recurrenceDays.join(',') : null,
      startTimeOfDay: voucherForm.recurrenceType !== 'NONE' ? voucherForm.startTimeOfDay : null,
      endTimeOfDay: voucherForm.recurrenceType !== 'NONE' ? voucherForm.endTimeOfDay : null,
    };

    try {
      if (editingVoucherId) {
        await axiosClient.put(`/admin/promotions/vouchers/${editingVoucherId}`, payload);
      } else {
        await axiosClient.post('/admin/promotions/vouchers', payload);
      }
      setVoucherModalOpen(false);
      await fetchAllPromotions();
    } catch (err) {
      alert(err.response?.data?.message || 'Lỗi lưu thông tin voucher.');
    }
  };

  const handleToggleVoucher = async (id) => {
    try {
      await axiosClient.patch(`/admin/promotions/vouchers/${id}/toggle`);
      await fetchAllPromotions();
    } catch (err) {
      alert(err.response?.data?.message || 'Không thể bật/tắt voucher.');
    }
  };

  // --- FLASH SALE HANDLERS ---
  const openCreateFlashSale = () => {
    setEditingFlashId(null);
    setFlashForm(emptyFlashSaleForm);
    setSelectedTargetIdx('');
    setItemStockLimit('');
    setFlashModalOpen(true);
  };

  const openEditFlashSale = (fs) => {
    setEditingFlashId(fs.id);
    setFlashForm({
      name: fs.name,
      description: fs.description || '',
      discountType: fs.discountType,
      discountValue: fs.discountValue,
      maxDiscountAmount: fs.maxDiscountAmount || '',
      startsAt: toInputDateTime(fs.startsAt),
      endsAt: toInputDateTime(fs.endsAt),
      recurrenceType: fs.recurrenceType || 'NONE',
      recurrenceDays: fs.recurrenceDays ? fs.recurrenceDays.split(',').map((s) => s.trim()) : [],
      startTimeOfDay: fs.startTimeOfDay || '11:00',
      endTimeOfDay: fs.endTimeOfDay || '14:00',
      isActive: Boolean(fs.isActive),
      items: fs.items || [],
    });
    setFlashModalOpen(true);
  };

  const handleAddTargetToFlashSale = () => {
    if (selectedTargetIdx === '') return;
    const picked = targets[Number(selectedTargetIdx)];
    if (!picked) return;

    const alreadyExists = flashForm.items.some(
      (it) => it.targetType === picked.targetType && it.targetName === picked.targetName
    );
    if (alreadyExists) return;

    setFlashForm((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          targetType: picked.targetType,
          targetId: picked.targetId,
          targetName: picked.targetName,
          stockLimit: itemStockLimit ? Number(itemStockLimit) : null,
          soldCount: 0,
        },
      ],
    }));
    setSelectedTargetIdx('');
    setItemStockLimit('');
  };

  const handleSaveFlashSale = async (e) => {
    e.preventDefault();
    const payload = {
      ...flashForm,
      discountValue: Number(flashForm.discountValue),
      maxDiscountAmount: flashForm.maxDiscountAmount ? Number(flashForm.maxDiscountAmount) : null,
      startsAt: flashForm.startsAt ? flashForm.startsAt + ':00' : null,
      endsAt: flashForm.endsAt ? flashForm.endsAt + ':00' : null,
      recurrenceDays:
        flashForm.recurrenceType === 'WEEKLY' ? flashForm.recurrenceDays.join(',') : null,
      startTimeOfDay: flashForm.recurrenceType !== 'NONE' ? flashForm.startTimeOfDay : null,
      endTimeOfDay: flashForm.recurrenceType !== 'NONE' ? flashForm.endTimeOfDay : null,
    };

    try {
      if (editingFlashId) {
        await axiosClient.put(`/admin/promotions/flash-sales/${editingFlashId}`, payload);
      } else {
        await axiosClient.post('/admin/promotions/flash-sales', payload);
      }
      setFlashModalOpen(false);
      await fetchAllPromotions();
    } catch (err) {
      alert(err.response?.data?.message || 'Lỗi lưu chương trình Flash Sale.');
    }
  };

  const handleToggleFlashSale = async (id) => {
    try {
      await axiosClient.patch(`/admin/promotions/flash-sales/${id}/toggle`);
      await fetchAllPromotions();
    } catch (err) {
      alert(err.response?.data?.message || 'Không thể bật/tắt Flash Sale.');
    }
  };

  // --- KIỂM TRA TÍNH GIẢM GIÁ TỪ BACKEND ---
  const handlePreviewDiscount = async (e) => {
    e.preventDefault();
    try {
      const res = await axiosClient.post('/public/promotions/preview-discount', {
        voucherCode: testCode,
        orderSubtotal: Number(testSubtotal),
      });
      setTestResult(res.data);
    } catch (err) {
      alert(err.response?.data?.message || 'Lỗi kiểm tra mã giảm giá.');
    }
  };

  const toggleDayInForm = (formSetter, dayCode) => {
    formSetter((prev) => {
      const exists = prev.recurrenceDays.includes(dayCode);
      return {
        ...prev,
        recurrenceDays: exists
          ? prev.recurrenceDays.filter((d) => d !== dayCode)
          : [...prev.recurrenceDays, dayCode],
      };
    });
  };

  const activeVoucherCount = vouchers.filter((v) => v.runtimeStatus === 'ACTIVE_NOW').length;
  const liveFlashCount = flashSales.filter((f) => f.runtimeStatus === 'LIVE_NOW').length;
  const totalDiscountGranted = usageLogs.reduce(
    (sum, l) => sum + Number(l.discountAmount || 0),
    0
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div>
          <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#47452a]">
            Voucher & Flash Sale Management
          </h1>
          <p className="text-xs text-[#6e6b4b] mt-1">
            Quản lý mã giảm giá, lịch Flash Sale lặp lại theo ngày/tuần • Tính toán & xác thực giảm giá 100% tại Backend
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-[#efe7da] p-1 rounded-xl border border-[#dcd2c0] text-xs font-semibold">
            <button
              onClick={() => setActiveTab('VOUCHERS')}
              className={`px-3 py-1.5 rounded-lg cursor-pointer transition flex items-center gap-1 ${
                activeTab === 'VOUCHERS' ? 'bg-[#585535] text-white' : 'text-[#555236]'
              }`}
            >
              <Ticket className="w-3.5 h-3.5" /> Mã Voucher ({vouchers.length})
            </button>
            <button
              onClick={() => setActiveTab('FLASH_SALES')}
              className={`px-3 py-1.5 rounded-lg cursor-pointer transition flex items-center gap-1 ${
                activeTab === 'FLASH_SALES' ? 'bg-[#585535] text-white' : 'text-[#555236]'
              }`}
            >
              <Zap className="w-3.5 h-3.5" /> Flash Sale ({flashSales.length})
            </button>
            <button
              onClick={() => setActiveTab('USAGE_LOGS')}
              className={`px-3 py-1.5 rounded-lg cursor-pointer transition flex items-center gap-1 ${
                activeTab === 'USAGE_LOGS' ? 'bg-[#585535] text-white' : 'text-[#555236]'
              }`}
            >
              <History className="w-3.5 h-3.5" /> Lịch sử dùng ({usageLogs.length})
            </button>
          </div>
        </div>
      </div>

      {/* 3 KPI Tổng quan */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-4">
          <div className="text-xs font-semibold text-[#6e6b4b]">Voucher đang hiệu lực</div>
          <div className="text-2xl font-bold text-emerald-800 mt-1">{activeVoucherCount} mã</div>
          <div className="text-[11px] text-[#7a7656] mt-1">Trên tổng {vouchers.length} chiến dịch voucher</div>
        </div>

        <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-4">
          <div className="text-xs font-semibold text-[#6e6b4b]">Flash Sale đang chạy tự động</div>
          <div className="text-2xl font-bold text-rose-700 mt-1">{liveFlashCount} chương trình</div>
          <div className="text-[11px] text-[#7a7656] mt-1">Tự động kích hoạt theo khung giờ & ngày lặp</div>
        </div>

        <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-4">
          <div className="text-xs font-semibold text-[#6e6b4b]">Tổng tiền ưu đãi đã khấu trừ</div>
          <div className="text-2xl font-bold text-[#585535] mt-1">{formatCurrency(totalDiscountGranted)}</div>
          <div className="text-[11px] text-[#7a7656] mt-1">Qua {usageLogs.length} đơn hàng áp dụng mã</div>
        </div>
      </div>

      {/* ==================== TAB 1: QUẢN LÝ VOUCHER ==================== */}
      {activeTab === 'VOUCHERS' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#f8f3eb] p-4 rounded-2xl border border-[#e3dacb]">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-[#8a8668] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm mã voucher, mô tả chương trình..."
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={fetchAllPromotions}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#fcfaf6] border border-[#dcd2c0] text-xs font-semibold text-[#585535] cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
              </button>
              <button
                onClick={openCreateVoucher}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#585535] hover:bg-[#464429] text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Tạo Voucher mới
              </button>
            </div>
          </div>

          <div className="bg-[#f8f3eb] rounded-2xl border border-[#e3dacb] overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#efe7da] border-b border-[#dcd2c0] text-xs font-bold text-[#47452a] uppercase">
                  <th className="py-3 px-4">Mã & Điều kiện áp dụng</th>
                  <th className="py-3 px-4">Mức giảm giá</th>
                  <th className="py-3 px-4">Thời gian & Lịch lặp lại</th>
                  <th className="py-3 px-4">Lượt sử dụng</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e3dacb] text-xs bg-[#fcfaf6]">
                {vouchers.map((v) => {
                  const stMeta = RUNTIME_BADGE[v.runtimeStatus] || RUNTIME_BADGE.ACTIVE_NOW;
                  return (
                    <tr key={v.id} className="hover:bg-[#f8f3eb] align-top">
                      <td className="py-3.5 px-4 space-y-1">
                        <div className="font-mono font-extrabold text-sm text-[#585535]">{v.code}</div>
                        <div className="text-[#555236] max-w-xs">{v.description || 'Ưu đãi đặt hoa trực tuyến'}</div>
                        <div className="text-[11px] text-[#6e6b4b]">
                          Đơn tối thiểu: <strong>{formatCurrency(v.minOrderValue)}</strong>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 space-y-1">
                        <div className="font-extrabold text-sm text-rose-700">
                          {v.discountType === 'PERCENTAGE'
                            ? `Giảm ${v.discountValue}%`
                            : `Giảm ${formatCurrency(v.discountValue)}`}
                        </div>
                        {v.discountType === 'PERCENTAGE' && v.maxDiscountAmount && (
                          <div className="text-[11px] text-[#6e6b4b]">
                            Tối đa: {formatCurrency(v.maxDiscountAmount)}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 space-y-1 text-[11px]">
                        <div>Bắt đầu: {formatDateTime(v.startsAt)}</div>
                        <div>Kết thúc: {formatDateTime(v.expiredAt)}</div>
                        {v.recurrenceType && v.recurrenceType !== 'NONE' && (
                          <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900 font-semibold">
                            <Clock className="w-3 h-3" />
                            {v.recurrenceType === 'DAILY'
                              ? `Hàng ngày (${v.startTimeOfDay} - ${v.endTimeOfDay})`
                              : `Hàng tuần [${v.recurrenceDays}] (${v.startTimeOfDay} - ${v.endTimeOfDay})`}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-[#3b3922]">
                          {v.usedCount} / {v.usageLimit} lượt
                        </div>
                        <div className="w-24 h-1.5 bg-[#e3dacb] rounded-full mt-1.5 overflow-hidden">
                          <div
                            className="h-full bg-[#585535]"
                            style={{
                              width: `${Math.min(100, Math.round(((v.usedCount || 0) / (v.usageLimit || 1)) * 100))}%`,
                            }}
                          />
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className={`inline-flex px-2.5 py-1 rounded-full border text-[11px] font-bold ${stMeta.badge}`}>
                          {stMeta.label}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => openEditVoucher(v)}
                            title="Chỉnh sửa"
                            className="p-2 rounded-xl bg-[#efe7da] hover:bg-[#e3d8c3] text-[#3b3922] cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleToggleVoucher(v.id)}
                            title={v.isActive ? 'Tắt voucher' : 'Bật voucher'}
                            className={`p-2 rounded-xl cursor-pointer ${
                              v.isActive
                                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
                            }`}
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Hộp kiểm tra xác thực & tính giảm giá phía Backend */}
          <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-4 space-y-3 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-[#3b3922]">
              <ShieldCheck className="w-4 h-4 text-[#585535]" />
              <span>Mô phỏng kiểm tra điều kiện & tính giảm giá trực tiếp tại Backend</span>
            </div>
            <form onSubmit={handlePreviewDiscount} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <input
                type="text"
                value={testCode}
                onChange={(e) => setTestCode(e.target.value)}
                placeholder="Nhập mã voucher (VD: CHAO50, CUOITUAN15)..."
                className="sm:col-span-4 px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl font-mono uppercase"
              />
              <input
                type="number"
                min="0"
                value={testSubtotal}
                onChange={(e) => setTestSubtotal(e.target.value)}
                placeholder="Tạm tính đơn hàng (VNĐ)"
                className="sm:col-span-4 px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl font-bold"
              />
              <button
                type="submit"
                className="sm:col-span-4 py-2 rounded-xl bg-[#585535] text-white font-bold cursor-pointer"
              >
                Kiểm tra & Tính tiền giảm
              </button>
            </form>
            {testResult && (
              <div
                className={`p-3 rounded-xl border ${
                  testResult.valid
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                <strong>{testResult.message}</strong> • Tạm tính:{' '}
                {formatCurrency(testResult.orderSubtotal)} | Được giảm:{' '}
                <strong>{formatCurrency(testResult.discountAmount)}</strong> | Thanh toán thực tế:{' '}
                <strong>{formatCurrency(testResult.finalAmount)}</strong>
              </div>
            )}
          </div>
        </>
      )}

      {/* ==================== TAB 2: FLASH SALE & LỊCH CHẠY TỰ ĐỘNG ==================== */}
      {activeTab === 'FLASH_SALES' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={openCreateFlashSale}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#585535] hover:bg-[#464429] text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Tạo chương trình Flash Sale
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {flashSales.map((fs) => {
              const stMeta = RUNTIME_BADGE[fs.runtimeStatus] || RUNTIME_BADGE.SCHEDULED;
              return (
                <div
                  key={fs.id}
                  className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 space-y-3 text-xs shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-serif-editorial text-xl font-bold text-[#3b3922]">{fs.name}</h3>
                      <p className="text-[#6e6b4b] mt-0.5">{fs.description}</p>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full border text-[11px] font-bold ${stMeta.badge}`}>
                      {stMeta.label}
                    </span>
                  </div>

                  <div className="bg-[#fcfaf6] border border-[#e3dacb] rounded-xl p-3 space-y-1">
                    <div className="font-bold text-rose-700 text-sm">
                      Mức giảm Flash Sale:{' '}
                      {fs.discountType === 'PERCENTAGE'
                        ? `${fs.discountValue}%`
                        : formatCurrency(fs.discountValue)}
                      {fs.maxDiscountAmount ? ` (Tối đa ${formatCurrency(fs.maxDiscountAmount)})` : ''}
                    </div>
                    <div className="text-[#555236] flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>
                        {formatDateTime(fs.startsAt)} → {formatDateTime(fs.endsAt)}
                      </span>
                    </div>
                    {fs.recurrenceType && fs.recurrenceType !== 'NONE' && (
                      <div className="text-amber-800 font-semibold flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        <span>
                          Lặp tự động:{' '}
                          {fs.recurrenceType === 'DAILY'
                            ? `Mỗi ngày (${fs.startTimeOfDay} - ${fs.endTimeOfDay})`
                            : `Hàng tuần [${fs.recurrenceDays}] (${fs.startTimeOfDay} - ${fs.endTimeOfDay})`}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <div className="font-bold text-[#47452a]">
                      Sản phẩm / Danh mục áp dụng ({fs.items?.length || 0}):
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(fs.items || []).map((it, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#efe7da] text-[#3b3922] font-semibold"
                        >
                          <Tag className="w-3 h-3" />
                          [{it.targetType === 'CATEGORY' ? 'Danh mục' : 'SP'}] {it.targetName}
                          {it.stockLimit ? ` (Giới hạn: ${it.stockLimit})` : ''}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-[#e3dacb]">
                    <button
                      onClick={() => openEditFlashSale(fs)}
                      className="px-3 py-1.5 rounded-xl bg-[#efe7da] text-[#3b3922] font-semibold cursor-pointer"
                    >
                      Chỉnh sửa
                    </button>
                    <button
                      onClick={() => handleToggleFlashSale(fs.id)}
                      className="px-3 py-1.5 rounded-xl bg-[#585535] text-white font-semibold cursor-pointer"
                    >
                      {fs.isActive ? 'Tạm tắt' : 'Kích hoạt'}
                    </button>
                  </div>
                </div>
              );
            })}
            {flashSales.length === 0 && (
              <div className="md:col-span-2 bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-10 text-center text-[#7a7656] text-xs">
                Chưa có chương trình Flash Sale nào. Bấm “Tạo chương trình Flash Sale” để thiết lập lịch chạy tự động.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 3: LỊCH SỬ SỬ DỤNG VOUCHER THEO ĐƠN HÀNG ==================== */}
      {activeTab === 'USAGE_LOGS' && (
        <div className="bg-[#f8f3eb] rounded-2xl border border-[#e3dacb] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#efe7da] border-b border-[#dcd2c0] text-xs font-bold text-[#47452a] uppercase">
                <th className="py-3 px-4">Mã Voucher</th>
                <th className="py-3 px-4">Mã Đơn hàng</th>
                <th className="py-3 px-4">Khách hàng</th>
                <th className="py-3 px-4">Giá trị đơn</th>
                <th className="py-3 px-4">Số tiền đã giảm</th>
                <th className="py-3 px-4">Thời điểm áp dụng</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e3dacb] text-xs bg-[#fcfaf6]">
              {usageLogs.map((log) => (
                <tr key={log.id} className="hover:bg-[#f8f3eb]">
                  <td className="py-3 px-4 font-mono font-bold text-[#585535]">{log.voucherCode}</td>
                  <td className="py-3 px-4 font-mono font-bold">#{log.orderCode}</td>
                  <td className="py-3 px-4">
                    {log.customerName || 'Khách đặt hoa'} • {log.customerPhone || '--'}
                  </td>
                  <td className="py-3 px-4">{formatCurrency(log.orderAmount)}</td>
                  <td className="py-3 px-4 font-bold text-rose-700">
                    -{formatCurrency(log.discountAmount)}
                  </td>
                  <td className="py-3 px-4 text-[#6e6b4b]">{formatDateTime(log.usedAt)}</td>
                </tr>
              ))}
              {usageLogs.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#7a7656]">
                    Chưa phát sinh giao dịch sử dụng voucher nào.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ==================== MODAL TẠO / SỬA VOUCHER ==================== */}
      {voucherModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleSaveVoucher}
            className="bg-[#f8f3eb] border border-[#dcd2c0] rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-4 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#e3dacb] pb-3">
              <h2 className="font-serif-editorial text-xl font-bold text-[#3b3922]">
                {editingVoucherId ? 'Cập nhật Mã Voucher' : 'Tạo Mã Voucher mới'}
              </h2>
              <button
                type="button"
                onClick={() => setVoucherModalOpen(false)}
                className="p-1.5 rounded-lg bg-[#efe7da] text-[#47452a] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-[#47452a] mb-1">Mã Voucher *</label>
                <input
                  required
                  type="text"
                  value={voucherForm.code}
                  onChange={(e) => setVoucherForm({ ...voucherForm, code: e.target.value.toUpperCase() })}
                  placeholder="VD: HOATUOITHANG11"
                  className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl font-mono font-bold uppercase"
                />
              </div>

              <div>
                <label className="block font-bold text-[#47452a] mb-1">Loại giảm giá *</label>
                <select
                  value={voucherForm.discountType}
                  onChange={(e) => setVoucherForm({ ...voucherForm, discountType: e.target.value })}
                  className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl font-semibold"
                >
                  <option value="FIXED_AMOUNT">Giảm theo số tiền cố định (VNĐ)</option>
                  <option value="PERCENTAGE">Giảm theo phần trăm (%)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-[#47452a] mb-1">
                  Giá trị giảm {voucherForm.discountType === 'PERCENTAGE' ? '(%)' : '(VNĐ)'} *
                </label>
                <input
                  required
                  type="number"
                  min="1"
                  value={voucherForm.discountValue}
                  onChange={(e) => setVoucherForm({ ...voucherForm, discountValue: e.target.value })}
                  className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-[#47452a] mb-1">Giảm tối đa (nếu giảm %)</label>
                <input
                  type="number"
                  min="0"
                  value={voucherForm.maxDiscountAmount}
                  onChange={(e) => setVoucherForm({ ...voucherForm, maxDiscountAmount: e.target.value })}
                  placeholder="Không giới hạn"
                  className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-[#47452a] mb-1">Đơn tối thiểu (VNĐ)</label>
                <input
                  type="number"
                  min="0"
                  value={voucherForm.minOrderValue}
                  onChange={(e) => setVoucherForm({ ...voucherForm, minOrderValue: e.target.value })}
                  className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-[#47452a] mb-1">Giới hạn tổng lượt dùng *</label>
                <input
                  required
                  type="number"
                  min="1"
                  value={voucherForm.usageLimit}
                  onChange={(e) => setVoucherForm({ ...voucherForm, usageLimit: e.target.value })}
                  className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl font-bold"
                />
              </div>
              <div>
                <label className="block font-bold text-[#47452a] mb-1">Thời gian bắt đầu</label>
                <input
                  type="datetime-local"
                  value={voucherForm.startsAt}
                  onChange={(e) => setVoucherForm({ ...voucherForm, startsAt: e.target.value })}
                  className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
                />
              </div>
              <div>
                <label className="block font-bold text-[#47452a] mb-1">Thời gian kết thúc</label>
                <input
                  type="datetime-local"
                  value={voucherForm.expiredAt}
                  onChange={(e) => setVoucherForm({ ...voucherForm, expiredAt: e.target.value })}
                  className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
                />
              </div>
            </div>

            {/* Lịch khuyến mãi lặp lại theo ngày/tuần */}
            <div className="bg-[#fcfaf6] border border-[#e3dacb] rounded-xl p-3.5 space-y-2.5">
              <label className="block font-bold text-[#47452a]">Lịch khuyến mãi lặp lại theo ngày / tuần</label>
              <select
                value={voucherForm.recurrenceType}
                onChange={(e) => setVoucherForm({ ...voucherForm, recurrenceType: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg"
              >
                <option value="NONE">Không lặp (Chạy liên tục trong khoảng ngày đã chọn)</option>
                <option value="DAILY">Lặp lại hàng ngày theo khung giờ vàng</option>
                <option value="WEEKLY">Lặp lại theo các thứ trong tuần</option>
              </select>

              {voucherForm.recurrenceType === 'WEEKLY' && (
                <div className="flex flex-wrap gap-1.5">
                  {WEEK_DAYS.map((d) => {
                    const active = voucherForm.recurrenceDays.includes(d.code);
                    return (
                      <button
                        type="button"
                        key={d.code}
                        onClick={() => toggleDayInForm(setVoucherForm, d.code)}
                        className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
                          active ? 'bg-[#585535] text-white' : 'bg-[#efe7da] text-[#47452a]'
                        }`}
                      >
                        {d.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {voucherForm.recurrenceType !== 'NONE' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Giờ mở mã</label>
                    <input
                      type="time"
                      value={voucherForm.startTimeOfDay}
                      onChange={(e) => setVoucherForm({ ...voucherForm, startTimeOfDay: e.target.value })}
                      className="w-full px-3 py-1.5 bg-white border border-[#dcd2c0] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Giờ đóng mã</label>
                    <input
                      type="time"
                      value={voucherForm.endTimeOfDay}
                      onChange={(e) => setVoucherForm({ ...voucherForm, endTimeOfDay: e.target.value })}
                      className="w-full px-3 py-1.5 bg-white border border-[#dcd2c0] rounded-lg"
                    />
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block font-bold text-[#47452a] mb-1">Mô tả điều kiện hiển thị cho khách</label>
              <input
                type="text"
                value={voucherForm.description}
                onChange={(e) => setVoucherForm({ ...voucherForm, description: e.target.value })}
                placeholder="VD: Áp dụng cho đơn hoa sinh nhật & khai trương từ 300k..."
                className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setVoucherModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#efe7da] text-[#47452a] font-semibold cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#585535] text-white font-bold cursor-pointer"
              >
                Lưu Voucher
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL TẠO / SỬA FLASH SALE ==================== */}
      {flashModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleSaveFlashSale}
            className="bg-[#f8f3eb] border border-[#dcd2c0] rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-4 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#e3dacb] pb-3">
              <h2 className="font-serif-editorial text-xl font-bold text-[#3b3922]">
                {editingFlashId ? 'Cập nhật Flash Sale' : 'Thiết lập chương trình Flash Sale'}
              </h2>
              <button
                type="button"
                onClick={() => setFlashModalOpen(false)}
                className="p-1.5 rounded-lg bg-[#efe7da] text-[#47452a] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-[#47452a] mb-1">Tên chương trình Flash Sale *</label>
                <input
                  required
                  type="text"
                  value={flashForm.name}
                  onChange={(e) => setFlashForm({ ...flashForm, name: e.target.value })}
                  placeholder="VD: Flash Sale Hoa Hồng Ecuador Giờ Vàng"
                  className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl font-semibold"
                />
              </div>
              <div>
                <label className="block font-bold text-[#47452a] mb-1">Mô tả ngắn</label>
                <input
                  type="text"
                  value={flashForm.description}
                  onChange={(e) => setFlashForm({ ...flashForm, description: e.target.value })}
                  placeholder="Ưu đãi giá sốc số lượng có hạn..."
                  className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-[#47452a] mb-1">Loại giảm giá *</label>
                <select
                  value={flashForm.discountType}
                  onChange={(e) => setFlashForm({ ...flashForm, discountType: e.target.value })}
                  className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
                >
                  <option value="PERCENTAGE">Giảm phần trăm (%)</option>
                  <option value="FIXED_AMOUNT">Giảm tiền trực tiếp (VNĐ)</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-[#47452a] mb-1">Giá trị giảm *</label>
                <input
                  required
                  type="number"
                  min="1"
                  value={flashForm.discountValue}
                  onChange={(e) => setFlashForm({ ...flashForm, discountValue: e.target.value })}
                  className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl font-bold"
                />
              </div>
              <div>
                <label className="block font-bold text-[#47452a] mb-1">Giảm tối đa (VNĐ)</label>
                <input
                  type="number"
                  min="0"
                  value={flashForm.maxDiscountAmount}
                  onChange={(e) => setFlashForm({ ...flashForm, maxDiscountAmount: e.target.value })}
                  className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-[#47452a] mb-1">Ngày giờ bắt đầu *</label>
                <input
                  required
                  type="datetime-local"
                  value={flashForm.startsAt}
                  onChange={(e) => setFlashForm({ ...flashForm, startsAt: e.target.value })}
                  className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
                />
              </div>
              <div>
                <label className="block font-bold text-[#47452a] mb-1">Ngày giờ kết thúc *</label>
                <input
                  required
                  type="datetime-local"
                  value={flashForm.endsAt}
                  onChange={(e) => setFlashForm({ ...flashForm, endsAt: e.target.value })}
                  className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
                />
              </div>
            </div>

            {/* Lịch lặp lại tự động */}
            <div className="bg-[#fcfaf6] border border-[#e3dacb] rounded-xl p-3.5 space-y-2.5">
              <label className="block font-bold text-[#47452a]">Lịch chạy tự động lặp lại</label>
              <select
                value={flashForm.recurrenceType}
                onChange={(e) => setFlashForm({ ...flashForm, recurrenceType: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg"
              >
                <option value="NONE">Chạy liên tục từ ngày bắt đầu đến ngày kết thúc</option>
                <option value="DAILY">Lặp tự động hàng ngày theo khung giờ</option>
                <option value="WEEKLY">Lặp tự động hàng tuần theo thứ</option>
              </select>

              {flashForm.recurrenceType === 'WEEKLY' && (
                <div className="flex flex-wrap gap-1.5">
                  {WEEK_DAYS.map((d) => {
                    const active = flashForm.recurrenceDays.includes(d.code);
                    return (
                      <button
                        type="button"
                        key={d.code}
                        onClick={() => toggleDayInForm(setFlashForm, d.code)}
                        className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
                          active ? 'bg-[#585535] text-white' : 'bg-[#efe7da] text-[#47452a]'
                        }`}
                      >
                        {d.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {flashForm.recurrenceType !== 'NONE' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Khung giờ bắt đầu</label>
                    <input
                      type="time"
                      value={flashForm.startTimeOfDay}
                      onChange={(e) => setFlashForm({ ...flashForm, startTimeOfDay: e.target.value })}
                      className="w-full px-3 py-1.5 bg-white border border-[#dcd2c0] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Khung giờ kết thúc</label>
                    <input
                      type="time"
                      value={flashForm.endTimeOfDay}
                      onChange={(e) => setFlashForm({ ...flashForm, endTimeOfDay: e.target.value })}
                      className="w-full px-3 py-1.5 bg-white border border-[#dcd2c0] rounded-lg"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Chọn sản phẩm hoặc danh mục tham gia Flash Sale */}
            <div className="bg-[#fcfaf6] border border-[#e3dacb] rounded-xl p-3.5 space-y-2.5">
              <label className="block font-bold text-[#47452a]">
                Danh sách sản phẩm hoặc danh mục tham gia Flash Sale
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <select
                  value={selectedTargetIdx}
                  onChange={(e) => setSelectedTargetIdx(e.target.value)}
                  className="sm:col-span-7 px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg"
                >
                  <option value="">-- Chọn sản phẩm hoa hoặc danh mục --</option>
                  {targets.map((t, idx) => (
                    <option key={idx} value={idx}>
                      [{t.targetType === 'CATEGORY' ? 'Danh mục' : 'Sản phẩm'}] {t.targetName}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min="1"
                  value={itemStockLimit}
                  onChange={(e) => setItemStockLimit(e.target.value)}
                  placeholder="SL suất sale (tùy chọn)"
                  className="sm:col-span-3 px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg"
                />
                <button
                  type="button"
                  onClick={handleAddTargetToFlashSale}
                  className="sm:col-span-2 py-2 rounded-lg bg-[#585535] text-white font-bold cursor-pointer"
                >
                  + Thêm
                </button>
              </div>

              <div className="space-y-1.5">
                {flashForm.items.map((it, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between bg-[#efe7da] px-3 py-1.5 rounded-lg"
                  >
                    <span>
                      <strong>[{it.targetType === 'CATEGORY' ? 'Danh mục' : 'Sản phẩm'}]</strong>{' '}
                      {it.targetName}
                      {it.stockLimit ? ` • Suất ưu đãi: ${it.stockLimit}` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setFlashForm((prev) => ({
                          ...prev,
                          items: prev.items.filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-rose-700 hover:text-rose-900 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setFlashModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#efe7da] text-[#47452a] font-semibold cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#585535] text-white font-bold cursor-pointer"
              >
                Lưu Flash Sale
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}