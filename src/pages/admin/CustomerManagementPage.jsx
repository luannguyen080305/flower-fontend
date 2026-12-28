import { useState, useEffect, useCallback } from 'react';
import axiosClient from '../../api/axiosClient';
import {
  Search,
  Crown,
  Award,
  Star,
  User,
  UserPlus,
  Phone,
  Mail,
  MapPin,
  RefreshCw,
  Sparkles,
  ShoppingBag,
  Ticket,
  History,
  MessageSquareHeart,
  X,
  CheckCircle2,
  Sliders,
  Gift,
  ShieldAlert,
} from 'lucide-react';

const formatCurrency = (val) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(val || 0));

const formatDateTime = (iso) => {
  if (!iso) return 'Chưa phát sinh đơn hợp lệ';
  const d = new Date(iso);
  return (
    d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) +
    ' • ' +
    d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
  );
};

const TIER_BADGE = {
  GUEST: {
    label: 'Khách không tài khoản',
    badge: 'bg-orange-50 text-orange-800 border-orange-200',
    icon: UserPlus,
  },
  STANDARD: {
    label: 'Thường',
    badge: 'bg-stone-200 text-stone-800 border-stone-300',
    icon: User,
  },
  SILVER: {
    label: 'Bạc',
    badge: 'bg-slate-200 text-slate-800 border-slate-300',
    icon: Star,
  },
  GOLD: {
    label: 'Vàng',
    badge: 'bg-amber-100 text-amber-800 border-amber-300',
    icon: Award,
  },
  VIP: {
    label: 'VIP',
    badge: 'bg-purple-100 text-purple-900 border-purple-300',
    icon: Crown,
  },
};

export default function CustomerManagementPage() {
  const [activeTab, setActiveTab] = useState('CUSTOMERS');
  const [customers, setCustomers] = useState([]);
  const [tierConfigs, setTierConfigs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Bộ lọc danh sách khách hàng
  const [keyword, setKeyword] = useState('');
  const [accountTypeFilter, setAccountTypeFilter] = useState('ALL'); // 'ALL' | 'REGISTERED' | 'GUEST'
  const [tierFilter, setTierFilter] = useState('ALL');

  // Modal chi tiết khách hàng
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [detailSubTab, setDetailSubTab] = useState('ORDERS');

  // Form ghi chú chăm sóc, điều chỉnh hạng & chuyển đổi khách vãng lai
  const [noteTag, setNoteTag] = useState('Sở thích hoa');
  const [noteContent, setNoteContent] = useState('');
  const [manualTier, setManualTier] = useState('GOLD');
  const [manualReason, setManualReason] = useState('');
  const [editProfileForm, setEditProfileForm] = useState({ fullName: '', phone: '', address: '' });
  const [convertEmail, setConvertEmail] = useState('');
  const [converting, setConverting] = useState(false);

  const fetchCustomersAndConfigs = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const params = {};
      if (keyword.trim()) params.keyword = keyword.trim();
      if (accountTypeFilter !== 'ALL') params.accountType = accountTypeFilter;
      if (tierFilter !== 'ALL') params.tier = tierFilter;

      const [custRes, cfgRes] = await Promise.all([
        axiosClient.get('/admin/customers', { params }),
        axiosClient.get('/admin/customers/tier-configs'),
      ]);
      setCustomers(Array.isArray(custRes.data) ? custRes.data : []);
      setTierConfigs(Array.isArray(cfgRes.data) ? cfgRes.data : []);
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message ||
          'Chỉ tài khoản Quản trị viên (ADMIN) được cấp quyền mới có thể xem dữ liệu CRM khách hàng.'
      );
    } finally {
      setLoading(false);
    }
  }, [keyword, accountTypeFilter, tierFilter]);

  useEffect(() => {
    fetchCustomersAndConfigs();
  }, [fetchCustomersAndConfigs]);

  const handleSyncAutoUpgrade = async () => {
    setSyncing(true);
    try {
      const res = await axiosClient.post('/admin/customers/sync-tiers');
      alert(
        `Đã đối soát chi tiêu hợp lệ cho ${res.data.totalCustomersChecked} thành viên. Tự động nâng hạng: ${res.data.upgradedCount} khách.`
      );
      await fetchCustomersAndConfigs();
    } catch (err) {
      alert(err.response?.data?.message || 'Lỗi khi đồng bộ nâng hạng tự động.');
    } finally {
      setSyncing(false);
    }
  };

  const openCustomerDetail = async (customerKey) => {
    try {
      const res = await axiosClient.get(`/admin/customers/profile/${encodeURIComponent(customerKey)}`);
      setSelectedDetail(res.data);
      setEditProfileForm({
        fullName: res.data.profile.fullName || '',
        phone: res.data.profile.phone || '',
        address: res.data.profile.address || '',
      });
      setConvertEmail('');
      setManualTier(
        res.data.profile.membershipTier === 'GUEST' ? 'STANDARD' : res.data.profile.membershipTier || 'STANDARD'
      );
      setManualReason('');
      setDetailSubTab('ORDERS');
      setDetailModalOpen(true);
    } catch (err) {
      alert(err.response?.data?.message || 'Không thể tải chi tiết khách hàng.');
    }
  };

  const refreshSelectedDetail = async (customerKey) => {
    const res = await axiosClient.get(`/admin/customers/profile/${encodeURIComponent(customerKey)}`);
    setSelectedDetail(res.data);
    await fetchCustomersAndConfigs();
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!selectedDetail || !selectedDetail.profile.userId) return;
    try {
      await axiosClient.put(`/admin/customers/${selectedDetail.profile.userId}`, editProfileForm);
      await refreshSelectedDetail(selectedDetail.profile.customerKey);
      alert('Đã cập nhật thông tin liên hệ khách hàng.');
    } catch (err) {
      alert(err.response?.data?.message || 'Lỗi cập nhật thông tin khách hàng.');
    }
  };

  const handleConvertGuestToMember = async (e) => {
    e.preventDefault();
    if (!selectedDetail) return;
    const phoneKey = selectedDetail.profile.customerKey.replace(/^G-/, '');
    setConverting(true);
    try {
      const res = await axiosClient.post(`/admin/customers/guests/${encodeURIComponent(phoneKey)}/convert`, {
        fullName: selectedDetail.profile.fullName,
        email: convertEmail.trim(),
        address: selectedDetail.profile.address,
      });
      setSelectedDetail(res.data);
      await fetchCustomersAndConfigs();
      alert(
        `Đã tạo tài khoản thành viên chính thức và đồng bộ hạng: ${res.data.profile.tierName}!`
      );
    } catch (err) {
      alert(err.response?.data?.message || 'Không thể chuyển đổi khách vãng lai thành thành viên.');
    } finally {
      setConverting(false);
    }
  };

  const handleAddCareNote = async (e) => {
    e.preventDefault();
    if (!selectedDetail || !noteContent.trim()) return;
    try {
      await axiosClient.post(
        `/admin/customers/profile/${encodeURIComponent(selectedDetail.profile.customerKey)}/care-notes`,
        {
          tag: noteTag,
          noteContent: noteContent.trim(),
        }
      );
      setNoteContent('');
      await refreshSelectedDetail(selectedDetail.profile.customerKey);
    } catch (err) {
      alert(err.response?.data?.message || 'Không thể lưu ghi chú chăm sóc.');
    }
  };

  const handleManualTierAdjust = async (e) => {
    e.preventDefault();
    if (!selectedDetail || !selectedDetail.profile.userId || !manualReason.trim()) return;
    try {
      await axiosClient.post(`/admin/customers/${selectedDetail.profile.userId}/adjust-tier`, {
        targetTier: manualTier,
        reason: manualReason.trim(),
      });
      setManualReason('');
      await refreshSelectedDetail(selectedDetail.profile.customerKey);
    } catch (err) {
      alert(err.response?.data?.message || 'Không thể thay đổi hạng thành viên.');
    }
  };

  const handleIssuePerkVoucher = async () => {
    if (!selectedDetail || !selectedDetail.profile.userId) return;
    try {
      const res = await axiosClient.post(
        `/admin/customers/${selectedDetail.profile.userId}/issue-perk-voucher`
      );
      alert(
        `Đã phát hành mã ưu đãi đơn tiếp theo: ${res.data.voucherCode} (Giảm ${formatCurrency(
          res.data.discountAmount
        )})!`
      );
      await refreshSelectedDetail(selectedDetail.profile.customerKey);
    } catch (err) {
      alert(err.response?.data?.message || 'Không thể cấp voucher ưu đãi.');
    }
  };

  const handleSaveTierConfig = async (cfg) => {
    try {
      await axiosClient.put(`/admin/customers/tier-configs/${cfg.id}`, cfg);
      alert(`Đã lưu cấu hình ngưỡng cho ${cfg.tierName}!`);
      await fetchCustomersAndConfigs();
    } catch (err) {
      alert(err.response?.data?.message || 'Lỗi lưu cấu hình hạng thành viên.');
    }
  };

  // Thống kê tổng quan CRM
  const registeredCount = customers.filter((c) => c.customerType === 'REGISTERED').length;
  const guestCount = customers.filter((c) => c.customerType === 'GUEST').length;
  const totalValidRevenue = customers.reduce(
    (sum, c) => sum + Number(c.validTotalSpent || 0),
    0
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div>
          <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#47452a]">
            Customer Management – Hồ sơ khách hàng & Thành viên (CRM)
          </h1>
          <p className="text-xs text-[#6e6b4b] mt-1">
            Quản lý cả thành viên có tài khoản lẫn khách đặt nhanh theo SĐT • Tự động gộp doanh số hợp lệ & nâng hạng
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex bg-[#efe7da] p-1 rounded-xl border border-[#dcd2c0] text-xs font-semibold">
            <button
              onClick={() => setActiveTab('CUSTOMERS')}
              className={`px-3.5 py-1.5 rounded-lg cursor-pointer transition ${
                activeTab === 'CUSTOMERS' ? 'bg-[#585535] text-white' : 'text-[#555236]'
              }`}
            >
              Danh sách khách hàng ({customers.length})
            </button>
            <button
              onClick={() => setActiveTab('POLICY')}
              className={`px-3.5 py-1.5 rounded-lg cursor-pointer transition flex items-center gap-1 ${
                activeTab === 'POLICY' ? 'bg-[#585535] text-white' : 'text-[#555236]'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" /> Chính sách & Ngưỡng hạng
            </button>
          </div>

          <button
            onClick={handleSyncAutoUpgrade}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#585535] hover:bg-[#464429] text-white text-xs font-bold shadow-xs cursor-pointer"
          >
            <Sparkles className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Đang đối soát...' : 'Đối soát & Tự động nâng hạng'}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-xs px-4 py-3 rounded-xl flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 3 Thẻ KPI nhanh */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-4">
          <div className="text-xs font-semibold text-[#6e6b4b]">Tổng khách hàng trên hệ thống</div>
          <div className="text-2xl font-bold text-[#3b3922] mt-1">{customers.length} khách</div>
          <div className="text-[11px] text-[#7a7656] mt-1">
            {registeredCount} có tài khoản • {guestCount} đặt nhanh chưa ĐK
          </div>
        </div>

        <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-4">
          <div className="text-xs font-semibold text-[#6e6b4b]">Khách đặt nhanh chưa có tài khoản</div>
          <div className="text-2xl font-bold text-orange-800 mt-1">{guestCount} khách vãng lai</div>
          <div className="text-[11px] text-[#7a7656] mt-1">
            Gom nhóm theo SĐT • Có thể nâng cấp lên thành viên 1 chạm
          </div>
        </div>

        <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-4">
          <div className="text-xs font-semibold text-[#6e6b4b]">Tổng doanh số hợp lệ tích lũy</div>
          <div className="text-2xl font-bold text-[#585535] mt-1">{formatCurrency(totalValidRevenue)}</div>
          <div className="text-[11px] text-[#7a7656] mt-1">Đã loại trừ các đơn hủy / hoàn tiền</div>
        </div>
      </div>

      {/* ==================== TAB 1: DANH SÁCH KHÁCH HÀNG ==================== */}
      {activeTab === 'CUSTOMERS' ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-[#f8f3eb] p-4 rounded-2xl border border-[#e3dacb]">
            <div className="relative md:col-span-5">
              <Search className="w-4 h-4 text-[#8a8668] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm khách hàng theo tên, số điện thoại, email..."
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl text-[#3b3922]"
              />
            </div>

            <select
              value={accountTypeFilter}
              onChange={(e) => setAccountTypeFilter(e.target.value)}
              className="md:col-span-3 px-3 py-2 text-xs sm:text-sm bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl text-[#3b3922]"
            >
              <option value="ALL">Tất cả hình thức đặt</option>
              <option value="REGISTERED">Thành viên có tài khoản</option>
              <option value="GUEST">Khách đặt không tài khoản</option>
            </select>

            <select
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value)}
              className="md:col-span-2 px-3 py-2 text-xs sm:text-sm bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl text-[#3b3922]"
            >
              <option value="ALL">Tất cả hạng</option>
              <option value="STANDARD">Hạng Thường</option>
              <option value="SILVER">Hạng Bạc</option>
              <option value="GOLD">Hạng Vàng</option>
              <option value="VIP">Hạng VIP</option>
              <option value="GUEST">Khách chưa ĐK</option>
            </select>

            <button
              onClick={fetchCustomersAndConfigs}
              className="md:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#fcfaf6] border border-[#dcd2c0] text-xs font-semibold text-[#585535] hover:bg-[#efe7da] cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
            </button>
          </div>

          <div className="bg-[#f8f3eb] rounded-2xl border border-[#e3dacb] overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#efe7da] border-b border-[#dcd2c0] text-xs font-bold text-[#47452a] uppercase">
                  <th className="py-3 px-4">Khách hàng & Liên hệ</th>
                  <th className="py-3 px-4">Phân loại & Hạng thành viên</th>
                  <th className="py-3 px-4">Đơn hàng & Chi tiêu hợp lệ</th>
                  <th className="py-3 px-4">Mua gần nhất & Ghi chú</th>
                  <th className="py-3 px-4 text-right">Hồ sơ CRM</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e3dacb] text-xs bg-[#fcfaf6]">
                {customers.map((c) => {
                  const tierMeta = TIER_BADGE[c.membershipTier] || TIER_BADGE.STANDARD;
                  const TierIcon = tierMeta.icon;
                  const isGuest = c.customerType === 'GUEST';

                  return (
                    <tr key={c.customerKey} className="hover:bg-[#f8f3eb]">
                      <td className="py-3 px-4 space-y-1">
                        <div className="font-bold text-sm text-[#3b3922]">{c.fullName}</div>
                        <div className="flex flex-wrap items-center gap-3 text-[#555236]">
                          <span className="inline-flex items-center gap-1">
                            <Phone className="w-3 h-3" /> {c.phone}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Mail className="w-3 h-3" /> {c.email}
                          </span>
                        </div>
                        {c.address && (
                          <div className="text-[11px] text-[#6e6b4b] flex items-center gap-1">
                            <MapPin className="w-3 h-3 shrink-0" /> {c.address}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 space-y-1.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-bold ${tierMeta.badge}`}
                        >
                          <TierIcon className="w-3.5 h-3.5" /> {c.tierName}
                        </span>
                        {isGuest ? (
                          <div className="text-[11px] text-orange-700 font-medium">
                            Đủ điều kiện lên: <strong>{c.qualifiedTierName}</strong>
                          </div>
                        ) : (
                          <div className="text-[11px] text-[#6e6b4b]">
                            Ưu đãi đơn kế: <strong>Giảm {formatCurrency(c.nextOrderPerkAmount)}</strong>
                            {c.freeShippingPerk && ' + Freeship'}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 space-y-1">
                        <div className="font-extrabold text-sm text-[#585535]">
                          {formatCurrency(c.validTotalSpent)}
                        </div>
                        <div className="text-[#47452a]">
                          <strong>{c.validOrderCount}</strong> đơn hợp lệ
                          {c.excludedOrderCount > 0 && (
                            <span className="text-[#8a8668]"> ({c.excludedOrderCount} đơn hủy/chưa hoàn tất)</span>
                          )}
                        </div>
                        {!isGuest && Number(c.amountToNextTier) > 0 && (
                          <div className="text-[10.5px] text-[#6e6b4b]">
                            Còn thiếu {formatCurrency(c.amountToNextTier)} lên {c.nextTierName}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 max-w-xs space-y-1">
                        <div className="text-[#47452a] font-medium">
                          {formatDateTime(c.lastPurchaseAt)}
                        </div>
                        {c.latestCareNote && (
                          <div className="text-[11px] text-[#6e6b4b] italic line-clamp-2">
                            “{c.latestCareNote}”
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => openCustomerDetail(c.customerKey)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#efe7da] hover:bg-[#e3d8c3] border border-[#d6ccb9] text-[#3b3922] font-semibold cursor-pointer"
                        >
                          Xem chi tiết
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {customers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-[#7a7656]">
                      Không tìm thấy hồ sơ khách hàng nào phù hợp.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        /* ==================== TAB 2: CẤU HÌNH CHÍNH SÁCH & NGƯỠNG HẠNG ==================== */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {tierConfigs.map((cfg, idx) => (
            <div
              key={cfg.id}
              className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 space-y-3 text-xs shadow-xs"
            >
              <div className="flex items-center justify-between border-b border-[#e3dacb] pb-2.5">
                <div>
                  <span className="text-[10.5px] font-mono uppercase text-[#6e6b4b]">
                    Cấp độ #{cfg.tierOrder} • {cfg.tierCode}
                  </span>
                  <h3 className="font-serif-editorial text-xl font-bold text-[#3b3922]">
                    {cfg.tierName}
                  </h3>
                </div>
                <label className="inline-flex items-center gap-1.5 font-semibold text-[#585535] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(cfg.freeShipping)}
                    onChange={(e) => {
                      const next = [...tierConfigs];
                      next[idx].freeShipping = e.target.checked;
                      setTierConfigs(next);
                    }}
                    className="accent-[#585535] w-4 h-4"
                  />
                  Miễn phí vận chuyển
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-[#fcfaf6] p-3.5 rounded-xl border border-[#e3dacb]">
                <div>
                  <label className="block font-bold text-[#47452a] mb-1">
                    Ngưỡng chi tiêu (VNĐ)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={cfg.minValidSpent}
                    onChange={(e) => {
                      const next = [...tierConfigs];
                      next[idx].minValidSpent = Number(e.target.value);
                      setTierConfigs(next);
                    }}
                    className="w-full px-2.5 py-1.5 bg-white border border-[#dcd2c0] rounded-lg font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#47452a] mb-1">
                    Giảm đơn tiếp theo
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={cfg.nextOrderDiscountAmount}
                    onChange={(e) => {
                      const next = [...tierConfigs];
                      next[idx].nextOrderDiscountAmount = Number(e.target.value);
                      setTierConfigs(next);
                    }}
                    className="w-full px-2.5 py-1.5 bg-white border border-[#dcd2c0] rounded-lg font-bold text-[#585535]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#47452a] mb-1">
                    Đơn tối thiểu áp dụng
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={cfg.minOrderForPerk}
                    onChange={(e) => {
                      const next = [...tierConfigs];
                      next[idx].minOrderForPerk = Number(e.target.value);
                      setTierConfigs(next);
                    }}
                    className="w-full px-2.5 py-1.5 bg-white border border-[#dcd2c0] rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#47452a] mb-1">Mô tả quyền lợi hiển thị</label>
                <input
                  type="text"
                  value={cfg.benefitsDescription || ''}
                  onChange={(e) => {
                    const next = [...tierConfigs];
                    next[idx].benefitsDescription = e.target.value;
                    setTierConfigs(next);
                  }}
                  className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-lg"
                />
              </div>

              <div className="flex justify-end">
                <button
                  onClick={() => handleSaveTierConfig(cfg)}
                  className="px-4 py-2 rounded-xl bg-[#585535] hover:bg-[#464429] text-white font-bold cursor-pointer"
                >
                  Lưu chính sách hạng {cfg.tierName}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ==================== MODAL CHI TIẾT HỒ SƠ KHÁCH HÀNG ==================== */}
      {detailModalOpen && selectedDetail && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-[#f8f3eb] border border-[#dcd2c0] rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-5 shadow-2xl text-xs">
            {/* Header Modal */}
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#e3dacb] pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-serif-editorial text-2xl font-bold text-[#3b3922]">
                    {selectedDetail.profile.fullName}
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#585535] text-white font-bold text-[11px]">
                    {selectedDetail.profile.tierName}
                  </span>
                </div>
                <p className="text-[#6e6b4b] mt-1">
                  {selectedDetail.profile.phone} • {selectedDetail.profile.email} • Chi tiêu hợp lệ:{' '}
                  <strong className="text-[#3b3922]">
                    {formatCurrency(selectedDetail.profile.validTotalSpent)}
                  </strong>
                </p>
              </div>

              <div className="flex items-center gap-2">
                {selectedDetail.profile.customerType === 'REGISTERED' && (
                  <button
                    onClick={handleIssuePerkVoucher}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer"
                  >
                    <Gift className="w-4 h-4" />
                    Cấp ưu đãi đơn tiếp theo ({formatCurrency(selectedDetail.profile.nextOrderPerkAmount)})
                  </button>
                )}

                <button
                  onClick={() => setDetailModalOpen(false)}
                  className="p-2 rounded-xl bg-[#efe7da] text-[#47452a] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Nếu là khách đặt nhanh chưa đăng ký: hiển thị hộp chuyển đổi sang tài khoản thành viên */}
            {selectedDetail.profile.customerType === 'GUEST' ? (
              <form
                onSubmit={handleConvertGuestToMember}
                className="bg-orange-50/90 border border-orange-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-0.5 max-w-lg">
                  <div className="font-bold text-orange-900">
                    Khách đặt đơn không tài khoản • Đủ điều kiện lên: {selectedDetail.profile.qualifiedTierName}
                  </div>
                  <div className="text-[11px] text-orange-800">
                    Tạo tài khoản thành viên sẽ tự động gộp toàn bộ {selectedDetail.orders.length} đơn cũ và đồng bộ hạng thành viên cho khách.
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="email"
                    value={convertEmail}
                    onChange={(e) => setConvertEmail(e.target.value)}
                    placeholder="Email khách (bỏ trống sẽ tự tạo)"
                    className="px-3 py-2 bg-white border border-orange-300 rounded-lg text-xs"
                  />
                  <button
                    type="submit"
                    disabled={converting}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#585535] hover:bg-[#464429] text-white font-bold cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    {converting ? 'Đang tạo...' : 'Nâng cấp thành Thành viên'}
                  </button>
                </div>
              </form>
            ) : (
              /* Form cập nhật thông tin liên hệ nhanh cho thành viên */
              <form
                onSubmit={handleSaveProfile}
                className="grid grid-cols-1 md:grid-cols-12 gap-2.5 bg-[#fcfaf6] p-3.5 rounded-xl border border-[#e3dacb]"
              >
                <input
                  type="text"
                  value={editProfileForm.fullName}
                  onChange={(e) => setEditProfileForm({ ...editProfileForm, fullName: e.target.value })}
                  placeholder="Họ và tên"
                  className="md:col-span-3 px-3 py-1.5 bg-white border border-[#dcd2c0] rounded-lg font-semibold"
                />
                <input
                  type="text"
                  value={editProfileForm.phone}
                  onChange={(e) => setEditProfileForm({ ...editProfileForm, phone: e.target.value })}
                  placeholder="Số điện thoại"
                  className="md:col-span-3 px-3 py-1.5 bg-white border border-[#dcd2c0] rounded-lg"
                />
                <input
                  type="text"
                  value={editProfileForm.address}
                  onChange={(e) => setEditProfileForm({ ...editProfileForm, address: e.target.value })}
                  placeholder="Địa chỉ giao hàng mặc định"
                  className="md:col-span-4 px-3 py-1.5 bg-white border border-[#dcd2c0] rounded-lg"
                />
                <button
                  type="submit"
                  className="md:col-span-2 py-1.5 rounded-lg bg-[#585535] text-white font-bold cursor-pointer"
                >
                  Lưu liên hệ
                </button>
              </form>
            )}

            {/* Sub-tabs trong hồ sơ khách */}
            <div className="flex flex-wrap gap-1.5 bg-[#efe7da] p-1 rounded-xl border border-[#dcd2c0] font-semibold">
              <button
                onClick={() => setDetailSubTab('ORDERS')}
                className={`px-3 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer ${
                  detailSubTab === 'ORDERS' ? 'bg-[#585535] text-white' : 'text-[#555236]'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" /> Lịch sử mua hàng ({selectedDetail.orders.length})
              </button>

              {selectedDetail.profile.customerType === 'REGISTERED' && (
                <>
                  <button
                    onClick={() => setDetailSubTab('VOUCHERS')}
                    className={`px-3 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer ${
                      detailSubTab === 'VOUCHERS' ? 'bg-[#585535] text-white' : 'text-[#555236]'
                    }`}
                  >
                    <Ticket className="w-3.5 h-3.5" /> Voucher & Ưu đãi ({selectedDetail.voucherHistory.length})
                  </button>
                  <button
                    onClick={() => setDetailSubTab('TIER_LOGS')}
                    className={`px-3 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer ${
                      detailSubTab === 'TIER_LOGS' ? 'bg-[#585535] text-white' : 'text-[#555236]'
                    }`}
                  >
                    <History className="w-3.5 h-3.5" /> Lịch sử thay đổi hạng ({selectedDetail.tierLogs.length})
                  </button>
                </>
              )}

              <button
                onClick={() => setDetailSubTab('NOTES')}
                className={`px-3 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer ${
                  detailSubTab === 'NOTES' ? 'bg-[#585535] text-white' : 'text-[#555236]'
                }`}
              >
                <MessageSquareHeart className="w-3.5 h-3.5" /> Ghi chú chăm sóc ({selectedDetail.careNotes.length})
              </button>
            </div>

            {/* Nội dung từng Sub-tab */}
            {detailSubTab === 'ORDERS' && (
              <div className="bg-[#fcfaf6] border border-[#e3dacb] rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#efe7da] border-b border-[#dcd2c0] font-bold text-[#47452a]">
                      <th className="py-2.5 px-3">Mã đơn & Ngày đặt</th>
                      <th className="py-2.5 px-3">Sản phẩm</th>
                      <th className="py-2.5 px-3">Giá trị đơn</th>
                      <th className="py-2.5 px-3">Trạng thái & Tính tích lũy</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e3dacb]">
                    {selectedDetail.orders.map((o) => (
                      <tr key={o.orderId}>
                        <td className="py-2.5 px-3">
                          <div className="font-mono font-bold">#{o.orderCode}</div>
                          <div className="text-[11px] text-[#6e6b4b]">{formatDateTime(o.createdAt)}</div>
                        </td>
                        <td className="py-2.5 px-3 max-w-xs">{o.itemsSummary || 'Đơn hoa tươi'}</td>
                        <td className="py-2.5 px-3 font-bold">{formatCurrency(o.finalAmount)}</td>
                        <td className="py-2.5 px-3">
                          {o.countedAsValidSpend ? (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10.5px]">
                              ✓ Hợp lệ (Đã tính tích lũy)
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold text-[10.5px]">
                              ✕ {o.status} / {o.paymentStatus} (Không tính)
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {detailSubTab === 'VOUCHERS' && (
              <div className="bg-[#fcfaf6] border border-[#e3dacb] rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#efe7da] border-b border-[#dcd2c0] font-bold text-[#47452a]">
                      <th className="py-2.5 px-3">Mã Voucher</th>
                      <th className="py-2.5 px-3">Mức giảm</th>
                      <th className="py-2.5 px-3">Đơn áp dụng</th>
                      <th className="py-2.5 px-3">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e3dacb]">
                    {selectedDetail.voucherHistory.map((v) => (
                      <tr key={v.id}>
                        <td className="py-2.5 px-3 font-mono font-bold text-[#585535]">{v.voucherCode}</td>
                        <td className="py-2.5 px-3 font-bold">{formatCurrency(v.discountAmount)}</td>
                        <td className="py-2.5 px-3">{v.orderCode || '--'}</td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                              v.status === 'USED'
                                ? 'bg-stone-200 text-stone-700'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {v.status === 'USED' ? 'Đã sử dụng' : 'Sẵn sàng cho đơn kế tiếp'}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {selectedDetail.voucherHistory.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-[#7a7656]">
                          Chưa có lịch sử sử dụng voucher. Bạn có thể bấm nút “Cấp ưu đãi đơn tiếp theo” phía trên.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {detailSubTab === 'TIER_LOGS' && (
              <div className="space-y-4">
                <form
                  onSubmit={handleManualTierAdjust}
                  className="grid grid-cols-1 md:grid-cols-12 gap-2.5 bg-[#fcfaf6] p-3.5 rounded-xl border border-[#e3dacb]"
                >
                  <select
                    value={manualTier}
                    onChange={(e) => setManualTier(e.target.value)}
                    className="md:col-span-3 px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg font-bold"
                  >
                    <option value="STANDARD">Hạng Thường</option>
                    <option value="SILVER">Hạng Bạc</option>
                    <option value="GOLD">Hạng Vàng</option>
                    <option value="VIP">Hạng VIP</option>
                  </select>
                  <input
                    required
                    type="text"
                    value={manualReason}
                    onChange={(e) => setManualReason(e.target.value)}
                    placeholder="Lý do điều chỉnh hạng (VD: Khách đặt hợp đồng hoa sự kiện)..."
                    className="md:col-span-6 px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg"
                  />
                  <button
                    type="submit"
                    className="md:col-span-3 py-2 rounded-lg bg-[#585535] text-white font-bold cursor-pointer"
                  >
                    Cập nhật hạng & Ghi log
                  </button>
                </form>

                <div className="space-y-2">
                  {selectedDetail.tierLogs.map((log) => (
                    <div
                      key={log.id}
                      className="bg-[#fcfaf6] border border-[#e3dacb] rounded-xl p-3 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-bold text-[#3b3922]">
                          {log.fromTier} → <span className="text-[#585535]">{log.toTier}</span>{' '}
                          <span className="text-[10.5px] font-normal text-[#6e6b4b]">
                            ({log.changeType === 'AUTO_UPGRADE' ? 'Tự động nâng hạng' : 'Điều chỉnh thủ công'})
                          </span>
                        </div>
                        <div className="text-[#555236] mt-0.5">{log.reason}</div>
                      </div>
                      <div className="text-right text-[11px] text-[#6e6b4b]">
                        <div>Bởi: <strong>{log.changedByName}</strong></div>
                        <div>{formatDateTime(log.createdAt)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {detailSubTab === 'NOTES' && (
              <div className="space-y-4">
                <form
                  onSubmit={handleAddCareNote}
                  className="grid grid-cols-1 md:grid-cols-12 gap-2.5 bg-[#fcfaf6] p-3.5 rounded-xl border border-[#e3dacb]"
                >
                  <select
                    value={noteTag}
                    onChange={(e) => setNoteTag(e.target.value)}
                    className="md:col-span-3 px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg font-semibold"
                  >
                    <option value="Sở thích hoa">🌸 Sở thích hoa</option>
                    <option value="Dịp kỷ niệm">🎂 Dịp kỷ niệm</option>
                    <option value="Lưu ý giao nhận">🚚 Lưu ý giao nhận</option>
                    <option value="Chăm sóc chung">💬 Chăm sóc chung</option>
                  </select>
                  <input
                    required
                    type="text"
                    value={noteContent}
                    onChange={(e) => setNoteContent(e.target.value)}
                    placeholder="Nhập ghi chú chăm sóc khách hàng..."
                    className="md:col-span-7 px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg"
                  />
                  <button
                    type="submit"
                    className="md:col-span-2 py-2 rounded-lg bg-[#585535] text-white font-bold cursor-pointer inline-flex items-center justify-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Lưu
                  </button>
                </form>

                <div className="space-y-2">
                  {selectedDetail.careNotes.map((n) => (
                    <div key={n.id} className="bg-[#fcfaf6] border border-[#e3dacb] rounded-xl p-3 space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-[#6e6b4b]">
                        <span className="px-2 py-0.5 rounded bg-[#efe7da] text-[#3b3922] font-bold">
                          {n.tag}
                        </span>
                        <span>
                          {n.createdByName} • {formatDateTime(n.createdAt)}
                        </span>
                      </div>
                      <p className="text-[#3b3922]">{n.noteContent}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}