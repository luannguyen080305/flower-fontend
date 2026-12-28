import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  MapPin,
  Award,
  Package,
  Gift,
  ShieldCheck,
  LogOut,
  Loader2,
  Plus,
  Pencil,
  Trash2,
  Star,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  ArrowRight,
  CalendarDays,
  Tag,
  Phone,
  Mail,
  Lock,
  X,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';

const EMPTY_ADDRESS = {
  label: 'Nhà riêng',
  recipientName: '',
  recipientPhone: '',
  province: '',
  district: '',
  ward: '',
  addressLine: '',
  note: '',
  defaultAddress: false,
};

const TABS = [
  { key: 'PROFILE', label: 'Hồ sơ', icon: User },
  { key: 'ADDRESSES', label: 'Địa chỉ giao hàng', icon: MapPin },
  { key: 'MEMBERSHIP', label: 'Hạng & Ưu đãi', icon: Award },
  { key: 'ORDERS', label: 'Lịch sử đơn hàng', icon: Package },
  { key: 'OCCASIONS', label: 'Ngày đặc biệt', icon: Gift },
  { key: 'SECURITY', label: 'Đổi mật khẩu', icon: ShieldCheck },
];

const formatVnd = (val) => `${Number(val || 0).toLocaleString('vi-VN')}đ`;

const formatDate = (val) => {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleDateString('vi-VN');
};

export default function AccountPage() {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('PROFILE');
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Profile form
  const [profileForm, setProfileForm] = useState({ fullName: '', phone: '' });
  const [savingProfile, setSavingProfile] = useState(false);

  // Address form
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [addressForm, setAddressForm] = useState(EMPTY_ADDRESS);
  const [savingAddress, setSavingAddress] = useState(false);
  const [addressBusyId, setAddressBusyId] = useState(null);

  // Password form
  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPwd, setShowPwd] = useState({ current: false, next: false, confirm: false });
  const [savingPwd, setSavingPwd] = useState(false);

  const clearAlerts = () => {
    setErrorMsg('');
    setSuccessMsg('');
  };

  const fetchDashboard = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await axiosClient.get('/account/profile');
      const data = res.data;
      setDashboard(data);
      setProfileForm({
        fullName: data?.profile?.fullName || '',
        phone: data?.profile?.phone || '',
      });
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Không tải được thông tin tài khoản.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    clearAlerts();
    setSavingProfile(true);
    try {
      const res = await axiosClient.put('/account/profile', {
        fullName: profileForm.fullName.trim(),
        phone: profileForm.phone.trim(),
      });
      const updatedProfile = res.data?.profile;
      setDashboard((prev) => (prev ? { ...prev, profile: updatedProfile } : prev));
      if (updatedProfile && typeof updateUser === 'function') {
        updateUser({ fullName: updatedProfile.fullName, phone: updatedProfile.phone });
      }
      setSuccessMsg(res.data?.message || 'Đã cập nhật thông tin cá nhân.');
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Không thể cập nhật thông tin cá nhân.');
    } finally {
      setSavingProfile(false);
    }
  };

  const openCreateAddress = () => {
    clearAlerts();
    setEditingAddressId(null);
    setAddressForm({
      ...EMPTY_ADDRESS,
      recipientName: dashboard?.profile?.fullName || '',
      recipientPhone: dashboard?.profile?.phone || '',
      defaultAddress: (dashboard?.addresses?.length || 0) === 0,
    });
    setAddressModalOpen(true);
  };

  const openEditAddress = (addr) => {
    clearAlerts();
    setEditingAddressId(addr.id);
    setAddressForm({
      label: addr.label || '',
      recipientName: addr.recipientName || '',
      recipientPhone: addr.recipientPhone || '',
      province: addr.province || '',
      district: addr.district || '',
      ward: addr.ward || '',
      addressLine: addr.addressLine || '',
      note: addr.note || '',
      defaultAddress: Boolean(addr.defaultAddress),
    });
    setAddressModalOpen(true);
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    clearAlerts();
    setSavingAddress(true);
    try {
      if (editingAddressId) {
        await axiosClient.put(`/account/profile/addresses/${editingAddressId}`, addressForm);
        setSuccessMsg('Đã cập nhật địa chỉ giao hàng.');
      } else {
        await axiosClient.post('/account/profile/addresses', addressForm);
        setSuccessMsg('Đã thêm địa chỉ giao hàng mới.');
      }
      setAddressModalOpen(false);
      await fetchDashboard();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Không thể lưu địa chỉ giao hàng.');
    } finally {
      setSavingAddress(false);
    }
  };

  const handleSetDefault = async (addrId) => {
    clearAlerts();
    setAddressBusyId(addrId);
    try {
      await axiosClient.patch(`/account/profile/addresses/${addrId}/default`);
      setSuccessMsg('Đã cập nhật địa chỉ giao hàng mặc định.');
      await fetchDashboard();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Không thể đặt địa chỉ mặc định.');
    } finally {
      setAddressBusyId(null);
    }
  };

  const handleDeleteAddress = async (addr) => {
    if (!window.confirm(`Xóa địa chỉ "${addr.label || addr.recipientName}"?`)) return;
    clearAlerts();
    setAddressBusyId(addr.id);
    try {
      const res = await axiosClient.delete(`/account/profile/addresses/${addr.id}`);
      setSuccessMsg(res.data?.message || 'Đã xóa địa chỉ giao hàng.');
      await fetchDashboard();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Không thể xóa địa chỉ giao hàng.');
    } finally {
      setAddressBusyId(null);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    clearAlerts();
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      setErrorMsg('Mật khẩu xác nhận không khớp với mật khẩu mới.');
      return;
    }
    setSavingPwd(true);
    try {
      const res = await axiosClient.put('/account/profile/password', pwdForm);
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setSuccessMsg(res.data?.message || 'Đổi mật khẩu thành công.');
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Không thể đổi mật khẩu.');
    } finally {
      setSavingPwd(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-[760px] mx-auto px-4 sm:px-8 py-14">
        <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl p-8 sm:p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-[#EFE7D8] text-[#555638] flex items-center justify-center mx-auto">
            <User className="w-6 h-6" />
          </div>
          <h1 className="font-doflorist text-3xl font-bold text-[#393A27]">Tài khoản Do Florist</h1>
          <p className="text-xs sm:text-sm text-[#77775A] max-w-md mx-auto">
            Đăng nhập để quản lý hồ sơ, sổ địa chỉ giao hàng, hạng thành viên, lịch sử đơn hàng và các ngày đặc biệt đã lưu.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              to="/login"
              className="px-6 py-2.5 rounded-full bg-[#555638] hover:bg-[#393A27] text-[#F5EFE3] text-xs font-semibold transition"
            >
              Đăng nhập tài khoản
            </Link>
            <Link
              to="/track-order"
              className="px-6 py-2.5 rounded-full border border-[#555638] text-[#555638] hover:bg-[#EFE7D8] text-xs font-semibold transition"
            >
              Tra cứu đơn bằng mã + SĐT
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const profile = dashboard?.profile;
  const membership = dashboard?.membership;
  const addresses = dashboard?.addresses || [];
  const orders = dashboard?.orders || [];
  const occasions = dashboard?.occasions || [];
  const initialLetter = (profile?.fullName || user.fullName || user.email || 'K')
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-8 py-8 space-y-6">
      {/* Header tổng quan */}
      <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-[#555638] text-[#F5EFE3] font-doflorist text-2xl font-bold flex items-center justify-center shrink-0">
            {initialLetter}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-doflorist text-2xl sm:text-3xl font-bold text-[#393A27]">
                {profile?.fullName || user.fullName || 'Tài khoản của tôi'}
              </h1>
              {membership?.tierName && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#EFE7D8] border border-[#E8DDCA] text-[#555638] text-[11px] font-bold inline-flex items-center gap-1">
                  <Award className="w-3.5 h-3.5" />
                  Hạng {membership.tierName}
                </span>
              )}
            </div>
            <p className="text-xs text-[#77775A] mt-0.5">
              {profile?.email || user.email}
              {profile?.phone ? ` • ${profile.phone}` : ''}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#E8DDCA] hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-xs font-semibold text-[#555638] transition cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Đăng xuất</span>
        </button>
      </div>

      {/* Chỉ số nhanh */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <div className="text-[11.5px] text-[#77775A]">Tổng chi tiêu (đơn hoàn tất)</div>
            <div className="text-xl font-bold text-[#B85D3B] mt-0.5">
              {formatVnd(membership?.totalSpent)}
            </div>
          </div>
          <Award className="w-7 h-7 text-[#77775A]/60 stroke-[1.5]" />
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('ORDERS')}
          className="text-left bg-[#FAF6EE] hover:bg-[#EFE7D8]/70 border border-[#E8DDCA] rounded-2xl p-4 flex items-center justify-between transition cursor-pointer"
        >
          <div>
            <div className="text-[11.5px] text-[#77775A]">Đơn hàng của bạn</div>
            <div className="text-xl font-bold text-[#393A27] mt-0.5">
              {dashboard?.totalOrders ?? 0} đơn
              {(dashboard?.waitingApprovalOrders || 0) > 0 && (
                <span className="ml-2 text-[11px] font-semibold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                  {dashboard.waitingApprovalOrders} chờ duyệt ảnh
                </span>
              )}
            </div>
          </div>
          <Package className="w-7 h-7 text-[#77775A]/60 stroke-[1.5]" />
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('OCCASIONS')}
          className="text-left bg-[#FAF6EE] hover:bg-[#EFE7D8]/70 border border-[#E8DDCA] rounded-2xl p-4 flex items-center justify-between transition cursor-pointer"
        >
          <div>
            <div className="text-[11.5px] text-[#77775A]">Ngày đặc biệt đã lưu</div>
            <div className="text-xl font-bold text-[#393A27] mt-0.5">
              {dashboard?.totalOccasions ?? 0} dịp
              {(dashboard?.upcomingOccasionsCount || 0) > 0 && (
                <span className="ml-2 text-[11px] font-semibold text-[#B85D3B]">
                  ({dashboard.upcomingOccasionsCount} sắp tới)
                </span>
              )}
            </div>
          </div>
          <Gift className="w-7 h-7 text-[#77775A]/60 stroke-[1.5]" />
        </button>
      </div>

      {/* Thanh thông báo */}
      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl p-3 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl p-3 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map(({ key, label, icon: Icon }) => {
          const active = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                clearAlerts();
                setActiveTab(key);
              }}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
                active
                  ? 'bg-[#555638] text-[#F5EFE3]'
                  : 'bg-[#FAF6EE] border border-[#E8DDCA] text-[#393A27] hover:bg-[#EFE7D8]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {loading && !dashboard ? (
        <div className="py-12 flex items-center justify-center gap-2 text-xs text-[#77775A]">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Đang tải thông tin tài khoản...</span>
        </div>
      ) : (
        <>
          {/* TAB 1: HỒ SƠ */}
          {activeTab === 'PROFILE' && (
            <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl p-6 space-y-5">
              <div>
                <h2 className="text-base font-bold text-[#393A27]">Thông tin cá nhân</h2>
                <p className="text-xs text-[#77775A]">
                  Mọi thay đổi đều được xác thực phía máy chủ và chỉ áp dụng cho chính tài khoản của bạn.
                </p>
              </div>

              <form onSubmit={handleSaveProfile} className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#393A27]">Họ và tên</label>
                  <input
                    type="text"
                    required
                    value={profileForm.fullName}
                    onChange={(e) => setProfileForm((p) => ({ ...p, fullName: e.target.value }))}
                    className="w-full bg-white border border-[#E8DDCA] rounded-xl px-3.5 py-2.5 text-xs outline-none focus:border-[#555638]"
                    placeholder="Nhập họ và tên..."
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#393A27]">Số điện thoại</label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-[#77775A] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                      className="w-full bg-white border border-[#E8DDCA] rounded-xl pl-9 pr-3.5 py-2.5 text-xs outline-none focus:border-[#555638]"
                      placeholder="VD: 0934885193"
                    />
                  </div>
                </div>

                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-xs font-semibold text-[#393A27]">Email đăng nhập (chỉ đọc)</label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-[#77775A] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      readOnly
                      value={profile?.email || ''}
                      className="w-full bg-[#EFE7D8]/60 border border-[#E8DDCA] rounded-xl pl-9 pr-3.5 py-2.5 text-xs text-[#77775A] cursor-not-allowed"
                    />
                  </div>
                  <p className="text-[11px] text-[#77775A]">
                    Email được gắn trực tiếp với phiên xác thực tài khoản nên không chỉnh sửa trực tiếp tại đây.
                  </p>
                </div>

                <div className="md:col-span-2 flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#555638] hover:bg-[#393A27] disabled:opacity-60 text-[#F5EFE3] text-xs font-semibold transition cursor-pointer"
                  >
                    {savingProfile && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Lưu thông tin</span>
                  </button>
                  {profile?.createdAt && (
                    <span className="text-[11px] text-[#77775A]">
                      Tham gia từ: {formatDate(profile.createdAt)}
                    </span>
                  )}
                </div>
              </form>
            </div>
          )}

          {/* TAB 2: SỔ ĐỊA CHỈ GIAO HÀNG */}
          {activeTab === 'ADDRESSES' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-[#393A27]">Danh sách địa chỉ giao hàng</h2>
                  <p className="text-xs text-[#77775A]">
                    Lưu sẵn địa chỉ nhà, công ty hoặc người thân để đặt hoa nhanh hơn.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openCreateAddress}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#555638] hover:bg-[#393A27] text-[#F5EFE3] text-xs font-semibold transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm địa chỉ mới</span>
                </button>
              </div>

              {addresses.length === 0 ? (
                <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl p-10 text-center space-y-2 text-xs">
                  <MapPin className="w-9 h-9 text-[#77775A] mx-auto stroke-[1.4]" />
                  <p className="font-semibold text-[#393A27]">Bạn chưa lưu địa chỉ giao hàng nào.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-[#393A27]">{addr.recipientName}</span>
                            {addr.label && (
                              <span className="px-2 py-0.5 rounded-full bg-[#EFE7D8] text-[#555638] text-[10.5px] font-semibold">
                                {addr.label}
                              </span>
                            )}
                          </div>
                          {addr.defaultAddress && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10.5px] font-bold">
                              <Star className="w-3 h-3 fill-current" />
                              Mặc định
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#393A27]/90 font-medium">{addr.recipientPhone}</div>
                        <div className="text-xs text-[#77775A]">{addr.fullAddress}</div>
                        {addr.note && (
                          <div className="text-[11px] italic text-[#77775A]">Ghi chú: {addr.note}</div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#E8DDCA] text-[11.5px] font-semibold">
                        <button
                          type="button"
                          onClick={() => openEditAddress(addr)}
                          className="inline-flex items-center gap-1 text-[#555638] hover:underline cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Sửa</span>
                        </button>
                        {!addr.defaultAddress && (
                          <button
                            type="button"
                            disabled={addressBusyId === addr.id}
                            onClick={() => handleSetDefault(addr.id)}
                            className="inline-flex items-center gap-1 text-[#555638] hover:underline disabled:opacity-50 cursor-pointer"
                          >
                            <Star className="w-3.5 h-3.5" />
                            <span>Đặt mặc định</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={addressBusyId === addr.id}
                          onClick={() => handleDeleteAddress(addr)}
                          className="inline-flex items-center gap-1 text-rose-600 hover:underline disabled:opacity-50 ml-auto cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Xóa</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Modal thêm / sửa địa chỉ */}
              {addressModalOpen && (
                <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
                  <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto">
                    <div className="flex items-center justify-between">
                      <h3 className="font-doflorist text-xl font-bold text-[#393A27]">
                        {editingAddressId ? 'Chỉnh sửa địa chỉ' : 'Thêm địa chỉ giao hàng'}
                      </h3>
                      <button
                        type="button"
                        onClick={() => setAddressModalOpen(false)}
                        className="p-1.5 rounded-full hover:bg-[#EFE7D8] text-[#393A27] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <form onSubmit={handleSaveAddress} className="space-y-3 text-xs">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="font-semibold text-[#393A27]">Nhãn địa chỉ</label>
                          <input
                            type="text"
                            value={addressForm.label}
                            onChange={(e) => setAddressForm((p) => ({ ...p, label: e.target.value }))}
                            placeholder="Nhà riêng, Công ty..."
                            className="w-full bg-white border border-[#E8DDCA] rounded-xl px-3 py-2 outline-none focus:border-[#555638]"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="font-semibold text-[#393A27]">Người nhận *</label>
                          <input
                            type="text"
                            required
                            value={addressForm.recipientName}
                            onChange={(e) => setAddressForm((p) => ({ ...p, recipientName: e.target.value }))}
                            className="w-full bg-white border border-[#E8DDCA] rounded-xl px-3 py-2 outline-none focus:border-[#555638]"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="font-semibold text-[#393A27]">Số điện thoại người nhận *</label>
                        <input
                          type="tel"
                          required
                          value={addressForm.recipientPhone}
                          onChange={(e) => setAddressForm((p) => ({ ...p, recipientPhone: e.target.value }))}
                          className="w-full bg-white border border-[#E8DDCA] rounded-xl px-3 py-2 outline-none focus:border-[#555638]"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <label className="font-semibold text-[#393A27]">Tỉnh / Thành</label>
                          <input
                            type="text"
                            value={addressForm.province}
                            onChange={(e) => setAddressForm((p) => ({ ...p, province: e.target.value }))}
                            placeholder="Đà Nẵng"
                            className="w-full bg-white border border-[#E8DDCA] rounded-xl px-3 py-2 outline-none focus:border-[#555638]"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="font-semibold text-[#393A27]">Quận / Huyện</label>
                          <input
                            type="text"
                            value={addressForm.district}
                            onChange={(e) => setAddressForm((p) => ({ ...p, district: e.target.value }))}
                            className="w-full bg-white border border-[#E8DDCA] rounded-xl px-3 py-2 outline-none focus:border-[#555638]"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="font-semibold text-[#393A27]">Phường / Xã</label>
                          <input
                            type="text"
                            value={addressForm.ward}
                            onChange={(e) => setAddressForm((p) => ({ ...p, ward: e.target.value }))}
                            className="w-full bg-white border border-[#E8DDCA] rounded-xl px-3 py-2 outline-none focus:border-[#555638]"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="font-semibold text-[#393A27]">Địa chỉ chi tiết (số nhà, tên đường) *</label>
                        <input
                          type="text"
                          required
                          value={addressForm.addressLine}
                          onChange={(e) => setAddressForm((p) => ({ ...p, addressLine: e.target.value }))}
                          className="w-full bg-white border border-[#E8DDCA] rounded-xl px-3 py-2 outline-none focus:border-[#555638]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="font-semibold text-[#393A27]">Ghi chú giao hàng</label>
                        <input
                          type="text"
                          value={addressForm.note}
                          onChange={(e) => setAddressForm((p) => ({ ...p, note: e.target.value }))}
                          placeholder="VD: Gọi trước khi giao 15 phút"
                          className="w-full bg-white border border-[#E8DDCA] rounded-xl px-3 py-2 outline-none focus:border-[#555638]"
                        />
                      </div>

                      <label className="inline-flex items-center gap-2 cursor-pointer pt-1">
                        <input
                          type="checkbox"
                          checked={addressForm.defaultAddress}
                          onChange={(e) => setAddressForm((p) => ({ ...p, defaultAddress: e.target.checked }))}
                          className="accent-[#555638]"
                        />
                        <span className="text-[#393A27]">Đặt làm địa chỉ giao hàng mặc định</span>
                      </label>

                      <div className="flex justify-end gap-2 pt-3">
                        <button
                          type="button"
                          onClick={() => setAddressModalOpen(false)}
                          className="px-4 py-2 rounded-full border border-[#E8DDCA] text-[#393A27] font-semibold cursor-pointer"
                        >
                          Hủy
                        </button>
                        <button
                          type="submit"
                          disabled={savingAddress}
                          className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#555638] hover:bg-[#393A27] text-[#F5EFE3] font-semibold disabled:opacity-60 cursor-pointer"
                        >
                          {savingAddress && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          <span>{editingAddressId ? 'Lưu thay đổi' : 'Thêm địa chỉ'}</span>
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: HẠNG THÀNH VIÊN & ƯU ĐÃI */}
          {activeTab === 'MEMBERSHIP' && membership && (
            <div className="space-y-4">
              <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs text-[#77775A]">Hạng thành viên hiện tại</div>
                    <div className="font-doflorist text-3xl font-bold text-[#393A27] mt-0.5">
                      {membership.tierName}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-[#77775A]">Tổng chi tiêu tích lũy</div>
                    <div className="text-2xl font-bold text-[#B85D3B]">
                      {formatVnd(membership.totalSpent)}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="w-full h-2.5 bg-[#EFE7D8] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#555638] rounded-full transition-all"
                      style={{ width: `${membership.progressPercent || 0}%` }}
                    />
                  </div>
                  <div className="text-xs text-[#77775A]">
                    {membership.nextTierName ? (
                      <>
                        Cần chi tiêu thêm{' '}
                        <span className="font-bold text-[#393A27]">
                          {formatVnd(membership.amountToNextTier)}
                        </span>{' '}
                        (từ đơn đã hoàn tất) để lên hạng{' '}
                        <span className="font-bold text-[#555638]">{membership.nextTierName}</span>.
                      </>
                    ) : (
                      <span className="font-semibold text-[#555638]">
                        Bạn đã đạt hạng thành viên cao nhất của Do Florist.
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Ưu đãi hiện có */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {(membership.activePromos || []).map((promo, idx) => (
                  <div
                    key={idx}
                    className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl p-4 flex items-start gap-3"
                  >
                    <div className="w-9 h-9 rounded-full bg-[#EFE7D8] text-[#555638] flex items-center justify-center shrink-0">
                      <Tag className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[#393A27]">{promo.title}</div>
                      <div className="text-xs text-[#77775A] mt-0.5">{promo.description}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Bảng mốc hạng */}
              <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl p-5 space-y-3">
                <h3 className="text-sm font-bold text-[#393A27]">Quyền lợi theo từng hạng</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {(membership.allTiers || []).map((tier) => {
                    const isCurrent = tier.code === membership.tierCode;
                    return (
                      <div
                        key={tier.code}
                        className={`rounded-2xl p-4 border space-y-1.5 ${
                          isCurrent
                            ? 'bg-[#EFE7D8] border-[#555638]'
                            : 'bg-white border-[#E8DDCA]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-sm text-[#393A27]">{tier.name}</span>
                          {tier.discountPercent > 0 && (
                            <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-[#B85D3B]/15 text-[#B85D3B]">
                              -{tier.discountPercent}%
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-semibold text-[#555638]">
                          Từ {formatVnd(tier.minSpent)}
                        </div>
                        <p className="text-[11px] text-[#77775A]">{tier.benefitsText}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: LỊCH SỬ ĐƠN HÀNG */}
          {activeTab === 'ORDERS' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-[#393A27]">Lịch sử mua hàng</h2>
                  <p className="text-xs text-[#77775A]">
                    Bấm sang trang Đơn hàng của tôi để xem chi tiết hành trình và duyệt ảnh hoa thực tế.
                  </p>
                </div>
                <Link
                  to="/my-orders"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#555638] hover:bg-[#393A27] text-[#F5EFE3] text-xs font-semibold transition"
                >
                  <span>Mở chi tiết & duyệt ảnh</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {orders.length === 0 ? (
                <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl p-10 text-center space-y-2 text-xs">
                  <Package className="w-9 h-9 text-[#77775A] mx-auto stroke-[1.4]" />
                  <p className="font-semibold text-[#393A27]">Bạn chưa có đơn hàng nào.</p>
                  <Link to="/products" className="text-[#555638] font-semibold hover:underline">
                    Xem bộ sưu tập hoa →
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {orders.map((o) => (
                    <Link
                      key={o.id}
                      to="/my-orders"
                      className="bg-[#FAF6EE] hover:bg-[#EFE7D8]/70 border border-[#E8DDCA] rounded-2xl p-4 space-y-2 transition block"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-[#393A27]">#{o.orderCode}</span>
                        {o.status === 'WAITING_APPROVAL' ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-amber-100 text-amber-800">
                            Chờ duyệt ảnh
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold bg-[#EFE7D8] text-[#555638]">
                            {o.statusLabel}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#77775A] line-clamp-1">{o.itemsSummary}</div>
                      <div className="flex items-center justify-between text-xs pt-1 border-t border-[#E8DDCA]">
                        <span className="text-[#77775A]">{formatDate(o.createdAt)}</span>
                        <span className="font-bold text-[#B85D3B]">{formatVnd(o.finalAmount)}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: CÁC NGÀY ĐẶC BIỆT ĐÃ LƯU */}
          {activeTab === 'OCCASIONS' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-[#393A27]">Các ngày đặc biệt đã lưu</h2>
                  <p className="text-xs text-[#77775A]">
                    Quản lý sinh nhật, kỷ niệm, khai trương để được nhắc đặt hoa trước 3 ngày.
                  </p>
                </div>
                <Link
                  to="/occasions"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#555638] hover:bg-[#393A27] text-[#F5EFE3] text-xs font-semibold transition"
                >
                  <Gift className="w-3.5 h-3.5" />
                  <span>Quản lý Sổ nhắc lịch</span>
                </Link>
              </div>

              {occasions.length === 0 ? (
                <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl p-10 text-center space-y-2 text-xs">
                  <CalendarDays className="w-9 h-9 text-[#77775A] mx-auto stroke-[1.4]" />
                  <p className="font-semibold text-[#393A27]">Bạn chưa lưu ngày đặc biệt nào.</p>
                  <Link to="/occasions" className="text-[#555638] font-semibold hover:underline">
                    Thêm ngày nhắc đầu tiên →
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {occasions.map((item) => (
                    <div
                      key={item.id}
                      className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl p-4 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-[#393A27]">{item.recipientName}</span>
                        <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold bg-[#EFE7D8] text-[#555638]">
                          {item.occasionTypeLabel}
                        </span>
                      </div>
                      {item.title && <div className="text-xs text-[#393A27]/85">{item.title}</div>}
                      <div className="flex items-center justify-between text-xs pt-1 border-t border-[#E8DDCA]">
                        <span className="text-[#77775A]">
                          Lần tới: {formatDate(item.nextOccurrenceDate)}
                        </span>
                        <span
                          className={`font-bold ${
                            item.daysUntil >= 0 && item.daysUntil <= 7
                              ? 'text-[#B85D3B]'
                              : 'text-[#555638]'
                          }`}
                        >
                          {item.daysUntil === 0
                            ? 'Hôm nay'
                            : item.daysUntil > 0
                            ? `Còn ${item.daysUntil} ngày`
                            : 'Đã qua'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 6: ĐỔI MẬT KHẨU */}
          {activeTab === 'SECURITY' && (
            <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl p-6 space-y-4">
              <div>
                <h2 className="text-base font-bold text-[#393A27]">Bảo mật & Đổi mật khẩu</h2>
                <p className="text-xs text-[#77775A]">
                  Mật khẩu hiện tại sẽ được đối chiếu và mật khẩu mới được mã hóa BCrypt phía Backend.
                </p>
              </div>

              {profile && !profile.hasPassword ? (
                <div className="bg-[#EFE7D8]/70 border border-[#E8DDCA] rounded-2xl p-4 text-xs text-[#393A27]">
                  Tài khoản hiện tại chưa thiết lập mật khẩu đăng nhập.
                </div>
              ) : (
                <form onSubmit={handleChangePassword} className="space-y-3.5 max-w-md text-xs">
                  {[
                    { key: 'current', field: 'currentPassword', label: 'Mật khẩu hiện tại' },
                    { key: 'next', field: 'newPassword', label: 'Mật khẩu mới (tối thiểu 6 ký tự)' },
                    { key: 'confirm', field: 'confirmPassword', label: 'Xác nhận mật khẩu mới' },
                  ].map(({ key, field, label }) => (
                    <div key={field} className="space-y-1">
                      <label className="font-semibold text-[#393A27]">{label}</label>
                      <div className="relative">
                        <Lock className="w-3.5 h-3.5 text-[#77775A] absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type={showPwd[key] ? 'text' : 'password'}
                          required
                          minLength={key === 'current' ? 1 : 6}
                          value={pwdForm[field]}
                          onChange={(e) => setPwdForm((p) => ({ ...p, [field]: e.target.value }))}
                          className="w-full bg-white border border-[#E8DDCA] rounded-xl pl-9 pr-10 py-2.5 outline-none focus:border-[#555638]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPwd((p) => ({ ...p, [key]: !p[key] }))}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#77775A] cursor-pointer"
                        >
                          {showPwd[key] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  ))}

                  <button
                    type="submit"
                    disabled={savingPwd}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#555638] hover:bg-[#393A27] disabled:opacity-60 text-[#F5EFE3] font-semibold transition cursor-pointer"
                  >
                    {savingPwd && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Cập nhật mật khẩu</span>
                  </button>
                </form>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}