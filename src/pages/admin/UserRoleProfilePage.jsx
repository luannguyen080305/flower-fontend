import { useState, useEffect, useCallback } from 'react';
import axiosClient from '../../api/axiosClient';
import {
  UserCog,
  Plus,
  Search,
  Edit3,
  Lock,
  Unlock,
  UserCheck,
  KeyRound,
  History,
  ShieldCheck,
  CheckCircle2,
  X,
} from 'lucide-react';

const ROLE_OPTIONS = [
  { value: 'ADMIN', label: 'Admin (Quản trị viên)', badge: 'bg-rose-100 text-rose-900 border-rose-300' },
  { value: 'MANAGER', label: 'Quản lý cửa hàng', badge: 'bg-purple-100 text-purple-900 border-purple-300' },
  { value: 'STAFF', label: 'Nhân viên', badge: 'bg-sky-100 text-sky-900 border-sky-300' },
  { value: 'FLORIST', label: 'Florist (Thợ hoa)', badge: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
  { value: 'SHIPPER', label: 'Shipper (Giao hàng)', badge: 'bg-amber-100 text-amber-900 border-amber-300' },
];

const getRoleMeta = (role) =>
  ROLE_OPTIONS.find((r) => r.value === role) || {
    value: role,
    label: role,
    badge: 'bg-stone-100 text-stone-800 border-stone-300',
  };

const formatDateTime = (iso) => {
  if (!iso) return 'Chưa đăng nhập';
  const d = new Date(iso);
  return (
    d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) +
    ' • ' +
    d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
  );
};

export default function UserRoleProfilePage() {
  const [activeTab, setActiveTab] = useState('ACCOUNTS'); // 'ACCOUNTS' | 'PROFILE' | 'LOGS'
  const [users, setUsers] = useState([]);
  const [profile, setProfile] = useState(null);
  const [auditLogs, setAuditLogs] = useState({ activityLogs: [], loginLogs: [] });
  const [loading, setLoading] = useState(false);

  // Bộ lọc danh sách tài khoản
  const [keyword, setKeyword] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modal Tạo / Sửa tài khoản nhân viên
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userForm, setUserForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    role: 'STAFF',
    password: '',
    isActive: true,
  });

  // Form Hồ sơ cá nhân & Đổi mật khẩu
  const [profileForm, setProfileForm] = useState({ fullName: '', phone: '' });
  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [errorBanner, setErrorBanner] = useState('');

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    setErrorBanner('');
    try {
      const params = {};
      if (keyword.trim()) params.keyword = keyword.trim();
      if (roleFilter !== 'ALL') params.role = roleFilter;
      if (statusFilter !== 'ALL') params.status = statusFilter;

      const [profileRes, usersRes] = await Promise.allSettled([
        axiosClient.get('/admin/profile'),
        axiosClient.get('/admin/users', { params }),
      ]);

      if (profileRes.status === 'fulfilled') {
        const p = profileRes.value.data;
        setProfile(p);
        setProfileForm({
          fullName: p.fullName || '',
          phone: p.phone || '',
        });

        if (p.role === 'ADMIN') {
          try {
            const logRes = await axiosClient.get('/admin/users/audit-logs');
            setAuditLogs(logRes.data || { activityLogs: [], loginLogs: [] });
          } catch {
            // Bỏ qua nếu chưa có dữ liệu log
          }
        }
      } else {
        const status = profileRes.reason?.response?.status;
        setErrorBanner(
          status === 401 || status === 403
            ? 'Phiên đăng nhập đã hết hạn hoặc tài khoản không có quyền truy cập. Vui lòng đăng xuất và đăng nhập lại.'
            : `Không thể tải hồ sơ cá nhân (Lỗi ${status || 'kết nối Backend'}). Hãy kiểm tra Spring Boot đã khởi động lại chưa.`
        );
      }

      if (usersRes.status === 'fulfilled') {
        setUsers(Array.isArray(usersRes.value.data) ? usersRes.value.data : []);
      } else {
        const msg =
          usersRes.reason?.response?.data?.message ||
          `Không thể tải danh sách tài khoản (Lỗi ${usersRes.reason?.response?.status || 'Backend'}).`;
        setErrorBanner((prev) => prev || msg);
      }
    } finally {
      setLoading(false);
    }
  }, [keyword, roleFilter, statusFilter]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  // Mở modal Tạo mới / Chỉnh sửa tài khoản
  const openCreateModal = () => {
    setEditingUser(null);
    setUserForm({
      fullName: '',
      email: '',
      phone: '',
      role: 'STAFF',
      password: '',
      isActive: true,
    });
    setUserModalOpen(true);
  };

  const openEditModal = (u) => {
    setEditingUser(u);
    setUserForm({
      fullName: u.fullName || '',
      email: u.email || '',
      phone: u.phone || '',
      role: u.role || 'STAFF',
      password: '',
      isActive: Boolean(u.isActive),
    });
    setUserModalOpen(true);
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    try {
      if (editingUser) {
        await axiosClient.put(`/admin/users/${editingUser.id}`, {
          fullName: userForm.fullName,
          phone: userForm.phone,
          role: userForm.role,
          isActive: userForm.isActive,
          resetPassword: userForm.password.trim() ? userForm.password : null,
        });
      } else {
        await axiosClient.post('/admin/users', {
          fullName: userForm.fullName,
          email: userForm.email,
          phone: userForm.phone,
          role: userForm.role,
          initialPassword: userForm.password,
          isActive: userForm.isActive,
        });
      }
      setUserModalOpen(false);
      await fetchAllData();
    } catch (err) {
      alert(err.response?.data?.message || 'Không thể lưu thông tin tài khoản.');
    }
  };

  const handleToggleLock = async (u) => {
    const actionLabel = u.isActive ? 'KHÓA' : 'MỞ KHÓA';
    if (!window.confirm(`Xác nhận ${actionLabel} tài khoản "${u.fullName}" (${u.email})?`)) return;
    try {
      await axiosClient.patch(`/admin/users/${u.id}/toggle-lock`);
      await fetchAllData();
    } catch (err) {
      alert(err.response?.data?.message || 'Không thể thay đổi trạng thái khóa tài khoản.');
    }
  };

  // Cập nhật hồ sơ cá nhân
  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setFeedbackMsg('');
    try {
      await axiosClient.put('/admin/profile', profileForm);
      setFeedbackMsg('Đã cập nhật thông tin hồ sơ cá nhân thành công.');
      await fetchAllData();
    } catch (err) {
      alert(err.response?.data?.message || 'Không thể cập nhật hồ sơ cá nhân.');
    }
  };

  // Đổi mật khẩu cá nhân
  const handleChangePassword = async (e) => {
    e.preventDefault();
    setFeedbackMsg('');
    try {
      const res = await axiosClient.post('/admin/profile/change-password', pwForm);
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setFeedbackMsg(res.data?.message || 'Đổi mật khẩu thành công.');
      await fetchAllData();
    } catch (err) {
      alert(err.response?.data?.message || 'Không thể đổi mật khẩu.');
    }
  };

  const isAdmin = profile?.role === 'ADMIN';
  const activeCount = users.filter((u) => u.isActive).length;
  const lockedCount = users.filter((u) => !u.isActive).length;

  return (
    <div className="space-y-5">
      {/* Header & Chuyển tab */}
      <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div>
          <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#47452a]">
            User, Role & Profile Management
          </h1>
          <p className="text-xs text-[#6e6b4b] mt-1">
            Quản lý tài khoản nhân viên, phân quyền RBAC (Admin, Quản lý, Nhân viên, Florist, Shipper) & hồ sơ bảo mật
          </p>
        </div>

        <div className="inline-flex flex-wrap bg-[#efe7da] p-1 rounded-xl border border-[#dcd2c0] text-xs font-semibold gap-1">
          <button
            onClick={() => setActiveTab('ACCOUNTS')}
            className={`px-3.5 py-1.5 rounded-lg cursor-pointer transition flex items-center gap-1.5 ${
              activeTab === 'ACCOUNTS' ? 'bg-[#585535] text-white' : 'text-[#555236]'
            }`}
          >
            <UserCog className="w-3.5 h-3.5" /> Tài khoản & Vai trò ({users.length})
          </button>
          <button
            onClick={() => setActiveTab('PROFILE')}
            className={`px-3.5 py-1.5 rounded-lg cursor-pointer transition flex items-center gap-1.5 ${
              activeTab === 'PROFILE' ? 'bg-[#585535] text-white' : 'text-[#555236]'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" /> Hồ sơ cá nhân
          </button>
          {isAdmin && (
            <button
              onClick={() => setActiveTab('LOGS')}
              className={`px-3.5 py-1.5 rounded-lg cursor-pointer transition flex items-center gap-1.5 ${
                activeTab === 'LOGS' ? 'bg-[#585535] text-white' : 'text-[#555236]'
              }`}
            >
              <History className="w-3.5 h-3.5" /> Nhật ký & Đăng nhập
            </button>
          )}
        </div>
      </div>

      {/* Thông báo lỗi nếu có */}
      {errorBanner && (
        <div className="bg-rose-50 border border-rose-300 text-rose-900 rounded-xl px-4 py-3 text-xs font-semibold">
          {errorBanner}
        </div>
      )}

      {/* ==================== TAB 1: DANH SÁCH TÀI KHOẢN & PHÂN QUYỀN ==================== */}
      {activeTab === 'ACCOUNTS' && (
        <>
          {/* Thống kê nhanh */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-4">
              <div className="text-xs font-semibold text-[#6e6b4b]">Tổng tài khoản nội bộ</div>
              <div className="text-2xl font-bold text-[#3b3922] mt-1">{users.length} tài khoản</div>
            </div>
            <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-4">
              <div className="text-xs font-semibold text-[#6e6b4b]">Đang hoạt động</div>
              <div className="text-2xl font-bold text-emerald-800 mt-1">{activeCount} tài khoản</div>
            </div>
            <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-4">
              <div className="text-xs font-semibold text-[#6e6b4b]">Đã khóa quyền truy cập</div>
              <div className="text-2xl font-bold text-rose-700 mt-1">{lockedCount} tài khoản</div>
            </div>
          </div>

          {/* Thanh tìm kiếm & Nút tạo tài khoản */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-[#f8f3eb] p-4 rounded-2xl border border-[#e3dacb]">
            <div className="relative md:col-span-5">
              <Search className="w-4 h-4 text-[#8a8668] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoComplete="off"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm theo họ tên, email, số điện thoại..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
              />
            </div>

            <select
              autoComplete="off"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="md:col-span-3 px-3 py-2 text-xs bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
            >
              <option value="ALL">Tất cả vai trò</option>
              {ROLE_OPTIONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>

            <select
              autoComplete="off"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="md:col-span-2 px-3 py-2 text-xs bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
            >
              <option value="ALL">Mọi trạng thái</option>
              <option value="ACTIVE">Đang hoạt động</option>
              <option value="LOCKED">Đã khóa</option>
            </select>

            {isAdmin && (
              <button
                onClick={openCreateModal}
                className="md:col-span-2 py-2 px-3 rounded-xl bg-[#585535] hover:bg-[#464429] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Thêm nhân viên
              </button>
            )}
          </div>

          {/* Bảng danh sách tài khoản */}
          <div className="bg-[#f8f3eb] rounded-2xl border border-[#e3dacb] overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#efe7da] border-b border-[#dcd2c0] text-xs font-bold text-[#47452a] uppercase">
                  <th className="py-3 px-4">Họ tên & Email</th>
                  <th className="py-3 px-4">Số điện thoại</th>
                  <th className="py-3 px-4">Vai trò (Role)</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4">Đăng nhập gần nhất</th>
                  {isAdmin && <th className="py-3 px-4 text-right">Thao tác</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e3dacb] text-xs bg-[#fcfaf6]">
                {users.map((u) => {
                  const roleMeta = getRoleMeta(u.role);
                  return (
                    <tr key={u.id} className="hover:bg-[#f8f3eb]">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-[#3b3922] flex items-center gap-1.5">
                          <span>{u.fullName}</span>
                          {u.isCurrentUser && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] bg-[#585535] text-white">
                              Bạn
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#6e6b4b]">{u.email}</div>
                      </td>

                      <td className="py-3.5 px-4 text-[#555236] font-medium">
                        {u.phone || '—'}
                      </td>

                      <td className="py-3.5 px-4">
                        <span className={`inline-flex px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${roleMeta.badge}`}>
                          {roleMeta.label}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        {u.isActive ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                            Hoạt động
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[11px] font-bold">
                            Đã khóa
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-[11px] text-[#6e6b4b]">
                        {formatDateTime(u.lastLoginAt)}
                      </td>

                      {isAdmin && (
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => openEditModal(u)}
                              title="Chỉnh sửa & Phân quyền"
                              className="p-2 rounded-xl bg-[#efe7da] hover:bg-[#e3d8c3] text-[#3b3922] cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            {!u.isCurrentUser && (
                              <button
                                onClick={() => handleToggleLock(u)}
                                title={u.isActive ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
                                className={`p-2 rounded-xl cursor-pointer ${
                                  u.isActive
                                    ? 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                                    : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                }`}
                              >
                                {u.isActive ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
                {users.length === 0 && !loading && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-[#7a7656]">
                      Không tìm thấy tài khoản nhân viên phù hợp.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* ==================== TAB 2: HỒ SƠ CÁ NHÂN ADMIN & ĐỔI MẬT KHẨU ==================== */}
      {activeTab === 'PROFILE' && profile && (
        <div className="space-y-4">
          {feedbackMsg && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl px-4 py-3 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              <span>{feedbackMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Thông tin cá nhân */}
            <form
              onSubmit={handleUpdateProfile}
              className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 space-y-4 text-xs"
            >
              <div className="flex items-center justify-between border-b border-[#e3dacb] pb-3">
                <h2 className="font-serif-editorial text-lg font-bold text-[#3b3922]">
                  Thông tin hồ sơ cá nhân
                </h2>
                <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${getRoleMeta(profile.role).badge}`}>
                  {getRoleMeta(profile.role).label}
                </span>
              </div>

              <div>
                <label className="block font-bold text-[#47452a] mb-1">Email đăng nhập (Cố định)</label>
                <input
                  type="email"
                  disabled
                  value={profile.email || ''}
                  className="w-full px-3 py-2 bg-[#efe7da]/60 border border-[#dcd2c0] rounded-xl text-[#6e6b4b]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#47452a] mb-1">Họ và tên hiển thị *</label>
                <input
                  required
                  type="text"
                  value={profileForm.fullName}
                  onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                  className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl font-semibold"
                />
              </div>

              <div>
                <label className="block font-bold text-[#47452a] mb-1">Số điện thoại liên hệ</label>
                <input
                  type="text"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  placeholder="VD: 0905123456"
                  className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
                />
              </div>

              <div className="bg-[#fcfaf6] border border-[#e3dacb] rounded-xl p-3 text-[11px] text-[#6e6b4b] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>
                  Bảo mật phân quyền: Tài khoản không thể tự thay đổi vai trò của chính mình tại trang hồ sơ cá nhân.
                </span>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#585535] hover:bg-[#464429] text-white font-bold cursor-pointer"
              >
                Lưu thông tin hồ sơ
              </button>
            </form>

            {/* Đổi mật khẩu */}
            <form
              onSubmit={handleChangePassword}
              className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 space-y-4 text-xs"
            >
              <div className="flex items-center gap-2 border-b border-[#e3dacb] pb-3">
                <KeyRound className="w-4 h-4 text-[#585535]" />
                <h2 className="font-serif-editorial text-lg font-bold text-[#3b3922]">
                  Đổi mật khẩu đăng nhập
                </h2>
              </div>

              <div>
                <label className="block font-bold text-[#47452a] mb-1">Mật khẩu hiện tại *</label>
                <input
                  required
                  type="password"
                  value={pwForm.currentPassword}
                  onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                  placeholder="Nhập mật khẩu đang sử dụng"
                  className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-[#47452a] mb-1">Mật khẩu mới (Tối thiểu 6 ký tự) *</label>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={pwForm.newPassword}
                  onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                  placeholder="Nhập mật khẩu mới"
                  className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-[#47452a] mb-1">Xác nhận mật khẩu mới *</label>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={pwForm.confirmPassword}
                  onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                  placeholder="Nhập lại mật khẩu mới"
                  className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#585535] hover:bg-[#464429] text-white font-bold cursor-pointer"
              >
                Cập nhật mật khẩu mới
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: NHẬT KÝ HOẠT ĐỘNG & LỊCH SỬ ĐĂNG NHẬP ==================== */}
      {activeTab === 'LOGS' && isAdmin && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Nhật ký hoạt động phân quyền & tài khoản */}
          <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 space-y-3 text-xs">
            <h2 className="font-serif-editorial text-lg font-bold text-[#3b3922]">
              Nhật ký hành động quản trị
            </h2>
            <div className="space-y-2 max-h-[520px] overflow-y-auto">
              {(auditLogs.activityLogs || []).map((log) => (
                <div key={log.id} className="bg-[#fcfaf6] border border-[#e3dacb] rounded-xl p-3 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded bg-[#efe7da] font-mono font-bold text-[10.5px] text-[#3b3922]">
                      {log.actionCode}
                    </span>
                    <span className="text-[10.5px] text-[#6e6b4b]">{formatDateTime(log.createdAt)}</span>
                  </div>
                  <div className="font-semibold text-[#3b3922]">{log.description}</div>
                  <div className="text-[10.5px] text-[#6e6b4b]">
                    Thực hiện bởi: <strong>{log.actorName}</strong> ({log.actorEmail}) • IP: {log.ipAddress || 'local'}
                  </div>
                </div>
              ))}
              {(!auditLogs.activityLogs || auditLogs.activityLogs.length === 0) && (
                <div className="py-8 text-center text-[#7a7656]">Chưa có nhật ký hành động nào.</div>
              )}
            </div>
          </div>

          {/* Lịch sử đăng nhập */}
          <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 space-y-3 text-xs">
            <h2 className="font-serif-editorial text-lg font-bold text-[#3b3922]">
              Lịch sử đăng nhập hệ thống
            </h2>
            <div className="space-y-2 max-h-[520px] overflow-y-auto">
              {(auditLogs.loginLogs || []).map((l) => (
                <div key={l.id} className="bg-[#fcfaf6] border border-[#e3dacb] rounded-xl p-3 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#3b3922]">
                      {l.fullName || l.email} ({l.roleName || 'USER'})
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded font-bold text-[10.5px] ${
                        l.status === 'SUCCESS'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {l.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#555236]">{l.note || 'Đăng nhập hệ thống'}</div>
                  <div className="text-[10.5px] text-[#6e6b4b]">
                    {formatDateTime(l.loginAt)} • IP: {l.ipAddress || 'local'}
                  </div>
                </div>
              ))}
              {(!auditLogs.loginLogs || auditLogs.loginLogs.length === 0) && (
                <div className="py-8 text-center text-[#7a7656]">Chưa có lịch sử đăng nhập được ghi nhận.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL TẠO / CHỈNH SỬA TÀI KHOẢN NHÂN VIÊN ==================== */}
      {userModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleSaveUser}
            className="bg-[#f8f3eb] border border-[#dcd2c0] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#e3dacb] pb-3">
              <h2 className="font-serif-editorial text-xl font-bold text-[#3b3922]">
                {editingUser ? 'Cập nhật tài khoản & Phân quyền' : 'Tạo tài khoản nhân viên mới'}
              </h2>
              <button
                type="button"
                onClick={() => setUserModalOpen(false)}
                className="p-1.5 rounded-lg bg-[#efe7da] text-[#47452a] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block font-bold text-[#47452a] mb-1">Họ và tên nhân viên *</label>
              <input
                required
                type="text"
                value={userForm.fullName}
                onChange={(e) => setUserForm({ ...userForm, fullName: e.target.value })}
                placeholder="VD: Nguyễn Thị Minh Anh"
                className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl font-semibold"
              />
            </div>

            <div>
              <label className="block font-bold text-[#47452a] mb-1">Email đăng nhập *</label>
              <input
                required
                type="email"
                disabled={Boolean(editingUser)}
                value={userForm.email}
                onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                placeholder="nhanvien@doflorist.vn"
                className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl disabled:bg-[#efe7da]/60"
              />
            </div>

            <div>
              <label className="block font-bold text-[#47452a] mb-1">Số điện thoại</label>
              <input
                type="text"
                value={userForm.phone}
                onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
                placeholder="0905xxxxxx"
                className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
              />
            </div>

            <div>
              <label className="block font-bold text-[#47452a] mb-1">Gán vai trò chức năng *</label>
              <select
                disabled={editingUser?.isCurrentUser}
                value={userForm.role}
                onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl font-bold disabled:bg-[#efe7da]/60"
              >
                {ROLE_OPTIONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
              {editingUser?.isCurrentUser && (
                <p className="text-[11px] text-amber-800 mt-1">
                  Bạn không thể tự thay đổi vai trò của tài khoản đang đăng nhập.
                </p>
              )}
            </div>

            <div>
              <label className="block font-bold text-[#47452a] mb-1">
                {editingUser ? 'Đặt lại mật khẩu mới (Để trống nếu giữ nguyên)' : 'Mật khẩu khởi tạo (Tối thiểu 6 ký tự) *'}
              </label>
              <input
                required={!editingUser}
                type="password"
                minLength={6}
                value={userForm.password}
                onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                placeholder={editingUser ? '••••••••' : 'Nhập mật khẩu ban đầu'}
                className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
              />
            </div>

            {!editingUser?.isCurrentUser && (
              <label className="flex items-center gap-2 font-semibold text-[#3b3922] cursor-pointer">
                <input
                  type="checkbox"
                  checked={userForm.isActive}
                  onChange={(e) => setUserForm({ ...userForm, isActive: e.target.checked })}
                />
                <span>Cho phép tài khoản hoạt động ngay</span>
              </label>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setUserModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#efe7da] text-[#47452a] font-semibold cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#585535] text-white font-bold cursor-pointer"
              >
                {editingUser ? 'Lưu thay đổi' : 'Tạo tài khoản'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}